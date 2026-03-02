import * as vscode from 'vscode';

interface IntentSignal {
  pattern: RegExp;
  intent: string;
  confidence: number;
}

const FILE_NAME_SIGNALS: IntentSignal[] = [
  { pattern: /test[_.]|_test\.|\.test\.|\.spec\./i, intent: 'writing tests', confidence: 0.9 },
  { pattern: /middleware/i, intent: 'building middleware', confidence: 0.8 },
  { pattern: /auth|login|signup/i, intent: 'building authentication', confidence: 0.8 },
  { pattern: /api|route|endpoint|handler/i, intent: 'building an API', confidence: 0.7 },
  { pattern: /model|schema|entity/i, intent: 'defining data models', confidence: 0.7 },
  { pattern: /util|helper|common/i, intent: 'writing utility functions', confidence: 0.6 },
  { pattern: /config|settings/i, intent: 'configuring the application', confidence: 0.6 },
  { pattern: /cli|command/i, intent: 'building a CLI tool', confidence: 0.7 },
  { pattern: /parse|parser/i, intent: 'building a parser', confidence: 0.8 },
  { pattern: /component|widget/i, intent: 'building UI components', confidence: 0.7 },
  { pattern: /migration/i, intent: 'writing database migrations', confidence: 0.8 },
  { pattern: /server|app/i, intent: 'building a server application', confidence: 0.5 },
];

const IMPORT_SIGNALS: IntentSignal[] = [
  { pattern: /flask|express|fastapi|gin|http/i, intent: 'building a web server', confidence: 0.8 },
  { pattern: /react|vue|angular|svelte/i, intent: 'building a frontend application', confidence: 0.8 },
  { pattern: /pytest|jest|testing|unittest/i, intent: 'writing tests', confidence: 0.9 },
  { pattern: /pandas|numpy|scipy/i, intent: 'doing data analysis', confidence: 0.8 },
  { pattern: /tensorflow|torch|keras/i, intent: 'building ML models', confidence: 0.9 },
  { pattern: /sqlalchemy|prisma|mongoose|gorm/i, intent: 'working with a database', confidence: 0.8 },
  { pattern: /argparse|click|cobra/i, intent: 'building a CLI tool', confidence: 0.8 },
  { pattern: /socket|websocket/i, intent: 'building real-time communication', confidence: 0.7 },
  { pattern: /crypto|bcrypt|jwt/i, intent: 'implementing security features', confidence: 0.7 },
];

export class IntentDetector {
  private userSetIntent: string | undefined;

  detect(
    document: vscode.TextDocument,
    imports: string[],
    comments: string[],
  ): string | undefined {
    // User-set intent takes priority
    if (this.userSetIntent) {
      return this.userSetIntent;
    }

    const signals: Array<{ intent: string; confidence: number }> = [];

    // Check file name
    const fileName = document.fileName;
    for (const signal of FILE_NAME_SIGNALS) {
      if (signal.pattern.test(fileName)) {
        signals.push({ intent: signal.intent, confidence: signal.confidence });
      }
    }

    // Check imports
    const importText = imports.join(' ');
    for (const signal of IMPORT_SIGNALS) {
      if (signal.pattern.test(importText)) {
        signals.push({ intent: signal.intent, confidence: signal.confidence });
      }
    }

    // Check sensei comments
    for (const comment of comments) {
      const senseiMatch = comment.match(/sensei:\s*(.+)/i);
      if (senseiMatch) {
        return senseiMatch[1].trim();
      }
    }

    // Return the highest-confidence intent
    if (signals.length === 0) {
      return undefined;
    }

    signals.sort((a, b) => b.confidence - a.confidence);
    return signals[0].intent;
  }

  setIntent(intent: string): void {
    this.userSetIntent = intent;
  }

  clearIntent(): void {
    this.userSetIntent = undefined;
  }
}
