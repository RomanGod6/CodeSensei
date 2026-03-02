import * as vscode from 'vscode';
import { CodeContext, TriggerEvent } from '../types';
import { DiffExtractor } from './DiffExtractor';
import { IntentDetector } from './IntentDetector';
import { LanguageDetector } from '../utils/LanguageDetector';

const CONTEXT_WINDOW = 20; // lines above and below

export class ContextCollector {
  private diffExtractor = new DiffExtractor();
  private intentDetector: IntentDetector;

  constructor(intentDetector?: IntentDetector) {
    this.intentDetector = intentDetector || new IntentDetector();
  }

  async collect(event: TriggerEvent): Promise<CodeContext> {
    const document = event.document;
    const language = LanguageDetector.detect(document);
    const fileContent = document.getText();

    // Determine the focus area
    const focusRange = this.getFocusRange(event);
    const surroundingCode = this.getSurroundingCode(document, focusRange);

    // Extract imports
    const imports = this.extractImports(fileContent, language);

    // Extract comments
    const comments = this.extractComments(fileContent, language);

    // Get diff since last analysis
    const diff = this.diffExtractor.getDiff(document.uri.toString(), fileContent);

    // Detect intent
    const intent = this.intentDetector.detect(document, imports, comments);

    return {
      language,
      fileName: this.getFileName(document),
      filePath: document.uri.fsPath,
      fileContent: this.truncateContent(fileContent),
      surroundingCode,
      lineNumbers: focusRange,
      imports,
      diff,
      comments,
      intent,
      triggerType: event.type,
    };
  }

  private getFocusRange(event: TriggerEvent): { start: number; end: number } {
    const document = event.document;
    const totalLines = document.lineCount;

    if (event.changeRange) {
      const start = Math.max(0, event.changeRange.start.line - CONTEXT_WINDOW);
      const end = Math.min(totalLines - 1, event.changeRange.end.line + CONTEXT_WINDOW);
      return { start, end };
    }

    // For save events, analyze the whole file (but limit to reasonable size)
    if (event.type === 'save') {
      return { start: 0, end: Math.min(totalLines - 1, 200) };
    }

    // For error events, focus on the diagnostic locations
    if (event.diagnostics && event.diagnostics.length > 0) {
      const firstError = event.diagnostics[0];
      const start = Math.max(0, firstError.range.start.line - CONTEXT_WINDOW);
      const end = Math.min(totalLines - 1, firstError.range.end.line + CONTEXT_WINDOW);
      return { start, end };
    }

    // Default: use cursor position or file start
    const editor = vscode.window.activeTextEditor;
    if (editor && editor.document.uri.toString() === document.uri.toString()) {
      const cursorLine = editor.selection.active.line;
      const start = Math.max(0, cursorLine - CONTEXT_WINDOW);
      const end = Math.min(totalLines - 1, cursorLine + CONTEXT_WINDOW);
      return { start, end };
    }

    return { start: 0, end: Math.min(totalLines - 1, 40) };
  }

  private getSurroundingCode(
    document: vscode.TextDocument,
    range: { start: number; end: number }
  ): string {
    const lines: string[] = [];
    for (let i = range.start; i <= range.end; i++) {
      const line = document.lineAt(i);
      lines.push(`${i + 1}: ${line.text}`);
    }
    return lines.join('\n');
  }

  private extractImports(content: string, language: string): string[] {
    const lines = content.split('\n');
    const imports: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();

      switch (language) {
        case 'python':
          if (trimmed.startsWith('import ') || trimmed.startsWith('from ')) {
            imports.push(trimmed);
          }
          break;
        case 'javascript':
        case 'typescript':
          if (trimmed.startsWith('import ') || trimmed.match(/^const\s+.*=\s*require\(/)) {
            imports.push(trimmed);
          }
          break;
        case 'go':
          if (trimmed.startsWith('import ') || trimmed === 'import (' || (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
            imports.push(trimmed);
          }
          break;
        default:
          if (trimmed.startsWith('import ') || trimmed.startsWith('#include') || trimmed.startsWith('using ')) {
            imports.push(trimmed);
          }
      }
    }

    return imports;
  }

  private extractComments(content: string, language: string): string[] {
    const comments: string[] = [];
    const lines = content.split('\n');

    for (const line of lines) {
      const trimmed = line.trim();

      // Single-line comments
      if (trimmed.startsWith('//') || trimmed.startsWith('#')) {
        comments.push(trimmed);
      }

      // Look for sensei-specific comments
      if (trimmed.toLowerCase().includes('sensei:') ||
          trimmed.toLowerCase().includes('todo') ||
          trimmed.toLowerCase().includes('fixme') ||
          trimmed.toLowerCase().includes('hack') ||
          trimmed.includes('???') ||
          trimmed.toLowerCase().includes('how do i')) {
        if (!comments.includes(trimmed)) {
          comments.push(trimmed);
        }
      }
    }

    return comments.slice(0, 20); // Limit to avoid token bloat
  }

  private getFileName(document: vscode.TextDocument): string {
    const path = document.uri.fsPath;
    const parts = path.split(/[/\\]/);
    return parts[parts.length - 1];
  }

  private truncateContent(content: string): string {
    const lines = content.split('\n');
    if (lines.length > 200) {
      return lines.slice(0, 200).join('\n') + '\n... (truncated)';
    }
    return content;
  }
}
