import * as vscode from 'vscode';
import { Hint, PatternRule, CodeContext, HintCategory } from '../types';

const LOCAL_PATTERNS: PatternRule[] = [
  // Python patterns
  {
    id: 'python.mutable_default',
    language: 'python',
    regex: /def\s+\w+\(.*=\s*(\[\]|\{\}|\bset\(\))\)/,
    hint: 'Mutable default argument — this list/dict is shared across all calls',
    category: 'anti_pattern',
    conceptId: 'python.mutable_default_args',
    severity: 'warning',
  },
  {
    id: 'python.bare_except',
    language: 'python',
    regex: /except\s*:/,
    hint: 'Bare except catches everything including KeyboardInterrupt — be specific',
    category: 'anti_pattern',
    conceptId: 'python.bare_except',
    severity: 'warning',
  },
  {
    id: 'python.string_concat_loop',
    language: 'python',
    regex: /for\s+\w+\s+in\s+.*:\s*\n\s+\w+\s*\+=\s*['"]/,
    hint: 'String concatenation in a loop is O(n\u00B2) — consider using join()',
    category: 'performance',
    conceptId: 'python.string_join',
    severity: 'suggestion',
  },
  {
    id: 'python.isinstance_check',
    language: 'python',
    regex: /type\(\w+\)\s*==\s*/,
    hint: 'Use isinstance() instead of type() == for type checking — it handles inheritance',
    category: 'idiomatic',
    conceptId: 'python.isinstance_vs_type',
    severity: 'suggestion',
  },
  {
    id: 'python.manual_file_close',
    language: 'python',
    regex: /\w+\s*=\s*open\([^)]+\)(?!.*\bwith\b)/,
    hint: 'Use a "with" statement for file handling — it auto-closes even on errors',
    category: 'idiomatic',
    conceptId: 'python.context_manager',
    severity: 'suggestion',
  },

  // Go patterns
  {
    id: 'go.unused_error',
    language: 'go',
    regex: /,\s*_\s*:?=\s*\w+\.\w+\(/,
    hint: 'Discarded error — in Go, always handle or explicitly document ignored errors',
    category: 'anti_pattern',
    conceptId: 'go.error_handling_basics',
    severity: 'warning',
  },
  {
    id: 'go.init_function',
    language: 'go',
    regex: /func\s+init\s*\(\s*\)/,
    hint: 'init() runs automatically — consider explicit initialization for testability',
    category: 'concept',
    conceptId: 'go.init_function',
    severity: 'info',
  },
  {
    id: 'go.panic_usage',
    language: 'go',
    regex: /panic\(/,
    hint: 'panic() should be reserved for truly unrecoverable errors — prefer returning errors',
    category: 'anti_pattern',
    conceptId: 'go.panic_vs_error',
    severity: 'warning',
  },

  // JavaScript/TypeScript patterns
  {
    id: 'js.var_usage',
    language: 'javascript',
    regex: /\bvar\s+\w+/,
    hint: 'var has function scope and hoisting — prefer let/const for block scoping',
    category: 'idiomatic',
    conceptId: 'js.let_const_var',
    severity: 'suggestion',
  },
  {
    id: 'js.loose_equality',
    language: 'javascript',
    regex: /[^!=]==[^=]/,
    hint: '== uses type coercion which can cause surprising results — prefer ===',
    category: 'anti_pattern',
    conceptId: 'js.strict_equality',
    severity: 'suggestion',
  },
  {
    id: 'js.nested_callbacks',
    language: 'javascript',
    regex: /\w+\([^)]*function\s*\([^)]*\)\s*\{[^}]*\w+\([^)]*function/,
    hint: 'Nested callbacks create "callback hell" — consider using Promises or async/await',
    category: 'idiomatic',
    conceptId: 'js.async_patterns',
    severity: 'suggestion',
  },
  {
    id: 'ts.any_type',
    language: 'typescript',
    regex: /:\s*any\b/,
    hint: 'Using "any" defeats the purpose of TypeScript — try a more specific type',
    category: 'anti_pattern',
    conceptId: 'ts.avoid_any',
    severity: 'suggestion',
  },
  {
    id: 'js.console_log',
    language: 'javascript',
    regex: /console\.log\(/,
    hint: 'console.log left in code — consider using a proper logger for production',
    category: 'anti_pattern',
    conceptId: 'js.proper_logging',
    severity: 'info',
  },
];

// Also apply JS patterns to TS
const TS_PATTERNS = LOCAL_PATTERNS
  .filter(p => p.language === 'javascript')
  .map(p => ({ ...p, language: 'typescript' }));

const ALL_PATTERNS = [...LOCAL_PATTERNS, ...TS_PATTERNS];

export class LocalPatternCache {
  check(context: CodeContext): Hint[] {
    const hints: Hint[] = [];
    const language = context.language;
    const relevantPatterns = ALL_PATTERNS.filter(p => p.language === language);

    if (relevantPatterns.length === 0) {
      return hints;
    }

    const lines = context.fileContent.split('\n');

    for (const pattern of relevantPatterns) {
      for (let i = 0; i < lines.length; i++) {
        if (pattern.regex.test(lines[i])) {
          // Check category filter
          if (!this.isCategoryEnabled(pattern.category)) {
            continue;
          }

          hints.push({
            line: i + 1,
            category: pattern.category,
            severity: pattern.severity,
            inlineText: pattern.hint.substring(0, 80),
            hoverExplanation: pattern.hint,
            conceptId: pattern.conceptId,
          });
          break; // One match per pattern
        }
      }
    }

    return hints.slice(0, 3); // Limit to 3 local hints
  }

  private isCategoryEnabled(category: HintCategory): boolean {
    const config = vscode.workspace.getConfiguration('codeSensei.hintCategories');
    const categoryMap: Record<HintCategory, string> = {
      performance: 'performance',
      concept: 'concepts',
      anti_pattern: 'antiPatterns',
      idiomatic: 'idiomatic',
      intent_nudge: 'intentNudge',
    };
    return config.get<boolean>(categoryMap[category], true);
  }
}
