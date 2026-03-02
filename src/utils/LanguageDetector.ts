import * as vscode from 'vscode';

const LANGUAGE_MAP: Record<string, string> = {
  python: 'python',
  javascript: 'javascript',
  typescript: 'typescript',
  typescriptreact: 'typescript',
  javascriptreact: 'javascript',
  go: 'go',
  rust: 'rust',
  java: 'java',
  csharp: 'csharp',
  cpp: 'cpp',
  c: 'c',
  ruby: 'ruby',
  php: 'php',
  swift: 'swift',
  kotlin: 'kotlin',
  scala: 'scala',
  r: 'r',
  lua: 'lua',
  dart: 'dart',
  elixir: 'elixir',
};

const SUPPORTED_LANGUAGES = new Set(['python', 'go', 'javascript', 'typescript']);

export class LanguageDetector {
  static detect(document: vscode.TextDocument): string {
    const langId = document.languageId;
    return LANGUAGE_MAP[langId] || langId;
  }

  static isSupported(language: string): boolean {
    return SUPPORTED_LANGUAGES.has(language);
  }

  static hasDeepSupport(language: string): boolean {
    return ['python', 'go', 'typescript', 'javascript'].includes(language);
  }
}
