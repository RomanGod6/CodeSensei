import * as vscode from 'vscode';
import { Hint, CATEGORY_ICONS } from '../types';
import { Logger } from '../utils/Logger';

interface ActiveDecoration {
  type: vscode.TextEditorDecorationType;
  hints: Hint[];
}

export class HintDecorator implements vscode.Disposable {
  private decorations = new Map<string, ActiveDecoration[]>();

  applyHints(editor: vscode.TextEditor, hints: Hint[]): void {
    const uri = editor.document.uri.toString();

    // Clear existing decorations for this file
    this.clearFile(uri, editor);

    if (hints.length === 0) {
      return;
    }

    const activeDecorations: ActiveDecoration[] = [];

    for (const hint of hints) {
      const line = Math.max(0, hint.line - 1);
      if (line >= editor.document.lineCount) { continue; }

      const icon = CATEGORY_ICONS[hint.category];
      const decorationType = this.createDecorationType(hint);

      const range = new vscode.Range(line, 0, line, 0);
      editor.setDecorations(decorationType, [
        {
          range,
          renderOptions: {
            after: {
              contentText: `  ${icon} ${hint.inlineText}`,
              color: this.getColor(hint.severity),
              fontStyle: 'italic',
              fontWeight: 'normal',
            },
          },
        },
      ]);

      activeDecorations.push({ type: decorationType, hints: [hint] });
    }

    this.decorations.set(uri, activeDecorations);
    Logger.debug(`Applied ${hints.length} hint decorations to ${uri}`);
  }

  clearFile(uri: string, editor?: vscode.TextEditor): void {
    const existing = this.decorations.get(uri);
    if (existing) {
      for (const deco of existing) {
        if (editor) {
          editor.setDecorations(deco.type, []);
        }
        deco.type.dispose();
      }
      this.decorations.delete(uri);
    }
  }

  clearAll(): void {
    for (const [uri, decos] of this.decorations) {
      for (const deco of decos) {
        deco.type.dispose();
      }
    }
    this.decorations.clear();
  }

  getHintsForFile(uri: string): Hint[] {
    const decos = this.decorations.get(uri);
    if (!decos) { return []; }
    return decos.flatMap(d => d.hints);
  }

  private createDecorationType(hint: Hint): vscode.TextEditorDecorationType {
    return vscode.window.createTextEditorDecorationType({
      isWholeLine: true,
      after: {
        margin: '0 0 0 2em',
        color: this.getColor(hint.severity),
        fontStyle: 'italic',
      },
    });
  }

  private getColor(severity: Hint['severity']): string {
    switch (severity) {
      case 'warning':
        return new vscode.ThemeColor('editorWarning.foreground').toString();
      case 'suggestion':
        return new vscode.ThemeColor('editorInfo.foreground').toString();
      case 'info':
      default:
        return '#888888';
    }
  }

  dispose(): void {
    this.clearAll();
  }
}
