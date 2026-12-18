/**
 * Types and interfaces for the Notes Search Engine
 * Reverse-engineered from Obsidian / Electron Notes Architecture
 */

export type MatchSpan = [number, number]; // [startIndex, endIndex]

export interface MatchScore {
  score: number;
  matches: MatchSpan[];
}

export interface NoteDocument {
  id: string;
  path: string;
  file: string;
  content: string;
  tags?: string[];
  properties?: Record<string, any>;
  ctime?: number;
  mtime?: number;
}

export interface SearchSnippet {
  line: number;
  text: string;
  matches: MatchSpan[];
  hasPrefixEllipsis: boolean;
  hasSuffixEllipsis: boolean;
}

export interface SearchResult {
  document: NoteDocument;
  score: number;
  fileMatches: MatchSpan[];
  contentMatches: MatchSpan[];
  tagMatches: MatchSpan[];
  snippets: SearchSnippet[];
}

export interface SearchContext {
  document: NoteDocument;
  caseSensitive?: boolean;
}

// AST Nodes for the Query Parser
export type ASTNode =
  | TextNode
  | QuoteNode
  | RegexNode
  | OperatorNode
  | PropertyNode
  | AndNode
  | OrNode
  | NotNode
  | ComparisonNode;

export interface TextNode {
  type: 'text';
  text: string;
}

export interface QuoteNode {
  type: 'quote';
  text: string;
}

export interface RegexNode {
  type: 'regex';
  pattern: RegExp;
}

export interface OperatorNode {
  type: 'operator';
  operator: 'file' | 'path' | 'tag' | 'line' | 'section' | 'content';
  child: ASTNode;
}

export interface PropertyNode {
  type: 'property';
  key: ASTNode;
  value?: ASTNode | null;
}

export interface AndNode {
  type: 'and';
  children: ASTNode[];
}

export interface OrNode {
  type: 'or';
  children: ASTNode[];
}

export interface NotNode {
  type: 'not';
  child: ASTNode;
}

export interface ComparisonNode {
  type: 'comparison';
  operator: 'greaterthan' | 'lessthan';
  value: string | number;
}
