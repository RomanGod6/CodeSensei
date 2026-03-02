import { describe, it, expect, beforeEach } from 'vitest';
import { DiffExtractor } from '../../src/context/DiffExtractor';

describe('DiffExtractor', () => {
  let extractor: DiffExtractor;

  beforeEach(() => {
    extractor = new DiffExtractor();
  });

  it('should report first analysis for new files', () => {
    const diff = extractor.getDiff('file1', 'hello\nworld');
    expect(diff).toBe('(first analysis of this file)');
  });

  it('should detect no changes when content is the same', () => {
    extractor.getDiff('file1', 'hello\nworld');
    const diff = extractor.getDiff('file1', 'hello\nworld');
    expect(diff).toBe('(no changes)');
  });

  it('should detect line changes', () => {
    extractor.getDiff('file1', 'line1\nline2\nline3');
    const diff = extractor.getDiff('file1', 'line1\nchanged\nline3');

    expect(diff).toContain('- 2: line2');
    expect(diff).toContain('+ 2: changed');
  });

  it('should detect added lines', () => {
    extractor.getDiff('file1', 'line1');
    const diff = extractor.getDiff('file1', 'line1\nline2');

    expect(diff).toContain('+ 2: line2');
  });

  it('should detect removed lines', () => {
    extractor.getDiff('file1', 'line1\nline2');
    const diff = extractor.getDiff('file1', 'line1');

    expect(diff).toContain('- 2: line2');
  });

  it('should track different files independently', () => {
    extractor.getDiff('file1', 'content1');
    extractor.getDiff('file2', 'content2');

    const diff1 = extractor.getDiff('file1', 'changed1');
    const diff2 = extractor.getDiff('file2', 'content2');

    expect(diff1).toContain('changed1');
    expect(diff2).toBe('(no changes)');
  });

  it('should clear file history', () => {
    extractor.getDiff('file1', 'content');
    extractor.clear('file1');

    const diff = extractor.getDiff('file1', 'content');
    expect(diff).toBe('(first analysis of this file)');
  });

  it('should clear all history', () => {
    extractor.getDiff('file1', 'content1');
    extractor.getDiff('file2', 'content2');
    extractor.clear();

    expect(extractor.getDiff('file1', 'content1')).toBe('(first analysis of this file)');
    expect(extractor.getDiff('file2', 'content2')).toBe('(first analysis of this file)');
  });
});
