# Notes Search Engine (Reverse-Engineered Architecture)

A fast, lightweight, zero-dependency in-memory search engine for note-taking systems, reverse-engineered directly from the production **Obsidian** desktop application (`obsidian.asar` / `app.js`).

---

## 🔬 Reverse-Engineered Evidence & Findings

By inspecting the packaged Electron bundle of Obsidian with REA, we extracted the core search engine implementation located in `obsidian.asar` -> `app.js`.

### 1. Dual-Subsystem Architecture
Obsidian uses two distinct search subsystems:
- **Quick Switcher / Suggestions (`prepareFuzzySearch` / `prepareQuery`)**:
  - Implements character subsequence and camelCase fuzzy matching (`tb` / `eb`).
  - Used for fast file-title and tag auto-complete.
- **Global Vault Search (`global-search` plugin / AST Parser)**:
  - Implements a recursive-descent AST query parser (`fP` lexer, `lP`/`cP`/`uP`/`hP` parser).
  - Uses contiguous substring token matching (`prepareSimpleSearch` / `rb` / `ab`), requiring terms to be contiguous words rather than scattered characters across a 1,000-word note.

### 2. Query AST Grammar & Operators
The parser extracts tokens into an Abstract Syntax Tree with strict precedence:

```
Expression   := OrExpr
OrExpr       := AndExpr ("OR" AndExpr)*
AndExpr      := Atom+ (implicit AND across whitespace)
Atom         := Operator | Property | Group | Not | Quote | Regex | Text
Operator     := ("file"|"path"|"tag"|"line"|"section"|"content") ":" Atom
Property     := "[" Key (":" Value)? "]"
Group        := "(" Expression ")"
Not          := "-" Atom
Quote        := '"' [^"]* '"'
Regex        := "/" [^/]* "/"
```

### 3. Ranking & Scoring Heuristic (`Jy`)
Matches are ranked using a multi-factor penalty scoring system where scores closer to 0 rank higher:

$$\text{Score} = -\text{FragmentationPenalty} - \text{BoundaryPenalty} - \text{SpreadPenalty} - \text{PrefixPenalty} - \text{BrevityPenalty}$$

- **Fragmentation penalty**: `Math.max(0, matches.length - 1)` (penalizes broken intervals).
- **Spread penalty**: `(lastMatchEnd - firstMatchStart + 1 - queryLength) / 100` (penalizes large gaps between matched tokens).
- **Prefix bonus**: `firstMatchStart / 1000` (matches appearing earlier in titles or content receive higher ranking).
- **Brevity bonus**: `targetLength / 10000` (shorter, concise notes receive a slight advantage).
- **Interval Merging (`Gy`)**: Overlapping or adjacent match intervals are merged to prevent redundant highlights.
- **Context Snippets (`cb`)**: Extracts context around matched spans within a configurable character radius, snapping to newline boundaries.

---

## 🚀 Built Feature Architecture

The built TypeScript engine in `src/` faithfully implements this architecture:

```
src/
├── types.ts      # NoteDocument, MatchSpan, SearchResult, and Query AST Node definitions
├── lexer.ts      # Tokenizer (quotes, regex, operators, brackets, boolean keywords)
├── parser.ts     # AST Parser (Operator precedence, AND, OR, NOT, properties)
├── matcher.ts    # Document evaluation across scopes (all, file, path, tag, line, section)
├── fuzzy.ts      # Subsequence fuzzy search, simple search, scoring, and interval merging
├── snippet.ts    # Excerpt snippet extractor and HTML/Console highlighter
├── engine.ts     # NotesSearchEngine orchestrator and markdown frontmatter parser
└── index.ts      # Public module exports
```

---

## 💻 Quick Start & Usage

### 1. Initialize Engine & Add Notes
```typescript
import { NotesSearchEngine } from './src/index.ts';

const engine = new NotesSearchEngine();

// Add markdown note with YAML frontmatter
engine.addMarkdownNote(
  'note-1',
  'Projects/Agent.md',
  `---
title: Autonomous Agent
tags: [ai, dev]
status: active
---
# Architecture
Search engine utilizing AST query parsing and fuzzy matching.
`
);
```

### 2. Execute Queries
```typescript
// Full-text AND search
const results = engine.search('agent architecture');

// Scoped operators
engine.search('file:Agent');           // Filename only
engine.search('path:Projects');        // Path filter
engine.search('tag:#ai');              // Tag query
engine.search('[status: active]');     // Frontmatter property query
engine.search('line:(search fuzzy)');  // Co-occurrence on the same line
engine.search('tag:#ai OR tag:#web');  // Boolean OR
engine.search('-tag:#draft "agent"');  // Negation and exact phrase
engine.search('/Agent.*/');            // Regular expression
```

### 3. Quick Switcher Suggestion Search
```typescript
const suggestions = engine.quickSearch('arch', 5);
```

---

## 🧪 Running Tests & Demos

```bash
# Run unit tests
npm test

# Run terminal interactive demo
npm run demo

# Open web visual demo in your browser
# Double-click web-demo.html or open via your web server
```
