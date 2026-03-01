import hljs from 'highlight.js';

/**
 * Split highlight.js HTML output into per-line strings.
 * Spans are closed at each newline and reopened on the next line
 * so that multiline tokens (block comments, template literals, etc.)
 * don't produce broken HTML when we render line-by-line.
 */
function splitHljsHtml(html: string): string[] {
  const lines: string[] = [];
  let currentLine = '';
  const openSpans: string[] = [];

  let i = 0;
  while (i < html.length) {
    if (html[i] === '<') {
      const end = html.indexOf('>', i);
      const tag = html.slice(i, end + 1);

      if (tag.startsWith('<span')) {
        openSpans.push(tag);
        currentLine += tag;
      } else if (tag === '</span>') {
        openSpans.pop();
        currentLine += tag;
      } else {
        currentLine += tag;
      }
      i = end + 1;
    } else if (html[i] === '\n') {
      for (let j = openSpans.length - 1; j >= 0; j--) {
        currentLine += '</span>';
      }
      lines.push(currentLine);
      currentLine = openSpans.join('');
      i++;
    } else {
      currentLine += html[i];
      i++;
    }
  }

  // Flush any remaining content on the last line
  if (currentLine || lines.length === 0) {
    for (let j = openSpans.length - 1; j >= 0; j--) {
      currentLine += '</span>';
    }
    lines.push(currentLine);
  }

  return lines;
}

/**
 * Syntax-highlight `text` using highlight.js and return one HTML string per line.
 * Returns null if language is 'none' or highlighting fails.
 */
export function highlightLines(text: string, language: string): string[] | null {
  if (!language || language === 'none') return null;

  try {
    const result = language === 'auto'
      ? hljs.highlightAuto(text)
      : hljs.highlight(text, { language });
    return splitHljsHtml(result.value);
  } catch {
    return null;
  }
}
