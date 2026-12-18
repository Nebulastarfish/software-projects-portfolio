import type { Token } from './lexer.ts';
import type { ASTNode } from './types.ts';

interface ParserState {
  tokens: Token[];
  pos: number;
  operatorStack: string[];
}

/**
 * Top-level query parser (lP in Obsidian)
 */
export function parseQuery(tokens: Token[]): ASTNode | null {
  const state: ParserState = {
    tokens,
    pos: 0,
    operatorStack: [],
  };
  return parseOrExpression(state);
}

/**
 * Parse OR-delimited expressions (cP in Obsidian)
 */
function parseOrExpression(state: ParserState): ASTNode | null {
  const children: ASTNode[] = [];

  while (state.pos < state.tokens.length) {
    const andNode = parseAndExpression(state);
    if (andNode) {
      children.push(andNode);
      if (state.pos < state.tokens.length) {
        const nextToken = state.tokens[state.pos];
        if (nextToken.type === 'or') {
          state.pos++;
          continue;
        }
      }
    }
    break;
  }

  if (children.length === 0) return null;
  if (children.length === 1) return children[0];
  return {
    type: 'or',
    children,
  };
}

/**
 * Parse AND-delimited expressions (uP in Obsidian)
 * Multiple terms separated by spaces form an implicit AND node.
 */
function parseAndExpression(state: ParserState): ASTNode | null {
  const children: ASTNode[] = [];

  while (state.pos < state.tokens.length) {
    const atom = parseAtomOrOperator(state);
    if (!atom) break;
    children.push(atom);
  }

  if (children.length === 0) return null;
  if (children.length === 1) return children[0];
  return {
    type: 'and',
    children,
  };
}

const SUPPORTED_OPERATORS = new Set(['file', 'path', 'tag', 'line', 'section', 'content']);

/**
 * Parse an individual atom, operator, or grouping (hP in Obsidian)
 */
function parseAtomOrOperator(state: ParserState): ASTNode | null {
  const token = state.tokens[state.pos];
  if (!token) return null;

  // 1. Operator: prefix:value (e.g. file:index, tag:#work, path:notes)
  if (
    token.type === 'text' &&
    state.pos + 1 < state.tokens.length &&
    state.tokens[state.pos + 1].type === 'colon' &&
    !state.operatorStack.includes('[')
  ) {
    const opName = token.content.toLowerCase();
    if (SUPPORTED_OPERATORS.has(opName)) {
      state.pos += 2; // consume opName and colon
      state.operatorStack.push(opName);
      const child = parseAtomOrOperator(state) || { type: 'text', text: '' };
      state.operatorStack.pop();
      return {
        type: 'operator',
        operator: opName as any,
        child,
      };
    }
  }

  // 2. Frontmatter Property: [key] or [key: value]
  if (token.type === 'bracket' && token.content === '[') {
    state.pos++;
    state.operatorStack.push('[');

    const keyNode = parseOrExpression(state) || { type: 'text', text: '' };
    let valueNode: ASTNode | null = null;

    if (state.pos < state.tokens.length && state.tokens[state.pos].type === 'colon') {
      state.pos++;
      valueNode = parseOrExpression(state);
    }

    if (state.pos < state.tokens.length && state.tokens[state.pos].type === 'bracket' && state.tokens[state.pos].content === ']') {
      state.pos++;
    }

    state.operatorStack.pop();
    return {
      type: 'property',
      key: keyNode,
      value: valueNode,
    };
  }

  // Closing bracket outside of property
  if (token.type === 'bracket' && token.content === ']') {
    return null;
  }

  // 3. Parentheses grouping: (query)
  if (token.type === 'parenthesis' && token.content === '(') {
    state.pos++;
    const expr = parseOrExpression(state);
    if (state.pos < state.tokens.length && state.tokens[state.pos].type === 'parenthesis' && state.tokens[state.pos].content === ')') {
      state.pos++;
    }
    return expr || { type: 'text', text: '' };
  }

  if (token.type === 'parenthesis' && token.content === ')') {
    return null;
  }

  // 4. Negation: -child
  if (token.type === 'not') {
    state.pos++;
    const child = parseAtomOrOperator(state);
    if (!child) return null;
    return {
      type: 'not',
      child,
    };
  }

  // 5. Quoted string
  if (token.type === 'quote') {
    state.pos++;
    return {
      type: 'quote',
      text: token.content,
    };
  }

  // 6. Regular expression
  if (token.type === 'regex') {
    state.pos++;
    try {
      const pattern = new RegExp(token.content, 'i');
      return {
        type: 'regex',
        pattern,
      };
    } catch {
      return {
        type: 'text',
        text: token.content,
      };
    }
  }

  // 7. Comparison: >value or <value
  if (token.type === 'greaterthan' || token.type === 'lessthan') {
    const op = token.type === 'greaterthan' ? 'greaterthan' : 'lessthan';
    state.pos++;
    const valToken = state.tokens[state.pos];
    if (valToken) {
      state.pos++;
      const num = Number(valToken.content);
      return {
        type: 'comparison',
        operator: op,
        value: isNaN(num) ? valToken.content : num,
      };
    }
  }

  // 8. Plain text term
  if (token.type === 'text') {
    state.pos++;
    return {
      type: 'text',
      text: token.content,
    };
  }

  // Tokens that stop parsing at current level
  if (token.type === 'or' || token.type === 'colon') {
    return null;
  }

  // Fallback
  state.pos++;
  return {
    type: 'text',
    text: token.content,
  };
}
