/** Lossless lightweight JSON tokenizer for the settings JSON editor. */

export type JsonTokenKind = 'key' | 'string' | 'number' | 'literal' | 'plain'
export interface JsonToken { readonly kind: JsonTokenKind; readonly text: string }

const JSON_TOKEN = /("(?:\\.|[^"\\])*")|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b|([\s\S])/g

/**
 * Split JSON into highlighted tokens, merging punctuation and whitespace into
 * plain runs so the overlay stays lightweight even for large state documents.
 * Concatenating token.text always equals the input.
 */
export function tokenizeJson(text: string): JsonToken[] {
  const tokens: JsonToken[] = []
  let match: RegExpExecArray | null
  JSON_TOKEN.lastIndex = 0
  while ((match = JSON_TOKEN.exec(text)) !== null) {
    const value = match[0]
    let kind: JsonTokenKind = 'plain'
    if (match[1] !== undefined) {
      const rest = text.slice(match.index + value.length)
      kind = /^\s*:/.test(rest) ? 'key' : 'string'
    } else if (match[2] !== undefined) kind = 'number'
    else if (match[3] !== undefined) kind = 'literal'
    if (kind === 'plain' && tokens.length > 0 && tokens[tokens.length - 1]!.kind === 'plain') {
      tokens[tokens.length - 1] = { kind: 'plain', text: tokens[tokens.length - 1]!.text + value }
    } else {
      tokens.push({ kind, text: value })
    }
  }
  return tokens
}

export function jsonTokensText(tokens: readonly JsonToken[]): string {
  return tokens.map(token => token.text).join('')
}
