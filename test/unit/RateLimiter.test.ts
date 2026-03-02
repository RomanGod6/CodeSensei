import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock vscode
vi.mock('vscode', () => ({
  workspace: {
    getConfiguration: () => ({
      get: (key: string, defaultValue: unknown) => defaultValue,
    }),
  },
}));

import { RateLimiter } from '../../src/engine/RateLimiter';

describe('RateLimiter', () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter();
  });

  it('should allow calls within limits', () => {
    expect(limiter.canProceed()).toBe(true);
  });

  it('should track call count', () => {
    limiter.recordCall();
    limiter.recordCall();
    expect(limiter.getSessionCallCount()).toBe(2);
  });

  it('should block when session limit reached', () => {
    // Default max is 20
    for (let i = 0; i < 20; i++) {
      limiter.recordCall();
    }
    expect(limiter.canProceed()).toBe(false);
  });

  it('should reset session', () => {
    for (let i = 0; i < 20; i++) {
      limiter.recordCall();
    }
    limiter.resetSession();
    expect(limiter.canProceed()).toBe(true);
    expect(limiter.getSessionCallCount()).toBe(0);
  });
});
