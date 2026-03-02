import { Badge } from '../types';
import { StorageManager } from '../storage/StorageManager';

interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  check: (storage: StorageManager, language: string) => boolean;
}

const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first_lesson',
    name: 'First Lesson',
    description: 'View your first hint',
    icon: '\u{1F331}',
    check: (storage) => {
      const progress = storage.getProgress();
      return Object.values(progress.languages).some(l => l.hintsReceived >= 1);
    },
  },
  {
    id: 'bug_squasher',
    name: 'Bug Squasher',
    description: 'Apply 10 anti-pattern fixes',
    icon: '\u{1F41B}',
    check: (storage) => {
      const progress = storage.getProgress();
      let count = 0;
      for (const lang of Object.values(progress.languages)) {
        count += lang.conceptsLearned.filter(
          c => c.category === 'anti_pattern' && c.applied
        ).length;
      }
      return count >= 10;
    },
  },
  {
    id: 'speed_demon',
    name: 'Speed Demon',
    description: 'Master 5 performance concepts',
    icon: '\u26A1',
    check: (storage) => {
      const progress = storage.getProgress();
      let count = 0;
      for (const lang of Object.values(progress.languages)) {
        count += lang.conceptsLearned.filter(
          c => c.category === 'performance' && c.understood && c.applied
        ).length;
      }
      return count >= 5;
    },
  },
  {
    id: 'polyglot',
    name: 'Polyglot',
    description: 'Learn concepts in 3+ languages',
    icon: '\u{1F30D}',
    check: (storage) => {
      const progress = storage.getProgress();
      const langsWithConcepts = Object.values(progress.languages)
        .filter(l => l.conceptsLearned.length >= 3);
      return langsWithConcepts.length >= 3;
    },
  },
  {
    id: 'streak_3',
    name: 'Getting Consistent',
    description: '3-day coding streak',
    icon: '\u{1F525}',
    check: (storage) => storage.getProgress().currentStreak >= 3,
  },
  {
    id: 'streak_7',
    name: 'Week Warrior',
    description: '7-day coding streak',
    icon: '\u{1F525}',
    check: (storage) => storage.getProgress().currentStreak >= 7,
  },
  {
    id: 'streak_30',
    name: 'Streak Master',
    description: '30-day coding streak',
    icon: '\u{1F525}',
    check: (storage) => storage.getProgress().currentStreak >= 30,
  },
  {
    id: 'ten_concepts',
    name: 'Knowledge Seeker',
    description: 'Learn 10 concepts',
    icon: '\u{1F4D6}',
    check: (storage) => {
      const progress = storage.getProgress();
      let total = 0;
      for (const lang of Object.values(progress.languages)) {
        total += lang.conceptsLearned.filter(c => c.understood).length;
      }
      return total >= 10;
    },
  },
  {
    id: 'fifty_concepts',
    name: 'Knowledge Master',
    description: 'Learn 50 concepts',
    icon: '\u{1F393}',
    check: (storage) => {
      const progress = storage.getProgress();
      let total = 0;
      for (const lang of Object.values(progress.languages)) {
        total += lang.conceptsLearned.filter(c => c.understood).length;
      }
      return total >= 50;
    },
  },
];

export class BadgeManager {
  constructor(private storage: StorageManager) {}

  async checkAndAward(language: string): Promise<string[]> {
    const progress = this.storage.getProgress();
    const existingBadgeIds = new Set(progress.badges.map(b => b.id));
    const newBadges: string[] = [];

    for (const def of BADGE_DEFINITIONS) {
      if (existingBadgeIds.has(def.id)) { continue; }

      if (def.check(this.storage, language)) {
        const badge: Badge = {
          id: def.id,
          name: def.name,
          description: def.description,
          icon: def.icon,
          earnedDate: new Date().toISOString(),
        };

        progress.badges.push(badge);
        newBadges.push(`${def.icon} ${def.name}`);
      }
    }

    if (newBadges.length > 0) {
      await this.storage.saveProgress(progress);
    }

    return newBadges;
  }

  getAllBadges(): Array<BadgeDefinition & { earned: boolean; earnedDate?: string }> {
    const progress = this.storage.getProgress();
    const earnedMap = new Map(progress.badges.map(b => [b.id, b.earnedDate]));

    return BADGE_DEFINITIONS.map(def => ({
      ...def,
      earned: earnedMap.has(def.id),
      earnedDate: earnedMap.get(def.id),
    }));
  }
}
