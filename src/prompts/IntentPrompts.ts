export function getIntentPrompt(intent?: string): string {
  if (!intent) {
    return '';
  }

  return `\n\nDETECTED INTENT:
The user appears to be ${intent}. Tailor your teaching to be relevant to this goal.
- Connect concepts to their specific use case
- Prioritize hints that help them accomplish their current task
- If they're doing something that works but isn't ideal for their use case, mention it`;
}

export function getContextTemplate(params: {
  language: string;
  skillLevel: string;
  confidence: number;
  intent?: string;
  learnedConcepts: string[];
  triggerType: string;
  fileName: string;
  filePurpose?: string;
  surroundingCode: string;
  diff: string;
  imports: string[];
  comments: string[];
}): string {
  const lines = [
    `LANGUAGE: ${params.language}`,
    `USER_SKILL_LEVEL: ${params.skillLevel} (confidence: ${params.confidence})`,
  ];

  if (params.intent) {
    lines.push(`DETECTED_INTENT: ${params.intent}`);
  }

  if (params.learnedConcepts.length > 0) {
    lines.push(`PREVIOUSLY_TAUGHT_CONCEPTS: [${params.learnedConcepts.join(', ')}]`);
  }

  lines.push(`TRIGGER: ${params.triggerType}`);
  lines.push(`FILE: ${params.fileName}`);

  if (params.filePurpose) {
    lines.push(`FILE_PURPOSE: ${params.filePurpose}`);
  }

  lines.push('');
  lines.push('--- CODE CONTEXT (surrounding code) ---');
  lines.push(params.surroundingCode);

  if (params.diff && params.diff !== '(no changes)') {
    lines.push('');
    lines.push('--- RECENT CHANGES (diff) ---');
    lines.push(params.diff);
  }

  if (params.imports.length > 0) {
    lines.push('');
    lines.push('--- IMPORTS ---');
    lines.push(params.imports.join('\n'));
  }

  if (params.comments.length > 0) {
    const senseiComments = params.comments.filter(c =>
      c.toLowerCase().includes('sensei:') ||
      c.toLowerCase().includes('todo') ||
      c.includes('???')
    );
    if (senseiComments.length > 0) {
      lines.push('');
      lines.push('--- USER COMMENT HINTS ---');
      lines.push(senseiComments.join('\n'));
    }
  }

  return lines.join('\n');
}
