import * as vscode from 'vscode';
import { Logger } from '../utils/Logger';

export class StatusBarManager implements vscode.Disposable {
  private statusBarItem: vscode.StatusBarItem;
  private stuckBarItem: vscode.StatusBarItem;
  private isActive = true;

  constructor() {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.statusBarItem.command = 'codeSensei.toggleActive';
    this.setActive(true);
    this.statusBarItem.show();

    this.stuckBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      99
    );
    this.stuckBarItem.command = 'codeSensei.showNudge';
    this.stuckBarItem.hide();
  }

  setActive(active: boolean): void {
    this.isActive = active;
    if (active) {
      this.statusBarItem.text = '\u{1F94B} CodeSensei';
      this.statusBarItem.tooltip = 'CodeSensei is active — click to toggle';
      this.statusBarItem.backgroundColor = undefined;
    } else {
      this.statusBarItem.text = '\u{1F94B} CodeSensei (paused)';
      this.statusBarItem.tooltip = 'CodeSensei is paused — click to resume';
      this.statusBarItem.backgroundColor = new vscode.ThemeColor(
        'statusBarItem.warningBackground'
      );
    }
  }

  setAnalyzing(): void {
    if (!this.isActive) { return; }
    this.statusBarItem.text = '\u{1F94B} CodeSensei \u{2728}';
    this.statusBarItem.tooltip = 'Analyzing your code...';

    // Reset after a delay
    setTimeout(() => {
      if (this.isActive) {
        this.setActive(true);
      }
    }, 3000);
  }

  setOffline(): void {
    this.statusBarItem.text = '\u{1F94B} CodeSensei (offline)';
    this.statusBarItem.tooltip = 'AI provider is unavailable — local patterns only';
  }

  showStuckNudge(message: string): void {
    this.stuckBarItem.text = '\u{1F914} Need a hint?';
    this.stuckBarItem.tooltip = message;
    this.stuckBarItem.show();

    // Auto-hide after 30 seconds
    setTimeout(() => {
      this.stuckBarItem.hide();
    }, 30000);
  }

  hideStuckNudge(): void {
    this.stuckBarItem.hide();
  }

  showXPGain(xp: number): void {
    const originalText = this.statusBarItem.text;
    this.statusBarItem.text = `\u{1F94B} +${xp} XP`;

    setTimeout(() => {
      this.statusBarItem.text = originalText;
    }, 2000);
  }

  dispose(): void {
    this.statusBarItem.dispose();
    this.stuckBarItem.dispose();
  }
}
