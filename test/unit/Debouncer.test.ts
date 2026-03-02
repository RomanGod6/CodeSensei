import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Debouncer } from '../../src/utils/Debouncer';

describe('Debouncer', () => {
  let debouncer: Debouncer;

  beforeEach(() => {
    vi.useFakeTimers();
    debouncer = new Debouncer();
  });

  afterEach(() => {
    debouncer.dispose();
    vi.useRealTimers();
  });

  it('should call the function after the delay', () => {
    const fn = vi.fn();
    debouncer.debounce('test', fn, 100);

    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledOnce();
  });

  it('should debounce multiple calls', () => {
    const fn = vi.fn();
    debouncer.debounce('test', fn, 100);
    debouncer.debounce('test', fn, 100);
    debouncer.debounce('test', fn, 100);

    vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledOnce();
  });

  it('should handle different keys independently', () => {
    const fn1 = vi.fn();
    const fn2 = vi.fn();

    debouncer.debounce('key1', fn1, 100);
    debouncer.debounce('key2', fn2, 200);

    vi.advanceTimersByTime(100);
    expect(fn1).toHaveBeenCalledOnce();
    expect(fn2).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(fn2).toHaveBeenCalledOnce();
  });

  it('should cancel a specific debounce', () => {
    const fn = vi.fn();
    debouncer.debounce('test', fn, 100);
    debouncer.cancel('test');

    vi.advanceTimersByTime(100);
    expect(fn).not.toHaveBeenCalled();
  });

  it('should cancel all debounces', () => {
    const fn1 = vi.fn();
    const fn2 = vi.fn();

    debouncer.debounce('key1', fn1, 100);
    debouncer.debounce('key2', fn2, 100);
    debouncer.cancelAll();

    vi.advanceTimersByTime(100);
    expect(fn1).not.toHaveBeenCalled();
    expect(fn2).not.toHaveBeenCalled();
  });
});
