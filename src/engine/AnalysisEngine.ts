import * as vscode from 'vscode';
import { AIProvider, AnalysisResult, CodeContext, TriggerEvent, SkillLevel } from '../types';
import { ContextCollector } from '../context/ContextCollector';
import { IntentDetector } from '../context/IntentDetector';
import { SkillAssessor } from '../context/SkillAssessor';
import { StorageManager } from '../storage/StorageManager';
import { LessonDeduplicator } from './LessonDeduplicator';
import { RateLimiter } from './RateLimiter';
import { HintQueue } from './HintQueue';
import { LocalPatternCache } from './LocalPatternCache';
import { getSystemPrompt } from '../prompts/SystemPrompt';
import { getLanguagePrompt } from '../prompts/LanguagePrompts';
import { getLevelPrompt } from '../prompts/LevelPrompts';
import { getIntentPrompt, getContextTemplate } from '../prompts/IntentPrompts';
import { Logger } from '../utils/Logger';

export class AnalysisEngine implements vscode.Disposable {
  private contextCollector: ContextCollector;
  private skillAssessor = new SkillAssessor();
  private deduplicator: LessonDeduplicator;
  private rateLimiter: RateLimiter;
  private hintQueue: HintQueue;
  private localPatterns = new LocalPatternCache();
  private isAnalyzing = false;

  constructor(
    private provider: AIProvider | null,
    private storage: StorageManager,
    intentDetector?: IntentDetector,
  ) {
    this.contextCollector = new ContextCollector(intentDetector);
    this.deduplicator = new LessonDeduplicator(storage);
    this.rateLimiter = new RateLimiter();
    this.hintQueue = new HintQueue();
  }

  async analyze(event: TriggerEvent): Promise<AnalysisResult | null> {
    if (this.isAnalyzing) {
      Logger.debug('Analysis already in progress, skipping');
      return null;
    }

    if (!this.rateLimiter.canProceed()) {
      Logger.debug('Rate limited, skipping analysis');
      return null;
    }

    if (!this.hintQueue.canAddMore()) {
      Logger.debug('Hint quota reached for this session');
      return null;
    }

    this.isAnalyzing = true;

    try {
      // Collect context
      const context = await this.contextCollector.collect(event);

      // Check local patterns first (no API call needed)
      const localHints = this.localPatterns.check(context);

      // Filter out already-learned local hints
      const newLocalHints = localHints.filter(
        h => !this.deduplicator.isDuplicate(context.language, h.conceptId)
      );

      // If we found enough local hints, skip the API call
      if (newLocalHints.length >= 2 || !this.provider) {
        if (newLocalHints.length > 0) {
          const assessed = this.skillAssessor.assess(event.document);
          const result: AnalysisResult = {
            hints: newLocalHints,
            praise: [],
            stuckNudge: null,
            skillAssessment: {
              language: context.language,
              estimatedLevel: assessed.level,
              confidence: assessed.confidence,
            },
            tokensUsed: 0,
          };
          this.hintQueue.add(result.hints, event.document.uri.toString());
          return result;
        }

        if (!this.provider) {
          Logger.warn('No AI provider configured');
          return null;
        }
      }

      // Build prompts
      const skillLevel = this.getSkillLevel(context.language, event.document);
      const learnedConcepts = this.storage.getLearnedConceptIds(context.language);

      const systemPrompt = this.buildSystemPrompt(context.language, skillLevel);
      const contextPrompt = this.buildContextPrompt(context, skillLevel, learnedConcepts);

      // Call AI provider
      const response = await this.provider.analyze({
        systemPrompt,
        contextPrompt,
        maxTokens: 800,
        temperature: 0.3,
      });

      this.rateLimiter.recordCall();

      // Filter duplicates
      response.hints = response.hints.filter(
        h => !this.deduplicator.isDuplicate(context.language, h.conceptId)
      );

      // Merge with local hints
      response.hints = [...newLocalHints, ...response.hints].slice(0, 3);

      // Record hints for deduplication (progress tracking is handled by ProgressTracker)
      for (const hint of response.hints) {
        this.deduplicator.record(context.language, hint.conceptId);
      }

      // Update skill level if the AI assessed it
      if (response.skillAssessment.confidence > 0.5) {
        await this.storage.updateSkillLevel(
          context.language,
          response.skillAssessment.estimatedLevel,
          response.skillAssessment.confidence
        );
      }

      this.hintQueue.add(response.hints, event.document.uri.toString());

      Logger.info(
        `Analysis complete: ${response.hints.length} hints, ${response.tokensUsed} tokens`
      );

      return response;
    } catch (error) {
      Logger.error('Analysis failed', error);
      return null;
    } finally {
      this.isAnalyzing = false;
    }
  }

  setProvider(provider: AIProvider | null): void {
    this.provider = provider;
  }

  private getSkillLevel(language: string, document: vscode.TextDocument): SkillLevel {
    const config = vscode.workspace.getConfiguration('codeSensei');
    const configLevel = config.get<string>('skillLevel', 'auto');

    if (configLevel !== 'auto') {
      return configLevel as SkillLevel;
    }

    // Check stored level
    const stored = this.storage.getLanguageProgress(language);
    if (stored.levelConfidence > 0.5) {
      return stored.skillLevel;
    }

    // Assess from current code
    const assessed = this.skillAssessor.assess(document);
    return assessed.level;
  }

  private buildSystemPrompt(language: string, level: SkillLevel): string {
    let prompt = getSystemPrompt();
    prompt += getLanguagePrompt(language);
    prompt += getLevelPrompt(level);
    return prompt;
  }

  private buildContextPrompt(
    context: CodeContext,
    skillLevel: SkillLevel,
    learnedConcepts: string[],
  ): string {
    let prompt = getContextTemplate({
      language: context.language,
      skillLevel,
      confidence: 0.7,
      intent: context.intent,
      learnedConcepts,
      triggerType: context.triggerType,
      fileName: context.fileName,
      surroundingCode: context.surroundingCode,
      diff: context.diff,
      imports: context.imports,
      comments: context.comments,
    });

    prompt += getIntentPrompt(context.intent);

    return prompt;
  }

  dispose(): void {
    // Cleanup if needed
  }
}
