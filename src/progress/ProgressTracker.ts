import * as vscode from 'vscode';
import { AnalysisResult, TrackingMode, XP_VALUES } from '../types';
import { StorageManager } from '../storage/StorageManager';
import { XPSystem } from './XPSystem';
import { BadgeManager } from './BadgeManager';
import { Logger } from '../utils/Logger';

export class ProgressTracker {
  private xpSystem: XPSystem;
  private badgeManager: BadgeManager;

  constructor(private storage: StorageManager) {
    this.xpSystem = new XPSystem(storage);
    this.badgeManager = new BadgeManager(storage);
  }

  async record(result: AnalysisResult): Promise<{ xpGained: number; newBadges: string[] }> {
    const mode = this.getTrackingMode();
    let xpGained = 0;
    const newBadges: string[] = [];

    // Always record concepts (even in minimal mode)
    for (const hint of result.hints) {
      await this.storage.recordConceptSeen(
        result.skillAssessment.language,
        hint.conceptId,
        hint.category
      );
    }

    // Update streak
    await this.storage.updateStreak();

    // Gamified mode: track XP and badges
    if (mode === 'gamified') {
      // XP for hints received
      for (const hint of result.hints) {
        const xp = await this.xpSystem.awardXP(
          result.skillAssessment.language,
          XP_VALUES.hintViewed,
          'hint_viewed'
        );
        xpGained += xp;
      }

      // Check for new badges
      const badges = await this.badgeManager.checkAndAward(result.skillAssessment.language);
      newBadges.push(...badges);

      // Streak XP
      const progress = this.storage.getProgress();
      if (progress.currentStreak === 7) {
        xpGained += await this.xpSystem.awardXP(
          result.skillAssessment.language,
          XP_VALUES.streakWeek,
          'streak_week'
        );
      } else if (progress.currentStreak === 30) {
        xpGained += await this.xpSystem.awardXP(
          result.skillAssessment.language,
          XP_VALUES.streakMonth,
          'streak_month'
        );
      }
    }

    return { xpGained, newBadges };
  }

  async markUnderstood(language: string, conceptId: string): Promise<number> {
    await this.storage.markConceptUnderstood(language, conceptId);

    if (this.getTrackingMode() === 'gamified') {
      return this.xpSystem.awardXP(language, XP_VALUES.lessonRead, 'lesson_read');
    }
    return 0;
  }

  async markApplied(language: string, conceptId: string): Promise<number> {
    await this.storage.markConceptApplied(language, conceptId);

    if (this.getTrackingMode() === 'gamified') {
      const xp = await this.xpSystem.awardXP(language, XP_VALUES.suggestionApplied, 'suggestion_applied');

      // Check if concept is now mastered
      const langProgress = this.storage.getLanguageProgress(language);
      const concept = langProgress.conceptsLearned.find(c => c.conceptId === conceptId);
      if (concept?.understood && concept?.applied) {
        return xp + await this.xpSystem.awardXP(language, XP_VALUES.conceptMastered, 'concept_mastered');
      }
      return xp;
    }
    return 0;
  }

  getProgress() {
    return this.storage.getProgress();
  }

  getCurrentLevel(language?: string) {
    return this.xpSystem.getCurrentLevel(language);
  }

  private getTrackingMode(): TrackingMode {
    return vscode.workspace.getConfiguration('codeSensei')
      .get<TrackingMode>('trackingMode', 'minimal');
  }
}
