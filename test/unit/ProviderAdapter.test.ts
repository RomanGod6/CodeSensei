import { describe, it, expect, vi } from 'vitest';

// Mock Logger
vi.mock('../../src/utils/Logger', () => ({
  Logger: {
    error: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
  },
}));

import { BaseProvider } from '../../src/providers/ProviderAdapter';
import { AnalysisRequest, AnalysisResponse } from '../../src/types';

class TestProvider extends BaseProvider {
  name = 'test';

  async analyze(): Promise<AnalysisResponse> {
    throw new Error('Not implemented');
  }

  async testConnection(): Promise<boolean> {
    return true;
  }

  // Expose protected method for testing
  public testParseResponse(raw: string): AnalysisResponse {
    return this.parseAIResponse(raw);
  }
}

describe('BaseProvider', () => {
  const provider = new TestProvider();

  it('should parse valid JSON response', () => {
    const raw = JSON.stringify({
      hints: [
        {
          line: 5,
          category: 'performance',
          severity: 'suggestion',
          inline_text: 'This is O(n²)',
          hover_explanation: 'Use a set for O(n) lookup',
          concept_id: 'python.set_lookup',
        },
      ],
      praise: [
        { line: 1, message: 'Good variable naming!' },
      ],
      stuck_nudge: { detected: false, message: '' },
      skill_assessment: {
        language: 'python',
        estimated_level: 'intermediate',
        confidence: 0.8,
      },
    });

    const result = provider.testParseResponse(raw);

    expect(result.hints).toHaveLength(1);
    expect(result.hints[0].line).toBe(5);
    expect(result.hints[0].category).toBe('performance');
    expect(result.hints[0].inlineText).toBe('This is O(n²)');
    expect(result.hints[0].conceptId).toBe('python.set_lookup');
    expect(result.praise).toHaveLength(1);
    expect(result.skillAssessment.estimatedLevel).toBe('intermediate');
  });

  it('should parse JSON from markdown code block', () => {
    const raw = '```json\n{"hints":[],"praise":[],"stuck_nudge":{"detected":false},"skill_assessment":{"language":"go","estimated_level":"beginner","confidence":0.5}}\n```';
    const result = provider.testParseResponse(raw);

    expect(result.hints).toHaveLength(0);
    expect(result.skillAssessment.language).toBe('go');
  });

  it('should handle malformed response gracefully', () => {
    const result = provider.testParseResponse('this is not json');

    expect(result.hints).toHaveLength(0);
    expect(result.praise).toHaveLength(0);
    expect(result.stuckNudge).toBeNull();
  });

  it('should validate categories', () => {
    const raw = JSON.stringify({
      hints: [
        {
          line: 1,
          category: 'invalid_category',
          severity: 'info',
          inline_text: 'test',
          hover_explanation: 'test',
          concept_id: 'test',
        },
      ],
      praise: [],
      stuck_nudge: { detected: false },
      skill_assessment: { language: 'python', estimated_level: 'beginner', confidence: 0.5 },
    });

    const result = provider.testParseResponse(raw);
    expect(result.hints[0].category).toBe('concept'); // Falls back to default
  });

  it('should estimate tokens', () => {
    const request: AnalysisRequest = {
      systemPrompt: 'a'.repeat(400),
      contextPrompt: 'b'.repeat(200),
      maxTokens: 500,
      temperature: 0.3,
    };

    const estimate = provider.estimateTokens(request);
    expect(estimate).toBeGreaterThan(0);
    expect(estimate).toBe(Math.ceil(400 / 4) + Math.ceil(200 / 4) + 500);
  });
});
