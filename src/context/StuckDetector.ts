import * as vscode from 'vscode';
import { Debouncer } from '../utils/Debouncer';

export interface StuckSignal {
  isStuck: boolean;
  reason?: string;
  context?: string;
}

export class StuckDetector implements vscode.Disposable {
  private disposables: vscode.Disposable[] = [];
  private debouncer = new Debouncer();
  private editHistory: Array<{ line: number; text: string; time: number }> = [];
  private undoCount = 0;
  private lastUndoTime = 0;
  private onStuckCallback?: (signal: StuckSignal) => void;

  initialize(): void {
    // Track rapid edits on the same line
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument((event) => {
        if (event.contentChanges.length === 0) { return; }

        const now = Date.now();
        for (const change of event.contentChanges) {
          this.editHistory.push({
            line: change.range.start.line,
            text: change.text,
            time: now,
          });
        }

        // Keep only last 30 seconds of history
        const cutoff = now - 30000;
        this.editHistory = this.editHistory.filter(e => e.time > cutoff);

        // Check for stuck patterns
        this.debouncer.debounce('stuck-check', () => {
          this.checkStuckPatterns();
        }, 2000);
      })
    );

    // Track TODO/??? comments
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument((event) => {
        for (const change of event.contentChanges) {
          const text = change.text.toLowerCase();
          if (text.includes('todo') || text.includes('???') ||
              text.includes('how do i') || text.includes('fixme')) {
            this.debouncer.debounce('stuck-comment', () => {
              this.emitStuck('You wrote a question or TODO — need a nudge?',
                change.text);
            }, 3000);
          }
        }
      })
    );
  }

  onStuck(callback: (signal: StuckSignal) => void): void {
    this.onStuckCallback = callback;
  }

  detectFromContext(content: string, cursorLine: number): StuckSignal {
    const lines = content.split('\n');

    // Check for empty function body at cursor
    if (cursorLine > 0 && cursorLine < lines.length) {
      const currentLine = lines[cursorLine].trim();
      const prevLine = lines[cursorLine - 1]?.trim() || '';

      // Empty function body
      if (currentLine === '' || currentLine === '}' || currentLine === 'pass') {
        if (prevLine.match(/def\s+\w+|function\s+\w+|func\s+\w+|=>\s*\{/)) {
          return {
            isStuck: true,
            reason: 'Empty function body after signature',
            context: prevLine,
          };
        }
      }
    }

    return { isStuck: false };
  }

  private checkStuckPatterns(): void {
    const now = Date.now();

    // Pattern: Editing same line repeatedly (3+ times in 15 seconds)
    const recentEdits = this.editHistory.filter(e => e.time > now - 15000);
    const lineEditCounts = new Map<number, number>();
    for (const edit of recentEdits) {
      lineEditCounts.set(edit.line, (lineEditCounts.get(edit.line) || 0) + 1);
    }

    for (const [line, count] of lineEditCounts) {
      if (count >= 5) {
        this.emitStuck(
          'You seem to be editing the same line repeatedly — need a hint?',
          `Line ${line + 1}, edited ${count} times in 15 seconds`
        );
        return;
      }
    }

    // Pattern: Lots of deletions (undo-like behavior)
    const deletions = recentEdits.filter(e => e.text === '');
    if (deletions.length > 5) {
      this.emitStuck(
        'Lots of deletions — would a different approach help?',
        `${deletions.length} deletions in recent edits`
      );
    }
  }

  private emitStuck(reason: string, context?: string): void {
    if (this.onStuckCallback) {
      this.onStuckCallback({
        isStuck: true,
        reason,
        context,
      });
    }
  }

  dispose(): void {
    this.debouncer.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables = [];
  }
}
