import { StorageManager } from '../storage/StorageManager';

export class LessonDeduplicator {
  // In-memory cache for current session (fast lookup)
  private sessionSeen = new Map<string, Set<string>>();

  constructor(private storage: StorageManager) {}

  isDuplicate(language: string, conceptId: string): boolean {
    // Check session cache first
    const sessionConcepts = this.sessionSeen.get(language);
    if (sessionConcepts?.has(conceptId)) {
      return true;
    }

    // Check persistent storage — only skip if user marked as understood
    const learned = this.storage.getLearnedConceptIds(language);
    return learned.includes(conceptId);
  }

  record(language: string, conceptId: string): void {
    let sessionConcepts = this.sessionSeen.get(language);
    if (!sessionConcepts) {
      sessionConcepts = new Set();
      this.sessionSeen.set(language, sessionConcepts);
    }
    sessionConcepts.add(conceptId);
  }

  isConceptMastered(language: string, conceptId: string): boolean {
    const langProgress = this.storage.getLanguageProgress(language);
    const concept = langProgress.conceptsLearned.find(c => c.conceptId === conceptId);
    return concept?.understood === true && concept?.applied === true;
  }

  clearSession(): void {
    this.sessionSeen.clear();
  }
}
