import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock vscode
vi.mock('vscode', () => ({
  workspace: {
    getConfiguration: () => ({
      get: (key: string, defaultValue: unknown) => defaultValue,
    }),
  },
}));

import { HintQueue } from '../../src/engine/HintQueue';
import { Hint } from '../../src/types';

function makeHint(line: number): Hint {
  return {
    line,
    category: 'concept',
    severity: 'info',
    inlineText: `Hint at line ${line}`,
    hoverExplanation: 'Test explanation',
    conceptId: `test.concept_${line}`,
  };
}

describe('HintQueue', () => {
  let queue: HintQueue;

  beforeEach(() => {
    queue = new HintQueue();
  });

  it('should allow adding hints within limits', () => {
    expect(queue.canAddMore()).toBe(true);
    const hints = [makeHint(1), makeHint(2)];
    const accepted = queue.add(hints);
    expect(accepted).toHaveLength(2);
  });

  it('should track session count', () => {
    queue.add([makeHint(1), makeHint(2)]);
    expect(queue.getSessionCount()).toBe(2);
  });

  it('should respect file limit', () => {
    const hints = Array.from({ length: 10 }, (_, i) => makeHint(i + 1));
    const accepted = queue.add(hints, 'file:///test.py');
    // Default maxPerFile is 5
    expect(accepted.length).toBeLessThanOrEqual(5);
  });

  it('should reset file counts', () => {
    const hints = Array.from({ length: 5 }, (_, i) => makeHint(i + 1));
    queue.add(hints, 'file:///test.py');
    queue.resetFile('file:///test.py');
    expect(queue.canAddForFile('file:///test.py')).toBe(true);
  });

  it('should reset session', () => {
    queue.add([makeHint(1), makeHint(2)]);
    queue.resetSession();
    expect(queue.getSessionCount()).toBe(0);
    expect(queue.canAddMore()).toBe(true);
  });
});
