import * as vscode from 'vscode';
import { UserProgress, LanguageProgress, ConceptRecord, HintCategory } from '../types';
import { Logger } from '../utils/Logger';

const PROGRESS_KEY = 'codeSensei.progress';
const VERSION = '0.1.0';

export class StorageManager {
  constructor(private context: vscode.ExtensionContext) {}

  getProgress(): UserProgress {
    const stored = this.context.globalState.get<UserProgress>(PROGRESS_KEY);
    if (stored && stored.version === VERSION) {
      return stored;
    }
    return this.createDefaultProgress();
  }

  async saveProgress(progress: UserProgress): Promise<void> {
    await this.context.globalState.update(PROGRESS_KEY, progress);
  }

  getLanguageProgress(language: string): LanguageProgress {
    const progress = this.getProgress();
    return progress.languages[language] || this.createDefaultLanguageProgress();
  }

  async recordConceptSeen(language: string, conceptId: string, category: HintCategory): Promise<void> {
    const progress = this.getProgress();
    if (!progress.languages[language]) {
      progress.languages[language] = this.createDefaultLanguageProgress();
    }

    const langProgress = progress.languages[language];
    const existing = langProgress.conceptsLearned.find(c => c.conceptId === conceptId);

    if (existing) {
      existing.timesSeen++;
    } else {
      langProgress.conceptsLearned.push({
        conceptId,
        firstSeen: new Date().toISOString(),
        timesSeen: 1,
        understood: false,
        applied: false,
        category,
      });
    }

    langProgress.hintsReceived++;
    await this.saveProgress(progress);
  }

  async markConceptUnderstood(language: string, conceptId: string): Promise<void> {
    const progress = this.getProgress();
    const langProgress = progress.languages[language];
    if (!langProgress) { return; }

    const concept = langProgress.conceptsLearned.find(c => c.conceptId === conceptId);
    if (concept) {
      concept.understood = true;
    }
    await this.saveProgress(progress);
  }

  async markConceptApplied(language: string, conceptId: string): Promise<void> {
    const progress = this.getProgress();
    const langProgress = progress.languages[language];
    if (!langProgress) { return; }

    const concept = langProgress.conceptsLearned.find(c => c.conceptId === conceptId);
    if (concept) {
      concept.applied = true;
    }
    await this.saveProgress(progress);
  }

  getLearnedConceptIds(language: string): string[] {
    const langProgress = this.getLanguageProgress(language);
    return langProgress.conceptsLearned
      .filter(c => c.understood)
      .map(c => c.conceptId);
  }

  getAllSeenConceptIds(language: string): string[] {
    const langProgress = this.getLanguageProgress(language);
    return langProgress.conceptsLearned.map(c => c.conceptId);
  }

  async updateSkillLevel(language: string, level: import('../types').SkillLevel, confidence: number): Promise<void> {
    const progress = this.getProgress();
    if (!progress.languages[language]) {
      progress.languages[language] = this.createDefaultLanguageProgress();
    }
    progress.languages[language].skillLevel = level;
    progress.languages[language].levelConfidence = confidence;
    await this.saveProgress(progress);
  }

  async updateStreak(): Promise<void> {
    const progress = this.getProgress();
    const today = new Date().toISOString().split('T')[0];

    if (progress.lastActiveDate === today) {
      return;
    }

    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (progress.lastActiveDate === yesterday) {
      progress.currentStreak++;
    } else {
      progress.currentStreak = 1;
    }

    if (progress.currentStreak > progress.longestStreak) {
      progress.longestStreak = progress.currentStreak;
    }

    progress.lastActiveDate = today;
    await this.saveProgress(progress);
  }

  async exportProgress(): Promise<string> {
    const progress = this.getProgress();
    return JSON.stringify(progress, null, 2);
  }

  async importProgress(json: string): Promise<void> {
    try {
      const progress = JSON.parse(json) as UserProgress;
      if (progress.version !== VERSION) {
        Logger.warn('Importing progress from different version');
      }
      await this.saveProgress(progress);
    } catch {
      throw new Error('Invalid progress data format');
    }
  }

  // Workspace-level storage for per-project data
  getWorkspaceData<T>(key: string): T | undefined {
    return this.context.workspaceState.get<T>(`codeSensei.${key}`);
  }

  async setWorkspaceData<T>(key: string, value: T): Promise<void> {
    await this.context.workspaceState.update(`codeSensei.${key}`, value);
  }

  private createDefaultProgress(): UserProgress {
    return {
      version: VERSION,
      languages: {},
      totalXP: 0,
      currentStreak: 0,
      longestStreak: 0,
      badges: [],
      lastActiveDate: '',
    };
  }

  private createDefaultLanguageProgress(): LanguageProgress {
    return {
      skillLevel: 'beginner',
      levelConfidence: 0,
      conceptsLearned: [],
      xp: 0,
      hintsReceived: 0,
      hintsApplied: 0,
      sessionsCount: 0,
      lastActiveDate: '',
    };
  }
}
