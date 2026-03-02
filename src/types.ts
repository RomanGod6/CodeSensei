import * as vscode from 'vscode';

// ─── Hint & Analysis Types ──────────────────────────────────

export type HintCategory = 'performance' | 'concept' | 'anti_pattern' | 'idiomatic' | 'intent_nudge';
export type HintSeverity = 'info' | 'suggestion' | 'warning';
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
export type TrackingMode = 'minimal' | 'gamified';
export type ProviderName = 'anthropic' | 'openai' | 'ollama' | 'custom';
export type TriggerType = 'save' | 'pause' | 'function_complete' | 'error' | 'manual';

export interface Hint {
  line: number;
  category: HintCategory;
  severity: HintSeverity;
  inlineText: string;
  hoverExplanation: string;
  deepDive?: string;
  conceptId: string;
  suggestedFixApproach?: string;
  relatedConcepts?: string[];
}

export interface Praise {
  line: number;
  message: string;
}

export interface StuckNudge {
  detected: boolean;
  message: string;
}

export interface SkillAssessment {
  language: string;
  estimatedLevel: SkillLevel;
  confidence: number;
}

export interface AnalysisResult {
  hints: Hint[];
  praise: Praise[];
  stuckNudge: StuckNudge | null;
  skillAssessment: SkillAssessment;
  tokensUsed: number;
}

// ─── Trigger Types ──────────────────────────────────────────

export interface TriggerEvent {
  type: TriggerType;
  document: vscode.TextDocument;
  timestamp: number;
  changeRange?: vscode.Range;
  diagnostics?: vscode.Diagnostic[];
  pauseDuration?: number;
}

// ─── Provider Types ─────────────────────────────────────────

export interface AnalysisRequest {
  systemPrompt: string;
  contextPrompt: string;
  maxTokens: number;
  temperature: number;
}

export interface AnalysisResponse {
  hints: Hint[];
  praise: Praise[];
  stuckNudge: StuckNudge | null;
  skillAssessment: SkillAssessment;
  tokensUsed: number;
}

export interface AIProvider {
  name: string;
  analyze(request: AnalysisRequest): Promise<AnalysisResponse>;
  testConnection(): Promise<boolean>;
  estimateTokens(request: AnalysisRequest): number;
}

// ─── Context Types ──────────────────────────────────────────

export interface CodeContext {
  language: string;
  fileName: string;
  filePath: string;
  fileContent: string;
  surroundingCode: string;
  lineNumbers: { start: number; end: number };
  imports: string[];
  diff: string;
  comments: string[];
  intent?: string;
  triggerType: TriggerType;
}

// ─── Progress & Gamification Types ──────────────────────────

export interface UserProgress {
  version: string;
  languages: Record<string, LanguageProgress>;
  totalXP: number;
  currentStreak: number;
  longestStreak: number;
  badges: Badge[];
  lastActiveDate: string;
}

export interface LanguageProgress {
  skillLevel: SkillLevel;
  levelConfidence: number;
  conceptsLearned: ConceptRecord[];
  xp: number;
  hintsReceived: number;
  hintsApplied: number;
  sessionsCount: number;
  lastActiveDate: string;
}

export interface ConceptRecord {
  conceptId: string;
  firstSeen: string;
  timesSeen: number;
  understood: boolean;
  applied: boolean;
  category: HintCategory;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earnedDate: string;
}

export interface ConceptDefinition {
  name: string;
  cluster: string;
  difficulty: SkillLevel;
  prerequisites: string[];
  description: string;
  xpValue: number;
}

export interface ConceptCluster {
  name: string;
  order: number;
  concepts: string[];
}

export interface LanguageConceptMap {
  language: string;
  concepts: Record<string, ConceptDefinition>;
  clusters: Record<string, ConceptCluster>;
}

// ─── Configuration Types ────────────────────────────────────

export interface CodeSenseiConfig {
  provider: ProviderName;
  model: string;
  languages: string[];
  skillLevel: SkillLevel | 'auto';
  trackingMode: TrackingMode;
  triggers: {
    onSave: boolean;
    onPause: boolean;
    onPauseDuration: number;
    onFunctionComplete: boolean;
    onError: boolean;
  };
  maxHintsPerFile: number;
  maxHintsPerSession: number;
  hintCategories: {
    performance: boolean;
    concepts: boolean;
    antiPatterns: boolean;
    idiomatic: boolean;
    intentNudge: boolean;
  };
  quietMode: boolean;
  ollamaEndpoint: string;
  customEndpoint: string;
}

// ─── Pattern Types ──────────────────────────────────────────

export interface PatternRule {
  id: string;
  language: string;
  regex: RegExp;
  hint: string;
  category: HintCategory;
  conceptId: string;
  severity: HintSeverity;
}

// ─── Level & XP ─────────────────────────────────────────────

export interface LevelDefinition {
  level: number;
  xpRequired: number;
  title: string;
}

export const LEVEL_TABLE: LevelDefinition[] = [
  { level: 1, xpRequired: 0, title: 'Apprentice' },
  { level: 2, xpRequired: 100, title: 'Student' },
  { level: 3, xpRequired: 300, title: 'Practitioner' },
  { level: 4, xpRequired: 600, title: 'Journeyman' },
  { level: 5, xpRequired: 1000, title: 'Adept' },
  { level: 6, xpRequired: 1500, title: 'Expert' },
  { level: 7, xpRequired: 2500, title: 'Master' },
  { level: 8, xpRequired: 4000, title: 'Sensei' },
];

export const XP_VALUES = {
  hintViewed: 5,
  lessonRead: 10,
  suggestionApplied: 15,
  conceptMastered: 50,
  clusterCompleted: 100,
  dailyCoding: 10,
  streakWeek: 50,
  streakMonth: 200,
} as const;

// ─── Category Icons ─────────────────────────────────────────

export const CATEGORY_ICONS: Record<HintCategory, string> = {
  performance: '\u{1F4A1}',
  concept: '\u{1F4DA}',
  anti_pattern: '\u26A0\uFE0F',
  idiomatic: '\u{1F3AF}',
  intent_nudge: '\u{1F50D}',
};
