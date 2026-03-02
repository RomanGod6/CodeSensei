import { LEVEL_TABLE, LevelDefinition } from '../types';
import { StorageManager } from '../storage/StorageManager';

export class XPSystem {
  constructor(private storage: StorageManager) {}

  async awardXP(language: string, amount: number, reason: string): Promise<number> {
    const progress = this.storage.getProgress();

    // Update language XP
    if (!progress.languages[language]) {
      progress.languages[language] = {
        skillLevel: 'beginner',
        levelConfidence: 0,
        conceptsLearned: [],
        xp: 0,
        hintsReceived: 0,
        hintsApplied: 0,
        sessionsCount: 0,
        lastActiveDate: new Date().toISOString().split('T')[0],
      };
    }

    progress.languages[language].xp += amount;
    progress.totalXP += amount;

    await this.storage.saveProgress(progress);
    return amount;
  }

  getCurrentLevel(language?: string): { level: LevelDefinition; xp: number; nextLevel: LevelDefinition | null; xpToNext: number } {
    const progress = this.storage.getProgress();
    const xp = language
      ? (progress.languages[language]?.xp || 0)
      : progress.totalXP;

    let currentLevel = LEVEL_TABLE[0];
    let nextLevel: LevelDefinition | null = null;

    for (let i = LEVEL_TABLE.length - 1; i >= 0; i--) {
      if (xp >= LEVEL_TABLE[i].xpRequired) {
        currentLevel = LEVEL_TABLE[i];
        nextLevel = LEVEL_TABLE[i + 1] || null;
        break;
      }
    }

    const xpToNext = nextLevel ? nextLevel.xpRequired - xp : 0;

    return { level: currentLevel, xp, nextLevel, xpToNext };
  }

  getTotalXP(): number {
    return this.storage.getProgress().totalXP;
  }

  getLanguageXP(language: string): number {
    return this.storage.getLanguageProgress(language).xp;
  }
}
