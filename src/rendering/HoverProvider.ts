import * as vscode from 'vscode';
import { Hint, CATEGORY_ICONS } from '../types';
import { HintDecorator } from './HintDecorator';

export class SenseiHoverProvider implements vscode.HoverProvider {
  constructor(private hintDecorator: HintDecorator) {}

  provideHover(
    document: vscode.TextDocument,
    position: vscode.Position,
  ): vscode.Hover | undefined {
    const uri = document.uri.toString();
    const hints = this.hintDecorator.getHintsForFile(uri);

    // Find hints for this line
    const lineHints = hints.filter(h => h.line === position.line + 1);
    if (lineHints.length === 0) {
      return undefined;
    }

    const contents: vscode.MarkdownString[] = [];

    for (const hint of lineHints) {
      const md = new vscode.MarkdownString();
      md.isTrusted = true;
      md.supportThemeIcons = true;

      const icon = CATEGORY_ICONS[hint.category];
      const categoryLabel = this.getCategoryLabel(hint.category);

      md.appendMarkdown(`### ${icon} ${categoryLabel}\n\n`);
      md.appendMarkdown(`${hint.hoverExplanation}\n\n`);

      if (hint.suggestedFixApproach) {
        md.appendMarkdown(`**Approach:** ${hint.suggestedFixApproach}\n\n`);
      }

      if (hint.deepDive) {
        md.appendMarkdown(`---\n\n`);
        md.appendMarkdown(`**Deep Dive:**\n\n${hint.deepDive}\n\n`);
      }

      if (hint.relatedConcepts && hint.relatedConcepts.length > 0) {
        md.appendMarkdown(`*Related: ${hint.relatedConcepts.join(', ')}*\n\n`);
      }

      // Action links
      md.appendMarkdown(`---\n\n`);
      md.appendMarkdown(
        `[Got it](command:codeSensei.dismissHint?${encodeURIComponent(JSON.stringify({ conceptId: hint.conceptId, language: 'auto' }))}) | ` +
        `[Don't show this type](command:codeSensei.muteCategory?${encodeURIComponent(JSON.stringify({ category: hint.category }))})`
      );

      contents.push(md);
    }

    return new vscode.Hover(contents);
  }

  private getCategoryLabel(category: Hint['category']): string {
    switch (category) {
      case 'performance': return 'Performance';
      case 'concept': return 'Concept';
      case 'anti_pattern': return 'Anti-Pattern';
      case 'idiomatic': return 'Idiomatic Code';
      case 'intent_nudge': return 'Intent Nudge';
      default: return 'Hint';
    }
  }
}
