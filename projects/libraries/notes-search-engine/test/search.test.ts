import assert from 'node:assert';
import {
  NotesSearchEngine,
  prepareQuery,
  fuzzySearch,
  prepareSimpleSearch,
  mergeIntervals,
  tokenizeQuery,
  parseQuery,
  renderHighlightedHTML,
} from '../src/index.ts';

console.log('🧪 Running Notes Search Engine Tests...\n');

// 1. Interval Merging
console.log('1. Testing interval merging (Gy)...');
const merged = mergeIntervals([
  [5, 10],
  [2, 4],
  [8, 15],
  [20, 25],
]);
assert.deepStrictEqual(merged, [
  [2, 4],
  [5, 15],
  [20, 25],
]);
console.log('  ✓ Merges overlapping spans correctly');

// 2. Fuzzy Search & Ranking
console.log('2. Testing fuzzy search and scoring (tb / Jy)...');
const prepared = prepareQuery('app');
const match1 = fuzzySearch(prepared, 'Application Architecture');
const match2 = fuzzySearch(prepared, 'My Favorite Pineapple Recipe');
assert(match1 !== null, 'Should match Application Architecture');
assert(match2 !== null, 'Should match Pineapple');
assert(match1.score > match2.score, 'Prefix match on Application should score higher than mid-word match on Pineapple');
console.log(`  ✓ Prefix scoring verified: ${match1.score.toFixed(3)} > ${match2.score.toFixed(3)}`);

// 3. Simple Search AND behavior
console.log('3. Testing simple search multi-token AND...');
const simpleMatcher = prepareSimpleSearch('react state');
assert(simpleMatcher('React uses hooks for state management') !== null);
assert(simpleMatcher('React is a UI library') === null, 'Missing state should fail');
console.log('  ✓ AND condition verified');

// 4. Lexer & Tokenizer
console.log('4. Testing query tokenizer (fP)...');
const tokens = tokenizeQuery('file:notes "machine learning" -tag:#draft [status:done] OR test /quick.*/');
const tokenTypes = tokens.map((t) => t.type);
assert(tokenTypes.includes('colon'));
assert(tokenTypes.includes('quote'));
assert(tokenTypes.includes('not'));
assert(tokenTypes.includes('bracket'));
assert(tokenTypes.includes('or'));
assert(tokenTypes.includes('regex'));
console.log('  ✓ Lexer tokens extracted successfully');

// 5. AST Parser
console.log('5. Testing AST query parser (lP / cP / uP)...');
const ast = parseQuery(tokens);
assert.strictEqual(ast?.type, 'or');
console.log('  ✓ Query AST constructed with correct operator precedence');

// 6. Full Search Engine with Vault Documents
console.log('6. Testing NotesSearchEngine with sample markdown documents...');
const engine = new NotesSearchEngine();

engine.addMarkdownNote(
  '1',
  'Projects/AI/Agent-Architecture.md',
  `---
title: Agent Architecture
tags: [ai, autonomous, dev]
status: active
priority: 1
---

# Overview
This document covers the design of multi-agent systems and real-time execution.

## Search Engine
The search engine utilizes an AST query parser and fuzzy subsequence matching.
It supports fast in-memory indexing and live suggestions.
`
);

engine.addMarkdownNote(
  '2',
  'Journal/2026-10-22.md',
  `---
title: Daily Log
tags: [journal, personal]
status: done
priority: 2
---

# Notes for Today
Reviewed reverse engineering techniques with REA.
Implemented a search algorithm inspired by Obsidian Notes.
Finished grocery shopping.
`
);

engine.addMarkdownNote(
  '3',
  'Drafts/Recipes/Pasta.md',
  `---
title: Italian Pasta Recipe
tags: [cooking, recipe]
status: draft
priority: 3
---

# Secret Italian Pasta
Combine garlic, olive oil, and fresh basil with al dente pasta.
Cook for 8 minutes and serve hot.
`
);

// Test 6a: Plain full-text search
const r1 = engine.search('search engine');
assert.strictEqual(r1.length, 2);
assert.strictEqual(r1[0].document.id, '1');
assert(r1[0].snippets.length > 0);
console.log('  ✓ Full-text search with snippet extraction passed');

// Test 6b: file: operator
const rFile = engine.search('file:Agent');
assert.strictEqual(rFile.length, 1);
assert.strictEqual(rFile[0].document.id, '1');
console.log('  ✓ file: operator filter passed');

// Test 6c: path: operator
const rPath = engine.search('path:Journal');
assert.strictEqual(rPath.length, 1);
assert.strictEqual(rPath[0].document.id, '2');
console.log('  ✓ path: operator filter passed');

// Test 6d: tag: operator
const rTag = engine.search('tag:#cooking');
assert.strictEqual(rTag.length, 1);
assert.strictEqual(rTag[0].document.id, '3');
console.log('  ✓ tag: operator filter passed');

// Test 6e: property query [status: active]
const rProp = engine.search('[status: active]');
assert.strictEqual(rProp.length, 1);
assert.strictEqual(rProp[0].document.id, '1');
console.log('  ✓ [property: value] query passed');

// Test 6f: Negation / exclusion operator
const rNot = engine.search('Notes -tag:#personal');
assert.strictEqual(rNot.some((res) => res.document.id === '2'), false);
console.log('  ✓ Negation (-) operator passed');

// Test 6g: Boolean OR
const rOr = engine.search('tag:#ai OR tag:#cooking');
assert.strictEqual(rOr.length, 2);
console.log('  ✓ Boolean OR operator passed');

// Test 6h: Regex search
const rRegex = engine.search('/multi-agent/');
assert.strictEqual(rRegex.length, 1);
assert.strictEqual(rRegex[0].document.id, '1');
console.log('  ✓ Regular expression /pattern/ passed');

// Test 6i: line:() operator
const rLine = engine.search('line:(garlic basil)');
assert.strictEqual(rLine.length, 1);
assert.strictEqual(rLine[0].document.id, '3');
console.log('  ✓ line:() co-occurrence operator passed');

// Test 6j: Quick Switcher fuzzy search
const quick = engine.quickSearch('arch');
assert(quick.length > 0);
assert.strictEqual(quick[0].document.id, '1');
console.log('  ✓ Quick switcher suggestion search passed');

// Test 7: Highlight Rendering
console.log('7. Testing HTML highlight rendering (lb)...');
const highlighted = renderHighlightedHTML('Hello World Search', [[6, 11]]);
assert.strictEqual(
  highlighted,
  'Hello <mark class="suggestion-highlight">World</mark> Search'
);
console.log('  ✓ HTML <mark> highlight generation passed');

console.log('\n✨ All tests passed successfully!');
