import { describe, it, expect } from 'vitest';
import { buildMirrorHtml } from './diff-render';

// Helper: extract text content of all spans with a given class from an HTML string
function spansWithClass(html: string, cls: string): string[] {
  const re = new RegExp(`<span class="${cls}">(.*?)<\/span>`, 'g');
  const matches: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) matches.push(m[1]);
  return matches;
}

describe('word diff highlighting', () => {
  it('highlights the changed word on the left side', () => {
    const left = 'hello world\n';
    const right = 'hello earth\n';

    const html = buildMirrorHtml(left, right, 'left');

    // "world" is removed — should be highlighted on the left
    expect(spansWithClass(html, 'word-removed')).toEqual(['world']);
    // No word-added spans on the left side
    expect(spansWithClass(html, 'word-added')).toEqual([]);
  });

  it('highlights the changed word on the right side', () => {
    const left = 'hello world\n';
    const right = 'hello earth\n';

    const html = buildMirrorHtml(left, right, 'right');

    // "earth" is added — should be highlighted on the right
    expect(spansWithClass(html, 'word-added')).toEqual(['earth']);
    // No word-removed spans on the right side
    expect(spansWithClass(html, 'word-removed')).toEqual([]);
  });

  it('unchanged words are not wrapped in highlight spans', () => {
    const left = 'the quick brown fox\n';
    const right = 'the quick red fox\n';

    const leftHtml = buildMirrorHtml(left, right, 'left');
    const rightHtml = buildMirrorHtml(left, right, 'right');

    expect(spansWithClass(leftHtml, 'word-removed')).toEqual(['brown']);
    expect(spansWithClass(rightHtml, 'word-added')).toEqual(['red']);

    // "the quick" and "fox" should appear as plain text (not in spans)
    expect(leftHtml).toContain('the quick ');
    expect(rightHtml).toContain(' fox');
  });

  it('handles multi-line modified blocks', () => {
    const left = 'foo bar\nbaz qux\n';
    const right = 'foo baz\nbaz quux\n';

    const leftHtml = buildMirrorHtml(left, right, 'left');
    const rightHtml = buildMirrorHtml(left, right, 'right');

    // Both sides should produce two lines
    const leftLines = (leftHtml.match(/<div class="line-removed">/g) ?? []).length;
    const rightLines = (rightHtml.match(/<div class="line-added">/g) ?? []).length;
    expect(leftLines).toBe(2);
    expect(rightLines).toBe(2);
  });
});