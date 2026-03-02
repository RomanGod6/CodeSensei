import * as vscode from 'vscode';
import { Hint, CATEGORY_ICONS } from '../types';
import { HintDecorator } from './HintDecorator';

export class SenseiCodeLensProvider implements vscode.CodeLensProvider {
  private _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
  readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

  constructor(private hintDecorator: HintDecorator) {}

  provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const uri = document.uri.toString();
    const hints = this.hintDecorator.getHintsForFile(uri);
    const lenses: vscode.CodeLens[] = [];

    for (const hint of hints) {
      const line = Math.max(0, hint.line - 1);
      if (line >= document.lineCount) { continue; }

      const range = new vscode.Range(line, 0, line, 0);
      const icon = CATEGORY_ICONS[hint.category];

      lenses.push(new vscode.CodeLens(range, {
        title: `${icon} ${hint.inlineText}`,
        command: 'codeSensei.showHintDetail',
        arguments: [hint],
      }));
    }

    return lenses;
  }

  refresh(): void {
    this._onDidChangeCodeLenses.fire();
  }

  dispose(): void {
    this._onDidChangeCodeLenses.dispose();
  }
}
