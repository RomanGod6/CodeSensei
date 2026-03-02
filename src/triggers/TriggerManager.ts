import * as vscode from 'vscode';
import { TriggerEvent, TriggerType } from '../types';
import { Debouncer } from '../utils/Debouncer';
import { Logger } from '../utils/Logger';

export type TriggerCallback = (event: TriggerEvent) => Promise<void>;

export class TriggerManager implements vscode.Disposable {
  private disposables: vscode.Disposable[] = [];
  private debouncer = new Debouncer();
  private callbacks: TriggerCallback[] = [];
  private enabled = true;

  constructor() {}

  initialize(): void {
    // On save trigger
    this.disposables.push(
      vscode.workspace.onDidSaveTextDocument((doc) => {
        if (!this.isEnabled('onSave')) { return; }
        this.fire({
          type: 'save',
          document: doc,
          timestamp: Date.now(),
        });
      })
    );

    // On change (pause detection) trigger
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument((event) => {
        if (!this.isEnabled('onPause')) { return; }
        if (event.contentChanges.length === 0) { return; }

        const doc = event.document;
        const pauseDuration = this.getPauseDuration();

        this.debouncer.debounce(`pause:${doc.uri.toString()}`, () => {
          this.fire({
            type: 'pause',
            document: doc,
            timestamp: Date.now(),
            pauseDuration,
          });
        }, pauseDuration);
      })
    );

    // On function complete trigger — detects closing braces/dedents
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument((event) => {
        if (!this.isEnabled('onFunctionComplete')) { return; }
        if (event.contentChanges.length === 0) { return; }

        for (const change of event.contentChanges) {
          if (this.isFunctionComplete(change, event.document)) {
            this.debouncer.debounce(`func:${event.document.uri.toString()}`, () => {
              this.fire({
                type: 'function_complete',
                document: event.document,
                timestamp: Date.now(),
                changeRange: change.range,
              });
            }, 2000);
          }
        }
      })
    );

    // On error trigger — listens for diagnostic changes
    this.disposables.push(
      vscode.languages.onDidChangeDiagnostics((event) => {
        if (!this.isEnabled('onError')) { return; }

        for (const uri of event.uris) {
          const diagnostics = vscode.languages.getDiagnostics(uri);
          const errors = diagnostics.filter(
            d => d.severity === vscode.DiagnosticSeverity.Error
          );

          if (errors.length > 0) {
            this.debouncer.debounce(`error:${uri.toString()}`, async () => {
              const doc = await vscode.workspace.openTextDocument(uri);
              this.fire({
                type: 'error',
                document: doc,
                timestamp: Date.now(),
                diagnostics: errors,
              });
            }, 3000);
          }
        }
      })
    );

    Logger.info('TriggerManager initialized');
  }

  onTrigger(callback: TriggerCallback): void {
    this.callbacks.push(callback);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.debouncer.cancelAll();
    }
  }

  private async fire(event: TriggerEvent): Promise<void> {
    if (!this.enabled) { return; }
    if (this.isQuietMode()) { return; }

    Logger.debug(`Trigger fired: ${event.type} for ${event.document.fileName}`);

    for (const callback of this.callbacks) {
      try {
        await callback(event);
      } catch (error) {
        Logger.error(`Trigger callback error for ${event.type}`, error);
      }
    }
  }

  private isEnabled(triggerKey: string): boolean {
    if (!this.enabled) { return false; }
    const config = vscode.workspace.getConfiguration('codeSensei.triggers');
    return config.get<boolean>(triggerKey, true);
  }

  private isQuietMode(): boolean {
    return vscode.workspace.getConfiguration('codeSensei').get<boolean>('quietMode', false);
  }

  private getPauseDuration(): number {
    return vscode.workspace.getConfiguration('codeSensei.triggers')
      .get<number>('onPauseDuration', 8000);
  }

  private isFunctionComplete(
    change: vscode.TextDocumentContentChangeEvent,
    document: vscode.TextDocument,
  ): boolean {
    const text = change.text.trim();
    const languageId = document.languageId;

    // Detect closing brace for C-style languages
    if (['javascript', 'typescript', 'go', 'java', 'csharp', 'rust', 'cpp', 'c'].includes(languageId)) {
      if (text === '}') {
        // Check if this closes a function-level block
        const line = change.range.start.line;
        if (line > 0) {
          const prevLine = document.lineAt(Math.max(0, line - 1)).text;
          // Simple heuristic: closing brace at low indent level
          const indent = change.range.start.character;
          if (indent <= 4) {
            return true;
          }
          // Or if previous content looks like function body
          if (prevLine.trim().length > 0) {
            return true;
          }
        }
      }
    }

    // Detect function end for Python (empty line after indented block)
    if (languageId === 'python') {
      if (text === '' && change.range.start.character === 0) {
        const line = change.range.start.line;
        if (line > 1) {
          const prevLine = document.lineAt(line - 1).text;
          // Previous line was indented (part of function body)
          if (prevLine.match(/^\s{4,}\S/)) {
            return true;
          }
        }
      }
    }

    return false;
  }

  dispose(): void {
    this.debouncer.dispose();
    for (const disposable of this.disposables) {
      disposable.dispose();
    }
    this.disposables = [];
  }
}
