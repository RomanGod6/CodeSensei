import * as vscode from 'vscode';
import { SkillLevel } from '../types';

interface AssessmentResult {
  level: SkillLevel;
  confidence: number;
}

export class SkillAssessor {
  assess(document: vscode.TextDocument): AssessmentResult {
    const content = document.getText();
    const language = document.languageId;
    const lines = content.split('\n');

    let beginnerScore = 0;
    let intermediateScore = 0;
    let advancedScore = 0;
    let totalSignals = 0;

    // Variable naming analysis
    const varPattern = this.getVariablePattern(language);
    if (varPattern) {
      const vars = [...content.matchAll(varPattern)].map(m => m[1]).filter(Boolean);
      for (const v of vars) {
        totalSignals++;
        if (v.match(/^[a-z]$|^temp$|^data$|^x$|^i$/)) {
          beginnerScore++;
        } else if (v.match(/^[a-z_]{4,15}$/)) {
          intermediateScore++;
        } else if (v.match(/^[a-z][a-zA-Z_]{10,}$/)) {
          advancedScore++;
        }
      }
    }

    // Error handling analysis
    const errorPatterns = this.getErrorPatterns(language);
    if (errorPatterns) {
      if (!content.match(errorPatterns.basic)) {
        beginnerScore += 2;
        totalSignals += 2;
      } else if (content.match(errorPatterns.advanced)) {
        advancedScore += 2;
        totalSignals += 2;
      } else {
        intermediateScore += 2;
        totalSignals += 2;
      }
    }

    // Code structure analysis
    const hasClasses = content.match(/class\s+\w+/g);
    const hasFunctions = content.match(/function\s+\w+|def\s+\w+|func\s+\w+/g);
    const hasModules = content.match(/export\s+|module\.|import\s+/g);

    if (!hasFunctions || hasFunctions.length <= 1) {
      beginnerScore += 2;
    } else if (hasClasses && hasClasses.length > 0) {
      advancedScore += 2;
    } else {
      intermediateScore += 2;
    }
    totalSignals += 2;

    if (hasModules && hasModules.length > 3) {
      advancedScore++;
      totalSignals++;
    }

    // Type annotations (for Python/TypeScript)
    if (['python', 'typescript'].includes(language)) {
      const typeAnnotations = content.match(/:\s*\w+[\[\]<>,\s]*[=\n)]/g) || [];
      if (typeAnnotations.length > 5) {
        advancedScore += 2;
      } else if (typeAnnotations.length > 0) {
        intermediateScore++;
      } else {
        beginnerScore++;
      }
      totalSignals += 2;
    }

    // File length as a signal (check larger threshold first)
    if (lines.length > 500) {
      advancedScore++;
    } else if (lines.length > 200) {
      intermediateScore++;
    }
    totalSignals++;

    // Determine level
    const total = beginnerScore + intermediateScore + advancedScore;
    if (total === 0) {
      return { level: 'beginner', confidence: 0.3 };
    }

    const beginnerPct = beginnerScore / total;
    const intermediatePct = intermediateScore / total;
    const advancedPct = advancedScore / total;

    let level: SkillLevel;
    let confidence: number;

    if (advancedPct > 0.4) {
      level = 'advanced';
      confidence = advancedPct;
    } else if (intermediatePct > 0.35 || (intermediatePct + advancedPct) > 0.5) {
      level = 'intermediate';
      confidence = intermediatePct;
    } else {
      level = 'beginner';
      confidence = beginnerPct;
    }

    // Adjust confidence based on total signals
    confidence = Math.min(confidence, totalSignals > 10 ? 0.9 : totalSignals * 0.09);

    return { level, confidence: Math.round(confidence * 100) / 100 };
  }

  private getVariablePattern(language: string): RegExp | null {
    switch (language) {
      case 'python':
        return /\b([a-z_]\w*)\s*=/g;
      case 'javascript':
      case 'typescript':
        return /(?:let|const|var)\s+([a-zA-Z_$]\w*)/g;
      case 'go':
        return /\b([a-z]\w*)\s*:=/g;
      default:
        return null;
    }
  }

  private getErrorPatterns(language: string): { basic: RegExp; advanced: RegExp } | null {
    switch (language) {
      case 'python':
        return {
          basic: /try:|except\s/,
          advanced: /except\s+\w+Error|raise\s+\w+Error|logging\.\w+/,
        };
      case 'javascript':
      case 'typescript':
        return {
          basic: /try\s*\{|catch\s*\(/,
          advanced: /instanceof\s+\w+Error|new\s+\w*Error|Promise\.allSettled/,
        };
      case 'go':
        return {
          basic: /if\s+err\s*!=\s*nil/,
          advanced: /fmt\.Errorf.*%w|errors\.Is|errors\.As|errors\.New/,
        };
      default:
        return null;
    }
  }
}
