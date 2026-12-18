import type { MatchSpan, MatchScore } from './types.ts';

// Regex patterns reverse-engineered from Obsidian (Yy, Xy, Qy)
export const PUNCTUATION_REGEX = /[\u2000-\u206F\u2E00-\u2E7F\\'!"#$%&()*+,\-.\/:;<=>?@\[\]^_`{|}~]/;
export const WHITESPACE_REGEX = /\s/;
export const CJK_REGEX = /[\u0F00-\u0FFF\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff66-\uff9f]/;

/**
 * Merge overlapping and contiguous match intervals (Gy in Obsidian)
 */
export function mergeIntervals(intervals: MatchSpan[]): MatchSpan[] {
  if (intervals.length === 0) return [];
  const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);
  const result: MatchSpan[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    const last = result[result.length - 1];

    if (last[1] < current[0]) {
      result.push(current);
    } else if (last[1] < current[1]) {
      last[1] = current[1];
    }
  }

  return result;
}

/**
 * Prepared query containing both whitespace tokens and fuzzy characters ($y in Obsidian)
 */
export interface PreparedQuery {
  query: string;
  tokens: string[];
  fuzzy: string[];
}

export function prepareQuery(rawQuery: string): PreparedQuery {
  const lower = rawQuery.toLowerCase();
  const tokens: string[] = [];
  let tokenStart = 0;

  for (let r = 0; r < lower.length; r++) {
    const ch = lower.charAt(r);
    if (WHITESPACE_REGEX.test(ch)) {
      if (tokenStart !== r) {
        tokens.push(lower.substring(tokenStart, r));
      }
      tokenStart = r + 1;
    } else if (PUNCTUATION_REGEX.test(ch) || CJK_REGEX.test(ch)) {
      if (tokenStart !== r) {
        tokens.push(lower.substring(tokenStart, r));
      }
      tokens.push(ch);
      tokenStart = r + 1;
    }
  }

  if (tokenStart !== lower.length) {
    tokens.push(lower.substring(tokenStart, lower.length));
  }

  const fuzzy = lower.split('').filter((c) => c !== ' ');

  return {
    query: rawQuery,
    tokens,
    fuzzy,
  };
}

/**
 * Scoring heuristic reverse-engineered from Obsidian (Jy in Obsidian)
 * Higher (closer to 0) is better.
 *
 * Penalties:
 * - Fragmentation penalty: more match segments = lower score
 * - Non-boundary penalty: matches not at word boundaries
 * - Spread penalty: wider spread between first and last match = lower score
 * - Position penalty: matches appearing earlier score higher (prefix bonus)
 * - Brevity penalty: shorter strings score slightly higher
 */
export function calculateScore(
  matches: MatchSpan[],
  queryLength: number,
  targetLength: number,
  boundaryPenalty: number = 0
): number {
  if (matches.length === 0) return -1000;

  let score = 0;
  // Penalty for fragmented match intervals
  score -= Math.max(0, matches.length - 1);

  // Penalty for non-boundary start
  score -= boundaryPenalty / 10;

  // Spread penalty: (end - start + 1 - queryLength) / 100
  const firstStart = matches[0][0];
  const lastEnd = matches[matches.length - 1][1];
  score -= (lastEnd - firstStart + 1 - queryLength) / 100;

  // Prefix bonus: earlier start in target is penalized less
  score -= firstStart / 1000;

  // Brevity bonus: shorter target length penalized less
  score -= targetLength / 10000;

  return score;
}

/**
 * Match sequence of tokens or characters against target string (eb in Obsidian)
 */
export function matchSubsequence(
  tokens: string[],
  queryStr: string,
  target: string,
  isFuzzy: boolean
): MatchScore | null {
  if (tokens.length === 0) return null;

  const targetLower = target.toLowerCase();
  let searchStart = 0;
  let nonBoundaryCount = 0;
  const rawSpans: MatchSpan[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const matchIdx = targetLower.indexOf(token, searchStart);
    if (matchIdx === -1) return null;

    const charAtMatch = target.charAt(matchIdx);
    // Boundary check: word boundary, camelCase, uppercase transitions
    if (matchIdx > 0 && !PUNCTUATION_REGEX.test(charAtMatch) && !CJK_REGEX.test(charAtMatch)) {
      const prevChar = target.charAt(matchIdx - 1);
      const isCamelTransition =
        (charAtMatch.toLowerCase() !== charAtMatch && prevChar.toLowerCase() === prevChar) ||
        (charAtMatch.toUpperCase() !== charAtMatch &&
          !PUNCTUATION_REGEX.test(prevChar) &&
          !WHITESPACE_REGEX.test(prevChar) &&
          !CJK_REGEX.test(prevChar));

      if (isCamelTransition) {
        if (isFuzzy) {
          if (matchIdx !== searchStart) {
            searchStart += token.length;
            i--;
            continue;
          }
        } else {
          nonBoundaryCount += 1;
        }
      }
    }

    if (rawSpans.length === 0) {
      rawSpans.push([matchIdx, matchIdx + token.length]);
    } else {
      const lastSpan = rawSpans[rawSpans.length - 1];
      if (lastSpan[1] < matchIdx) {
        rawSpans.push([matchIdx, matchIdx + token.length]);
      } else {
        lastSpan[1] = matchIdx + token.length;
      }
    }

    searchStart = matchIdx + token.length;
  }

  const score = calculateScore(rawSpans, queryStr.length, targetLower.length, nonBoundaryCount);
  return {
    matches: rawSpans,
    score,
  };
}

/**
 * Fuzzy search with token priority fallback to character stream (tb in Obsidian)
 */
export function fuzzySearch(prepared: PreparedQuery, target: string): MatchScore | null {
  if (prepared.query === '') {
    return { score: 0, matches: [] };
  }

  // 1. Try token-based matching first
  const tokenMatch = matchSubsequence(prepared.tokens, prepared.query, target, false);
  if (tokenMatch) return tokenMatch;

  // 2. Fall back to character fuzzy subsequence matching
  return matchSubsequence(prepared.fuzzy, prepared.query, target, true);
}

/**
 * Simple multi-token AND search (prepareSimpleSearch / ab in Obsidian)
 * Every token in the space-separated query must be found in target.
 */
export function prepareSimpleSearch(rawQuery: string): (target: string) => MatchScore | null {
  const queryLower = rawQuery.toLowerCase();
  const tokens = queryLower.split(/\s+/).filter((t) => t.length > 0);

  return function (target: string): MatchScore | null {
    if (tokens.length === 0) return { score: 0, matches: [] };
    const targetLower = target.toLowerCase();
    const rawMatches: MatchSpan[] = [];

    for (const token of tokens) {
      let found = false;
      let pos = -1;
      const len = token.length;

      while ((pos = targetLower.indexOf(token, pos + 1)) !== -1) {
        found = true;
        rawMatches.push([pos, pos + len]);
      }

      if (!found) return null;
    }

    const merged = mergeIntervals(rawMatches);
    const score = calculateScore(merged, rawQuery.length, target.length, 0);

    return {
      score,
      matches: merged,
    };
  };
}
