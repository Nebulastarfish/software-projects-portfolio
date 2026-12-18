import { NotesSearchEngine, renderHighlightedConsole } from './src/index.ts';

const engine = new NotesSearchEngine();

// Populate with sample knowledge base notes
engine.addMarkdownNote(
  'agent-arch',
  'Systems/AI/Agent-Architecture.md',
  `---
title: Agent Architecture & Autonomy
tags: [ai, agents, architecture, engineering]
status: active
priority: 1
---

# Agent Architecture & Autonomy
Autonomous agentic coding workflows require modular orchestration.

## Search & Knowledge Retrieval
The search engine utilizes an AST query parser and fuzzy subsequence matching.
It indexes frontmatter metadata, markdown headings, inline tags, and raw body lines.
Fast in-memory caching ensures millisecond response times.
`
);

engine.addMarkdownNote(
  'daily-notes',
  'Daily/2026-10-22.md',
  `---
title: Daily Engineering Log
tags: [journal, reverse-engineering, log]
status: completed
priority: 2
---

# Daily Engineering Log - Oct 22, 2026
- Used REA to analyze the inner workings of Electron note-taking apps.
- Discovered Obsidian search primitives: tokenizeQuery, AST parsing, and fuzzy subsequence scoring.
- Built a native TypeScript search engine with highlight spans and snippet generation.
- Next step: integrate into web and mobile client views.
`
);

engine.addMarkdownNote(
  'pasta-recipe',
  'Culinary/Recipes/Tuscan-Pasta.md',
  `---
title: Tuscan Garlic Herb Pasta
tags: [cooking, recipe, italian]
status: published
priority: 3
---

# Authentic Tuscan Garlic Herb Pasta
Ingredients:
- 400g Fettuccine pasta
- 5 cloves garlic, minced
- Fresh basil leaves and olive oil
- Parmigiano-Reggiano

Instructions:
1. Sauté minced garlic in extra virgin olive oil until fragrant.
2. Toss with freshly cooked al dente pasta and chopped basil.
`
);

engine.addMarkdownNote(
  'firmware-notes',
  'Systems/Hardware/Embedded-Diagnostics.md',
  `---
title: Embedded Firmware Diagnostics
tags: [hardware, firmware, debug]
status: draft
priority: 4
---

# Embedded Firmware Diagnostics
Hardware debugging over JTAG and SWD interfaces.
Analyze flash memory dumps and bootloader integrity.
Ensure signal decoders verify protocol handshakes.
`
);

console.log('='.repeat(70));
console.log('🔍 OBSIDIAN-INSPIRED NOTES SEARCH ENGINE (REA EVIDENCE IMPLEMENTATION)');
console.log('='.repeat(70));

const queries = [
  'search engine',
  'file:Agent',
  'tag:#cooking',
  'path:Daily',
  '[status: completed]',
  '-tag:#draft "firmware"',
  'tag:#ai OR tag:#cooking',
  'line:(garlic basil)',
  '/Tuscan.*Pasta/',
];

for (const q of queries) {
  console.log(`\n▶ Query: "\x1b[1;36m${q}\x1b[0m"`);
  const results = engine.search(q);
  console.log(`  Found: ${results.length} matching note(s)`);

  for (const r of results) {
    const fileHighlighted = renderHighlightedConsole(r.document.file, r.fileMatches);
    console.log(`  📄 \x1b[1m${fileHighlighted}\x1b[0m \x1b[90m(${r.document.path})\x1b[0m [score: ${r.score.toFixed(2)}]`);
    if (r.document.tags && r.document.tags.length > 0) {
      console.log(`     🏷️  Tags: ${r.document.tags.join(', ')}`);
    }
    for (const snip of r.snippets) {
      const snipHighlighted = renderHighlightedConsole(snip.text.trim(), snip.matches);
      const prefix = snip.hasPrefixEllipsis ? '...' : '';
      const suffix = snip.hasSuffixEllipsis ? '...' : '';
      console.log(`     L${snip.line}: \x1b[90m${prefix}\x1b[0m${snipHighlighted}\x1b[90m${suffix}\x1b[0m`);
    }
  }
}

console.log('\n' + '='.repeat(70));
console.log('⚡ Quick Switcher Fuzzy Suggestion Demo:');
console.log('='.repeat(70));
const quickQueries = ['arch', 'tuscan', 'embed'];
for (const qq of quickQueries) {
  console.log(`\n▶ Quick Switcher: "\x1b[1;35m${qq}\x1b[0m"`);
  const quickResults = engine.quickSearch(qq, 3);
  for (const qr of quickResults) {
    const fileHighlighted = renderHighlightedConsole(qr.document.file, qr.fileMatches);
    console.log(`  💡 ${fileHighlighted} \x1b[90m(${qr.document.path})\x1b[0m`);
  }
}
console.log('\n');
