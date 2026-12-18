export type TokenType =
  | 'text'
  | 'quote'
  | 'regex'
  | 'bracket'
  | 'parenthesis'
  | 'colon'
  | 'not'
  | 'greaterthan'
  | 'lessthan'
  | 'or'
  | 'true'
  | 'false'
  | 'empty';

export interface Token {
  type: TokenType;
  content: string;
  pos: number;
}

/**
 * Tokenize search query string into lexical tokens (fP in Obsidian)
 */
export function tokenizeQuery(query: string): Token[] {
  let pos = 0;
  const len = query.length;
  const tokens: Token[] = [];

  const pushWord = (word: string, startPos: number) => {
    if (word === 'TRUE') {
      tokens.push({ type: 'true', content: word, pos: startPos });
    } else if (word === 'FALSE') {
      tokens.push({ type: 'false', content: word, pos: startPos });
    } else if (word === 'EMPTY') {
      tokens.push({ type: 'empty', content: word, pos: startPos });
    } else if (word === 'OR') {
      tokens.push({ type: 'or', content: word, pos: startPos });
    } else {
      tokens.push({ type: 'text', content: word, pos: startPos });
    }
  };

  while (pos < len) {
    const ch = query.charAt(pos);

    // 1. Quoted phrase: "..."
    if (ch === '"') {
      const start = pos;
      pos++;
      let phrase = '';
      while (pos < len) {
        const c = query.charAt(pos);
        if (c === '\\' && pos + 1 < len) {
          phrase += query.charAt(pos + 1);
          pos += 2;
        } else if (c === '"') {
          pos++;
          break;
        } else {
          phrase += c;
          pos++;
        }
      }
      tokens.push({ type: 'quote', content: phrase, pos: start });
      continue;
    }

    // 2. Regular expression: /.../
    if (ch === '/') {
      const start = pos;
      pos++;
      let regexStr = '';
      let isRegex = false;
      while (pos < len) {
        const c = query.charAt(pos);
        if (c === '\\' && pos + 1 < len) {
          regexStr += '\\' + query.charAt(pos + 1);
          pos += 2;
        } else if (c === '/') {
          pos++;
          isRegex = true;
          break;
        } else {
          regexStr += c;
          pos++;
        }
      }
      if (isRegex) {
        tokens.push({ type: 'regex', content: regexStr, pos: start });
        continue;
      } else {
        // Fallback if not terminated
        pushWord('/' + regexStr, start);
        continue;
      }
    }

    // 3. Negation: -
    if (ch === '-') {
      tokens.push({ type: 'not', content: '-', pos: pos });
      pos++;
      continue;
    }

    // 4. Structural punctuation: [, ], (, ), :, >, <
    if (ch === '[' || ch === ']') {
      tokens.push({ type: 'bracket', content: ch, pos });
      pos++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'parenthesis', content: ch, pos });
      pos++;
      continue;
    }
    if (ch === ':') {
      tokens.push({ type: 'colon', content: ch, pos });
      pos++;
      continue;
    }
    if (ch === '>') {
      tokens.push({ type: 'greaterthan', content: ch, pos });
      pos++;
      continue;
    }
    if (ch === '<') {
      tokens.push({ type: 'lessthan', content: ch, pos });
      pos++;
      continue;
    }

    // Whitespace delimiter
    if (ch === ' ') {
      pos++;
      continue;
    }

    // Regular unquoted text/word
    const start = pos;
    let word = '';
    while (pos < len) {
      const c = query.charAt(pos);
      if (
        c === ' ' ||
        c === '"' ||
        c === '/' ||
        c === '[' ||
        c === ']' ||
        c === '(' ||
        c === ')' ||
        c === ':' ||
        c === '>' ||
        c === '<'
      ) {
        break;
      }
      word += c;
      pos++;
    }

    if (word.length > 0) {
      pushWord(word, start);
    }
  }

  return tokens;
}
