import type { MatchSpan, SearchSnippet } from './types.ts';

/**
 * Extract excerpt snippet around a match interval (cb in Obsidian)
 * Scans backward and forward up to newline or radius (n characters).
 */
export function extractExcerpt(
  content: string,
  match: MatchSpan,
  radius: number = 80
): { start: number; end: number; hasPrefixEllipsis: boolean; hasSuffixEllipsis: boolean } {
  const matchStart = match[0];
  const matchEnd = match[1];

  // Scan backward
  let start = matchStart - 1;
  let countBack = 0;
  while (start >= 0 && countBack < radius) {
    if (content.charAt(start) === '\n') break;
    start--;
    countBack++;
  }
  start++; // Step forward past the newline or to 0

  const hasPrefixEllipsis = countBack === radius && start > 0;

  // Scan forward
  let end = matchEnd;
  let countFwd = 0;
  while (end < content.length && countFwd < radius) {
    if (content.charAt(end) === '\n') break;
    end++;
    countFwd++;
  }

  const hasSuffixEllipsis = countFwd === radius && end < content.length;

  return {
    start,
    end,
    hasPrefixEllipsis,
    hasSuffixEllipsis,
  };
}

/**
 * Generate deduplicated snippets for all content matches
 */
export function generateSnippets(
  content: string,
  matches: MatchSpan[],
  maxSnippets: number = 4,
  radius: number = 70
): SearchSnippet[] {
  if (matches.length === 0) return [];

  const snippets: SearchSnippet[] = [];
  const processedRanges: [number, number][] = [];

  for (const match of matches) {
    if (snippets.length >= maxSnippets) break;

    // Check if this match is already covered by an existing snippet
    const alreadyCovered = processedRanges.some(
      (r) => match[0] >= r[0] && match[1] <= r[1]
    );
    if (alreadyCovered) continue;

    const excerpt = extractExcerpt(content, match, radius);
    processedRanges.push([excerpt.start, excerpt.end]);

    // Calculate line number
    const lineNum = content.substring(0, match[0]).split('\n').length;
    const snippetText = content.substring(excerpt.start, excerpt.end);

    // Find all matches that fall within this snippet window and adjust relative coordinates
    const relativeMatches: MatchSpan[] = matches
      .filter((m) => m[0] >= excerpt.start && m[1] <= excerpt.end)
      .map((m) => [m[0] - excerpt.start, m[1] - excerpt.start]);

    snippets.push({
      line: lineNum,
      text: snippetText,
      matches: relativeMatches,
      hasPrefixEllipsis: excerpt.hasPrefixEllipsis,
      hasSuffixEllipsis: excerpt.hasSuffixEllipsis,
    });
  }

  return snippets;
}

/**
 * Render matched spans as HTML with <mark> or <span class="suggestion-highlight"> (lb in Obsidian)
 */
export function renderHighlightedHTML(
  text: string,
  matches: MatchSpan[],
  className: string = 'suggestion-highlight'
): string {
  if (!matches || matches.length === 0) return text;

  let result = '';
  let cursor = 0;

  for (const [start, end] of matches) {
    if (start > cursor) {
      result += escapeHTML(text.substring(cursor, start));
    }
    result += `<mark class="${className}">${escapeHTML(text.substring(start, end))}</mark>`;
    cursor = Math.max(cursor, end);
  }

  if (cursor < text.length) {
    result += escapeHTML(text.substring(cursor));
  }

  return result;
}

/**
 * Render matched spans with ANSI escape codes for interactive CLI
 */
export function renderHighlightedConsole(text: string, matches: MatchSpan[]): string {
  if (!matches || matches.length === 0) return text;

  let result = '';
  let cursor = 0;

  for (const [start, end] of matches) {
    if (start > cursor) {
      result += text.substring(cursor, start);
    }
    result += `\x1b[1;33;44m${text.substring(start, end)}\x1b[0m`; // Bold Yellow on Blue background
    cursor = Math.max(cursor, end);
  }

  if (cursor < text.length) {
    result += text.substring(cursor);
  }

  return result;
}

function escapeHTML(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
