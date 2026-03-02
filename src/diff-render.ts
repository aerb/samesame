import { diffWordsWithSpace, diffLines, type Change } from 'diff';

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function lineCount(text: string): number {
  const parts = text.split('\n');
  return parts[parts.length - 1] === '' ? parts.length - 1 : parts.length;
}

// Render unchanged lines. Uses pre-highlighted HTML when available.
function renderUnchangedBlock(text: string, syntaxLines?: string[], startIdx?: number): string {
  const lines = text.split('\n');
  let html = '';
  let lineNum = 0;
  for (let i = 0; i < lines.length; i++) {
    if (i === lines.length - 1 && lines[i] === '') break;
    const content = syntaxLines != null ? (syntaxLines[startIdx! + lineNum] ?? escapeHtml(lines[i])) : escapeHtml(lines[i]);
    html += `<div>${content}</div>`;
    lineNum++;
  }
  return html;
}

// Render purely removed/added lines. Uses pre-highlighted HTML when available.
function renderPureBlock(text: string, side: 'left' | 'right', syntaxLines?: string[], startIdx?: number): string {
  const lineClass = side === 'left' ? 'line-removed' : 'line-added';
  const lines = text.split('\n');
  let html = '';
  let lineNum = 0;
  for (let i = 0; i < lines.length; i++) {
    if (i === lines.length - 1 && lines[i] === '') break;
    const content = syntaxLines != null ? (syntaxLines[startIdx! + lineNum] ?? escapeHtml(lines[i])) : escapeHtml(lines[i]);
    html += `<div class="${lineClass}">${content}</div>`;
    lineNum++;
  }
  return html;
}

// Render a paired removed+added block with line-level background and word-level highlights.
// Word-diff lines don't use syntax highlighting — the diff signals are the priority here.
function renderModifiedBlock(wordParts: Change[], side: 'left' | 'right'): string {
  const lineClass = side === 'left' ? 'line-removed' : 'line-added';
  const wordClass = side === 'left' ? 'word-removed' : 'word-added';

  let html = '';
  let currentLineHtml = '';

  for (const part of wordParts) {
    const isSkipped = (part.added && side === 'left') || (part.removed && side === 'right');
    const isWordHighlight = (part.removed && side === 'left') || (part.added && side === 'right');

    if (isSkipped) continue;

    const segments = part.value.split('\n');

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];

      if (seg.length > 0) {
        const escaped = escapeHtml(seg);
        currentLineHtml += isWordHighlight
          ? `<span class="${wordClass}">${escaped}</span>`
          : escaped;
      }

      if (i < segments.length - 1) {
        html += `<div class="${lineClass}">${currentLineHtml}</div>`;
        currentLineHtml = '';
      }
    }
  }

  if (currentLineHtml) {
    html += `<div class="${lineClass}">${currentLineHtml}</div>`;
  }

  return html;
}

export function buildMirrorHtml(
  leftText: string,
  rightText: string,
  side: 'left' | 'right',
  syntaxLines?: string[],
): string {
  const lineParts = diffLines(leftText, rightText);
  let html = '';
  let lineIdx = 0;

  for (let i = 0; i < lineParts.length; i++) {
    const part = lineParts[i];

    if (!part.added && !part.removed) {
      html += renderUnchangedBlock(part.value, syntaxLines, lineIdx);
      lineIdx += lineCount(part.value);
    } else if (part.removed) {
      const nextPart = lineParts[i + 1];

      if (nextPart?.added) {
        const wordParts = diffWordsWithSpace(part.value, nextPart.value);
        html += renderModifiedBlock(wordParts, side);
        lineIdx += side === 'left' ? lineCount(part.value) : lineCount(nextPart.value);
        i++;
      } else {
        if (side === 'left') {
          html += renderPureBlock(part.value, 'left', syntaxLines, lineIdx);
          lineIdx += lineCount(part.value);
        }
      }
    } else if (part.added) {
      if (side === 'right') {
        html += renderPureBlock(part.value, 'right', syntaxLines, lineIdx);
        lineIdx += lineCount(part.value);
      }
    }
  }

  if (!html) {
    html = '<div></div>';
  }

  return html;
}