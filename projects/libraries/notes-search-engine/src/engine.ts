import type { NoteDocument, SearchResult, MatchSpan } from './types.ts';
import { tokenizeQuery } from './lexer.ts';
import { parseQuery } from './parser.ts';
import { evaluateAST } from './matcher.ts';
import { prepareQuery, fuzzySearch } from './fuzzy.ts';
import { generateSnippets } from './snippet.ts';

export interface SearchOptions {
  limit?: number;
  maxSnippetsPerDoc?: number;
  snippetRadius?: number;
}

export class NotesSearchEngine {
  private documents: Map<string, NoteDocument> = new Map();

  /**
   * Add or update a note in the search engine
   */
  public addDocument(doc: NoteDocument): void {
    this.documents.set(doc.id, doc);
  }

  /**
   * Add a raw markdown file by parsing its frontmatter YAML automatically
   */
  public addMarkdownNote(id: string, path: string, rawMarkdown: string): void {
    const { properties, content, tags } = parseMarkdownNote(rawMarkdown);
    const file = path.split(/[/\\]/).pop() || path;

    this.addDocument({
      id,
      path,
      file,
      content,
      tags,
      properties,
      mtime: Date.now(),
    });
  }

  /**
   * Remove a document by its ID
   */
  public removeDocument(id: string): boolean {
    return this.documents.delete(id);
  }

  /**
   * Get all registered documents
   */
  public getAllDocuments(): NoteDocument[] {
    return Array.from(this.documents.values());
  }

  /**
   * Execute full vault query with operators (path:, file:, tag:, line:, section:, [prop], AND, OR, NOT)
   */
  public search(query: string, options?: SearchOptions): SearchResult[] {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const tokens = tokenizeQuery(trimmed);
    const ast = parseQuery(tokens);
    const results: SearchResult[] = [];

    const maxSnippets = options?.maxSnippetsPerDoc ?? 3;
    const radius = options?.snippetRadius ?? 75;

    for (const doc of this.documents.values()) {
      const evalRes = evaluateAST(ast, doc, 'all');
      if (evalRes.matched) {
        const snippets = generateSnippets(doc.content, evalRes.contentMatches, maxSnippets, radius);
        results.push({
          document: doc,
          score: evalRes.score,
          fileMatches: evalRes.fileMatches,
          contentMatches: evalRes.contentMatches,
          tagMatches: evalRes.tagMatches,
          snippets,
        });
      }
    }

    // Sort descending by score (nb in Obsidian)
    results.sort((a, b) => b.score - a.score);

    if (options?.limit && options.limit > 0) {
      return results.slice(0, options.limit);
    }

    return results;
  }

  /**
   * Quick Switcher / Suggestion fuzzy search across file titles and tags
   */
  public quickSearch(fuzzyQuery: string, limit: number = 10): SearchResult[] {
    const trimmed = fuzzyQuery.trim();
    if (!trimmed) {
      // Return recently modified if query is empty
      const docs = Array.from(this.documents.values());
      docs.sort((a, b) => (b.mtime || 0) - (a.mtime || 0));
      return docs.slice(0, limit).map((d) => ({
        document: d,
        score: 0,
        fileMatches: [],
        contentMatches: [],
        tagMatches: [],
        snippets: [],
      }));
    }

    const prepared = prepareQuery(trimmed);
    const results: SearchResult[] = [];

    for (const doc of this.documents.values()) {
      const fileMatch = fuzzySearch(prepared, doc.file);
      let bestTagMatch: { score: number; matches: MatchSpan[] } | null = null;

      if (doc.tags) {
        for (const tag of doc.tags) {
          const tMatch = fuzzySearch(prepared, tag);
          if (tMatch && (!bestTagMatch || tMatch.score > bestTagMatch.score)) {
            bestTagMatch = tMatch;
          }
        }
      }

      if (fileMatch || bestTagMatch) {
        const fileScore = fileMatch ? fileMatch.score * 1.5 : -1000;
        const tagScore = bestTagMatch ? bestTagMatch.score : -1000;
        const combinedScore = Math.max(fileScore, tagScore);

        results.push({
          document: doc,
          score: combinedScore,
          fileMatches: fileMatch ? fileMatch.matches : [],
          contentMatches: [],
          tagMatches: bestTagMatch ? bestTagMatch.matches : [],
          snippets: [],
        });
      }
    }

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, limit);
  }
}

/**
 * Simple parser for Markdown frontmatter properties and inline tags
 */
export function parseMarkdownNote(rawMarkdown: string): {
  properties: Record<string, any>;
  content: string;
  tags: string[];
} {
  const properties: Record<string, any> = {};
  let content = rawMarkdown;
  const tagsSet = new Set<string>();

  // Extract YAML frontmatter: ^---\n...\n---
  const frontmatterMatch = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(rawMarkdown);
  if (frontmatterMatch) {
    const yamlBody = frontmatterMatch[1];
    content = rawMarkdown.substring(frontmatterMatch[0].length);

    // Simple line-by-line key: value YAML parser
    const lines = yamlBody.split(/\r?\n/);
    for (const line of lines) {
      const colonIdx = line.indexOf(':');
      if (colonIdx !== -1) {
        const key = line.substring(0, colonIdx).trim();
        const rawVal = line.substring(colonIdx + 1).trim();

        if (key === 'tags' || key === 'tag') {
          // Could be YAML list [tag1, tag2] or comma-separated
          const clean = rawVal.replace(/[\[\]]/g, '');
          clean.split(/,\s*/).forEach((t) => {
            const trimmed = t.trim();
            if (trimmed) tagsSet.add(trimmed.startsWith('#') ? trimmed : '#' + trimmed);
          });
        } else {
          // Number, boolean or string
          if (rawVal === 'true') properties[key] = true;
          else if (rawVal === 'false') properties[key] = false;
          else if (!isNaN(Number(rawVal)) && rawVal !== '') properties[key] = Number(rawVal);
          else properties[key] = rawVal.replace(/^["']|["']$/g, '');
        }
      }
    }
  }

  // Extract inline tags: #tag (excluding markdown headings # Heading)
  const tagRegex = /(?:^|\s)#([a-zA-Z0-9_\-\/]+)(?=\s|$)/g;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(content)) !== null) {
    tagsSet.add('#' + match[1]);
  }

  return {
    properties,
    content,
    tags: Array.from(tagsSet),
  };
}
