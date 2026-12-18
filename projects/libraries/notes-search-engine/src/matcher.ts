import type { ASTNode, NoteDocument, MatchSpan } from './types.ts';
import { prepareQuery, fuzzySearch, mergeIntervals, calculateScore } from './fuzzy.ts';

export interface EvaluationResult {
  matched: boolean;
  score: number;
  fileMatches: MatchSpan[];
  contentMatches: MatchSpan[];
  tagMatches: MatchSpan[];
}

export type Scope = 'all' | 'file' | 'path' | 'tag' | 'content' | 'line' | 'section';

/**
 * Execute an AST query node against a NoteDocument
 */
export function evaluateAST(
  node: ASTNode | null,
  doc: NoteDocument,
  scope: Scope = 'all'
): EvaluationResult {
  if (!node) {
    return {
      matched: true,
      score: 0,
      fileMatches: [],
      contentMatches: [],
      tagMatches: [],
    };
  }

  switch (node.type) {
    case 'and': {
      let totalScore = 0;
      const allFileMatches: MatchSpan[] = [];
      const allContentMatches: MatchSpan[] = [];
      const allTagMatches: MatchSpan[] = [];

      for (const child of node.children) {
        const res = evaluateAST(child, doc, scope);
        if (!res.matched) {
          return { matched: false, score: -1000, fileMatches: [], contentMatches: [], tagMatches: [] };
        }
        totalScore += res.score;
        allFileMatches.push(...res.fileMatches);
        allContentMatches.push(...res.contentMatches);
        allTagMatches.push(...res.tagMatches);
      }

      return {
        matched: true,
        score: totalScore,
        fileMatches: mergeIntervals(allFileMatches),
        contentMatches: mergeIntervals(allContentMatches),
        tagMatches: mergeIntervals(allTagMatches),
      };
    }

    case 'or': {
      let bestScore = -Infinity;
      let bestResult: EvaluationResult | null = null;

      for (const child of node.children) {
        const res = evaluateAST(child, doc, scope);
        if (res.matched && res.score > bestScore) {
          bestScore = res.score;
          bestResult = res;
        }
      }

      if (bestResult) {
        return bestResult;
      }
      return { matched: false, score: -1000, fileMatches: [], contentMatches: [], tagMatches: [] };
    }

    case 'not': {
      const res = evaluateAST(node.child, doc, scope);
      return {
        matched: !res.matched,
        score: !res.matched ? 0 : -1000,
        fileMatches: [],
        contentMatches: [],
        tagMatches: [],
      };
    }

    case 'operator': {
      const op = node.operator;
      if (op === 'line') {
        return evaluateLineScope(node.child, doc);
      }
      if (op === 'section') {
        return evaluateSectionScope(node.child, doc);
      }
      return evaluateAST(node.child, doc, op);
    }

    case 'property': {
      return evaluateProperty(node.key, node.value, doc);
    }

    case 'text':
    case 'quote':
    case 'regex': {
      return matchLeaf(node, doc, scope);
    }

    default:
      return { matched: true, score: 0, fileMatches: [], contentMatches: [], tagMatches: [] };
  }
}

/**
 * Match leaf node (text, quote, regex) across the active scope
 */
function matchLeaf(
  node: { type: 'text'; text: string } | { type: 'quote'; text: string } | { type: 'regex'; pattern: RegExp },
  doc: NoteDocument,
  scope: Scope
): EvaluationResult {
  let matched = false;
  let score = 0;
  const fileMatches: MatchSpan[] = [];
  const contentMatches: MatchSpan[] = [];
  const tagMatches: MatchSpan[] = [];

  // Match file name
  if (scope === 'all' || scope === 'file') {
    const res = matchTargetString(node, doc.file);
    if (res.matched) {
      matched = true;
      score += res.score * 1.5; // File name match has 1.5x weight bonus!
      fileMatches.push(...res.matches);
    }
  }

  // Match file path
  if (scope === 'path') {
    const res = matchTargetString(node, doc.path);
    if (res.matched) {
      matched = true;
      score += res.score;
      fileMatches.push(...res.matches);
    }
  }

  // Match tags
  if ((scope === 'all' || scope === 'tag') && doc.tags) {
    for (const tag of doc.tags) {
      // Allow searching with or without leading '#'
      const cleanTag = tag.startsWith('#') ? tag.slice(1) : tag;
      const res1 = matchTargetString(node, tag);
      const res2 = matchTargetString(node, cleanTag);
      if (res1.matched || res2.matched) {
        matched = true;
        score += 10; // Tag match bonus
        if (res1.matched) tagMatches.push(...res1.matches);
      }
    }
  }

  // Match content
  if (scope === 'all' || scope === 'content') {
    const res = matchTargetString(node, doc.content);
    if (res.matched) {
      matched = true;
      score += res.score;
      contentMatches.push(...res.matches);
    }
  }

  return {
    matched,
    score: matched ? score : -1000,
    fileMatches: mergeIntervals(fileMatches),
    contentMatches: mergeIntervals(contentMatches),
    tagMatches: mergeIntervals(tagMatches),
  };
}

/**
 * Low-level target string matcher (fuzzy text, exact quote, or regex)
 */
function matchTargetString(
  node: { type: 'text'; text: string } | { type: 'quote'; text: string } | { type: 'regex'; pattern: RegExp },
  target: string
): { matched: boolean; score: number; matches: MatchSpan[] } {
  if (!target) return { matched: false, score: 0, matches: [] };

  if (node.type === 'text') {
    const needle = node.text.toLowerCase();
    const haystack = target.toLowerCase();
    const matches: MatchSpan[] = [];
    let pos = 0;
    const len = needle.length;

    while ((pos = haystack.indexOf(needle, pos)) !== -1) {
      matches.push([pos, pos + len]);
      pos += len;
    }

    if (matches.length > 0) {
      const score = calculateScore(matches, needle.length, target.length, 0);
      return { matched: true, score: 10 + matches.length * 5 + score, matches };
    }
    return { matched: false, score: 0, matches: [] };
  }

  if (node.type === 'quote') {
    const needle = node.text.toLowerCase();
    const haystack = target.toLowerCase();
    const matches: MatchSpan[] = [];
    let pos = 0;
    while ((pos = haystack.indexOf(needle, pos)) !== -1) {
      matches.push([pos, pos + needle.length]);
      pos += needle.length;
    }
    if (matches.length > 0) {
      return { matched: true, score: 50 + matches.length * 5, matches };
    }
    return { matched: false, score: 0, matches: [] };
  }

  if (node.type === 'regex') {
    const regex = new RegExp(node.pattern.source, node.pattern.flags.includes('g') ? node.pattern.flags : node.pattern.flags + 'g');
    const matches: MatchSpan[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(target)) !== null) {
      matches.push([match.index, match.index + match[0].length]);
      if (match[0].length === 0) regex.lastIndex++;
    }
    if (matches.length > 0) {
      return { matched: true, score: 30 + matches.length * 5, matches };
    }
    return { matched: false, score: 0, matches: [] };
  }

  return { matched: false, score: 0, matches: [] };
}

/**
 * Evaluate line:() operator: All conditions within child must match on a single line
 */
function evaluateLineScope(child: ASTNode, doc: NoteDocument): EvaluationResult {
  const lines = doc.content.split('\n');
  let currentOffset = 0;
  let matched = false;
  let totalScore = 0;
  const contentMatches: MatchSpan[] = [];

  for (const line of lines) {
    const lineDoc: NoteDocument = {
      ...doc,
      content: line,
    };
    const res = evaluateAST(child, lineDoc, 'content');
    if (res.matched) {
      matched = true;
      totalScore += res.score;
      for (const [start, end] of res.contentMatches) {
        contentMatches.push([start + currentOffset, end + currentOffset]);
      }
    }
    currentOffset += line.length + 1; // +1 for newline
  }

  return {
    matched,
    score: matched ? totalScore : -1000,
    fileMatches: [],
    contentMatches: mergeIntervals(contentMatches),
    tagMatches: [],
  };
}

/**
 * Evaluate section:() operator: Matches within markdown heading sections
 */
function evaluateSectionScope(child: ASTNode, doc: NoteDocument): EvaluationResult {
  // Split on markdown headings: # Heading
  const sectionRegex = /(^#{1,6}\s+.*$)/gm;
  const sections: { text: string; start: number }[] = [];
  let match: RegExpExecArray | null;
  let lastIndex = 0;

  while ((match = sectionRegex.exec(doc.content)) !== null) {
    if (match.index > lastIndex) {
      sections.push({ text: doc.content.substring(lastIndex, match.index), start: lastIndex });
    }
    lastIndex = match.index;
  }
  sections.push({ text: doc.content.substring(lastIndex), start: lastIndex });

  let matched = false;
  let totalScore = 0;
  const contentMatches: MatchSpan[] = [];

  for (const sec of sections) {
    const secDoc: NoteDocument = {
      ...doc,
      content: sec.text,
    };
    const res = evaluateAST(child, secDoc, 'content');
    if (res.matched) {
      matched = true;
      totalScore += res.score;
      for (const [s, e] of res.contentMatches) {
        contentMatches.push([s + sec.start, e + sec.start]);
      }
    }
  }

  return {
    matched,
    score: matched ? totalScore : -1000,
    fileMatches: [],
    contentMatches: mergeIntervals(contentMatches),
    tagMatches: [],
  };
}

/**
 * Evaluate frontmatter property queries: [key] or [key: value]
 */
function evaluateProperty(keyNode: ASTNode, valNode: ASTNode | null | undefined, doc: NoteDocument): EvaluationResult {
  if (!doc.properties) {
    return { matched: false, score: -1000, fileMatches: [], contentMatches: [], tagMatches: [] };
  }

  // Find matching property key
  const propKeys = Object.keys(doc.properties);
  let matchedKey: string | null = null;

  for (const k of propKeys) {
    const keyDoc: NoteDocument = { ...doc, file: k, content: k };
    if (evaluateAST(keyNode, keyDoc, 'file').matched) {
      matchedKey = k;
      break;
    }
  }

  if (!matchedKey) {
    return { matched: false, score: -1000, fileMatches: [], contentMatches: [], tagMatches: [] };
  }

  // If no value node specified, existence of key is sufficient!
  if (!valNode) {
    return { matched: true, score: 20, fileMatches: [], contentMatches: [], tagMatches: [] };
  }

  const actualVal = String(doc.properties[matchedKey]);
  const valDoc: NoteDocument = { ...doc, file: actualVal, content: actualVal };
  const valRes = evaluateAST(valNode, valDoc, 'content');

  return {
    matched: valRes.matched,
    score: valRes.matched ? 20 + valRes.score : -1000,
    fileMatches: [],
    contentMatches: [],
    tagMatches: [],
  };
}
