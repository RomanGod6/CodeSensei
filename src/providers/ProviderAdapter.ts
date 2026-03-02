import { AIProvider, AnalysisRequest, AnalysisResponse, Hint, Praise, StuckNudge, SkillAssessment } from '../types';
import { Logger } from '../utils/Logger';

export abstract class BaseProvider implements AIProvider {
  abstract name: string;

  abstract analyze(request: AnalysisRequest): Promise<AnalysisResponse>;
  abstract testConnection(): Promise<boolean>;

  estimateTokens(request: AnalysisRequest): number {
    const systemTokens = Math.ceil(request.systemPrompt.length / 4);
    const contextTokens = Math.ceil(request.contextPrompt.length / 4);
    return systemTokens + contextTokens + request.maxTokens;
  }

  protected parseAIResponse(raw: string): AnalysisResponse {
    try {
      // Try to extract JSON from the response (handle markdown code blocks)
      let jsonStr = raw;
      const jsonMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        jsonStr = jsonMatch[1].trim();
      }

      // Also try to find raw JSON object
      if (!jsonStr.startsWith('{')) {
        const objectMatch = raw.match(/\{[\s\S]*\}/);
        if (objectMatch) {
          jsonStr = objectMatch[0];
        }
      }

      const parsed = JSON.parse(jsonStr);

      const hints: Hint[] = (parsed.hints || []).map((h: Record<string, unknown>) => ({
        line: Number(h.line) || 1,
        category: this.validateCategory(h.category as string),
        severity: this.validateSeverity(h.severity as string),
        inlineText: String(h.inline_text || h.inlineText || ''),
        hoverExplanation: String(h.hover_explanation || h.hoverExplanation || ''),
        deepDive: h.deep_dive || h.deepDive ? String(h.deep_dive || h.deepDive) : undefined,
        conceptId: String(h.concept_id || h.conceptId || 'unknown'),
        suggestedFixApproach: h.suggested_fix_approach || h.suggestedFixApproach
          ? String(h.suggested_fix_approach || h.suggestedFixApproach) : undefined,
        relatedConcepts: Array.isArray(h.related_concepts || h.relatedConcepts)
          ? (h.related_concepts || h.relatedConcepts) as string[] : undefined,
      }));

      const praise: Praise[] = (parsed.praise || []).map((p: Record<string, unknown>) => ({
        line: Number(p.line) || 1,
        message: String(p.message || ''),
      }));

      const stuckNudge: StuckNudge | null = parsed.stuck_nudge?.detected
        ? { detected: true, message: String(parsed.stuck_nudge.message || '') }
        : null;

      const assessment = parsed.skill_assessment || parsed.skillAssessment || {};
      const skillAssessment: SkillAssessment = {
        language: String(assessment.language || 'unknown'),
        estimatedLevel: this.validateLevel(assessment.estimated_level || assessment.estimatedLevel),
        confidence: Number(assessment.confidence) || 0.5,
      };

      return {
        hints,
        praise,
        stuckNudge,
        skillAssessment,
        tokensUsed: 0,
      };
    } catch (error) {
      Logger.error('Failed to parse AI response', error);
      return {
        hints: [],
        praise: [],
        stuckNudge: null,
        skillAssessment: { language: 'unknown', estimatedLevel: 'beginner', confidence: 0 },
        tokensUsed: 0,
      };
    }
  }

  private validateCategory(cat: string): Hint['category'] {
    const valid = ['performance', 'concept', 'anti_pattern', 'idiomatic', 'intent_nudge'];
    return valid.includes(cat) ? cat as Hint['category'] : 'concept';
  }

  private validateSeverity(sev: string): Hint['severity'] {
    const valid = ['info', 'suggestion', 'warning'];
    return valid.includes(sev) ? sev as Hint['severity'] : 'info';
  }

  private validateLevel(level: string): SkillAssessment['estimatedLevel'] {
    const valid = ['beginner', 'intermediate', 'advanced'];
    return valid.includes(level) ? level as SkillAssessment['estimatedLevel'] : 'beginner';
  }
}
