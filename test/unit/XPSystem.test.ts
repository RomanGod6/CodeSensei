import { describe, it, expect, beforeEach, vi } from 'vitest';

// Create a mock storage
const mockProgress = {
  version: '0.1.0',
  languages: {},
  totalXP: 0,
  currentStreak: 0,
  longestStreak: 0,
  badges: [],
  lastActiveDate: '',
};

const mockStorage = {
  getProgress: vi.fn(() => ({ ...mockProgress, languages: { ...mockProgress.languages } })),
  saveProgress: vi.fn(),
  getLanguageProgress: vi.fn(() => ({
    skillLevel: 'beginner' as const,
    levelConfidence: 0,
    conceptsLearned: [],
    xp: 0,
    hintsReceived: 0,
    hintsApplied: 0,
    sessionsCount: 0,
    lastActiveDate: '',
  })),
};

import { XPSystem } from '../../src/progress/XPSystem';
import { StorageManager } from '../../src/storage/StorageManager';

describe('XPSystem', () => {
  let xpSystem: XPSystem;

  beforeEach(() => {
    vi.clearAllMocks();
    mockProgress.totalXP = 0;
    mockProgress.languages = {};
    xpSystem = new XPSystem(mockStorage as unknown as StorageManager);
  });

  it('should award XP', async () => {
    const xp = await xpSystem.awardXP('python', 10, 'test');
    expect(xp).toBe(10);
    expect(mockStorage.saveProgress).toHaveBeenCalled();
  });

  it('should calculate correct level for 0 XP', () => {
    const level = xpSystem.getCurrentLevel();
    expect(level.level.title).toBe('Apprentice');
    expect(level.level.level).toBe(1);
  });

  it('should calculate next level info', () => {
    const level = xpSystem.getCurrentLevel();
    expect(level.nextLevel).not.toBeNull();
    expect(level.nextLevel?.title).toBe('Student');
    expect(level.xpToNext).toBe(100);
  });
});
