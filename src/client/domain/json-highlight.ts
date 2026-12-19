/** Lossless lightweight JSON tokenizer for the settings JSON editor. */

export type JsonTokenKind = 'key' | 'string' | 'number' | 'literal' | 'plain'
export interface JsonToken { readonly kind: JsonTokenKind; readonly text: string }

const JSON_TOKEN = /("(?:\\.|[^"\\])*")|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b/g

function isWhitespace(code: number): boolean {
  return code === 32 || code === 9 || code === 10 || code === 13
}

function nextSignificantChar(text: string, start: number): string {
  let index = start
  while (index < text.length && isWhitespace(text.charCodeAt(index))) index += 1
  return index < text.length ? text[index]! : ''
}

/**
 * Split JSON into highlighted tokens, merging punctuation and whitespace into
 * plain runs so the overlay stays lightweight even for large state documents.
 * The tokenizer scans only real tokens (strings, numbers, literals) instead
 * of matching every character and avoids slicing the remaining text for each
 * string key test. Concatenating token.text always equals the input.
 */
export function tokenizeJson(text: string): JsonToken[] {
  const tokens: JsonToken[] = []
  let plainStart = 0
  const push = (kind: JsonTokenKind, value: string): void => {
    if (value === '') return
    const last = tokens[tokens.length - 1]
    if (kind === 'plain' && last !== undefined && last.kind === 'plain') {
      tokens[tokens.length - 1] = { kind: 'plain', text: last.text + value }
    } else {
      tokens.push({ kind, text: value })
    }
  }
  JSON_TOKEN.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = JSON_TOKEN.exec(text)) !== null) {
    if (match.index > plainStart) push('plain', text.slice(plainStart, match.index))
    const value = match[0]
    let kind: JsonTokenKind
    if (match[1] !== undefined) {
      kind = nextSignificantChar(text, JSON_TOKEN.lastIndex) === ':' ? 'key' : 'string'
    } else if (match[2] !== undefined) kind = 'number'
    else kind = 'literal'
    push(kind, value)
    plainStart = JSON_TOKEN.lastIndex
  }
  if (plainStart < text.length) push('plain', text.slice(plainStart))
  return tokens
}

export function jsonTokensText(tokens: readonly JsonToken[]): string {
  return tokens.map(token => token.text).join('')
}
