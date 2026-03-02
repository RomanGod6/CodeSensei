import { SkillLevel } from '../types';

const LEVEL_MODIFIERS: Record<SkillLevel, string> = {
  beginner: `SKILL LEVEL ADAPTATION — BEGINNER:
- Explain fundamental concepts that experienced devs take for granted
- Use analogies and simple language — avoid jargon without explanation
- Focus on "what does this do?" and "why would you do it this way?"
- Be extra encouraging — learning is hard and every step counts
- Prioritize: basic syntax understanding, common patterns, avoiding errors
- Don't overwhelm: prefer one clear lesson over multiple suggestions
- Example depth: explain what a loop does, what a function is, what a variable stores`,

  intermediate: `SKILL LEVEL ADAPTATION — INTERMEDIATE:
- Assume basic syntax knowledge — focus on patterns, best practices, idioms
- Name design patterns and concepts they may already use without knowing the name
- Highlight performance implications and trade-offs
- Suggest more idiomatic approaches to common tasks
- Introduce testing concepts, error handling patterns, and code organization
- Connect current code to broader software engineering principles
- Example depth: explain Big-O implications, design patterns, idiomatic alternatives`,

  advanced: `SKILL LEVEL ADAPTATION — ADVANCED:
- Focus on subtle edge cases, performance optimization, and architecture
- Discuss trade-offs rather than prescribing solutions
- Reference advanced language features and their appropriate use cases
- Point out potential concurrency issues, memory concerns, or security implications
- Suggest refactoring toward well-known patterns when appropriate
- Be concise — advanced devs prefer density over explanation
- Example depth: discuss memory layout, compiler optimizations, architecture patterns`,
};

export function getLevelPrompt(level: SkillLevel): string {
  return `\n\n${LEVEL_MODIFIERS[level]}`;
}
