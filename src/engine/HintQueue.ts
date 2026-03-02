import * as vscode from 'vscode';
import { Hint } from '../types';

export class HintQueue {
  private fileHintCounts = new Map<string, number>();
  private sessionHintCount = 0;

  canAddMore(): boolean {
    const config = vscode.workspace.getConfiguration('codeSensei');
    const maxPerSession = config.get<number>('maxHintsPerSession', 20);
    return this.sessionHintCount < maxPerSession;
  }

  canAddForFile(fileUri: string): boolean {
    const config = vscode.workspace.getConfiguration('codeSensei');
    const maxPerFile = config.get<number>('maxHintsPerFile', 5);
    const count = this.fileHintCounts.get(fileUri) || 0;
    return count < maxPerFile;
  }

  add(hints: Hint[], fileUri?: string): Hint[] {
    const config = vscode.workspace.getConfiguration('codeSensei');
    const maxPerFile = config.get<number>('maxHintsPerFile', 5);
    const maxPerSession = config.get<number>('maxHintsPerSession', 20);

    const accepted: Hint[] = [];

    for (const hint of hints) {
      if (this.sessionHintCount >= maxPerSession) {
        break;
      }

      if (fileUri) {
        const count = this.fileHintCounts.get(fileUri) || 0;
        if (count >= maxPerFile) {
          break;
        }
        this.fileHintCounts.set(fileUri, count + 1);
      }

      this.sessionHintCount++;
      accepted.push(hint);
    }

    return accepted;
  }

  resetFile(fileUri: string): void {
    this.fileHintCounts.delete(fileUri);
  }

  resetSession(): void {
    this.fileHintCounts.clear();
    this.sessionHintCount = 0;
  }

  getSessionCount(): number {
    return this.sessionHintCount;
  }
}
