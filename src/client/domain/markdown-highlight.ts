/** Lightweight, lossless Markdown tokenizer for the comment editor highlight layer. */

export type MarkdownTokenKind =
  | 'plain' | 'heading' | 'list' | 'quote' | 'table' | 'fence' | 'code'
  | 'inlineCode' | 'bold' | 'italic' | 'link'

export interface MarkdownToken {
  readonly kind: MarkdownTokenKind
  readonly text: string
}

const INLINE_PATTERN = /(`+[^`\n]*`+)|(\*\*[^*\n]+\*\*|__[^_\n]+__)|(\*[^*\n]+\*|_[^_\n]+_)|(\[[^\]\n]*\]\([^)\n]+\))/g

function inlineTokens(line: string): MarkdownToken[] {
  const tokens: MarkdownToken[] = []
  let index = 0
  let match: RegExpExecArray | null
  INLINE_PATTERN.lastIndex = 0
  while ((match = INLINE_PATTERN.exec(line)) !== null) {
    if (match.index > index) tokens.push({ kind: 'plain', text: line.slice(index, match.index) })
    const text = match[0]
    const kind: MarkdownTokenKind = match[1] !== undefined ? 'inlineCode'
      : match[2] !== undefined ? 'bold'
        : match[3] !== undefined ? 'italic' : 'link'
    tokens.push({ kind, text })
    index = match.index + text.length
  }
  if (index < line.length) tokens.push({ kind: 'plain', text: line.slice(index) })
  return tokens
}

function lineKind(line: string): MarkdownTokenKind | undefined {
  if (/^\s{0,3}#{1,6}(\s|$)/.test(line)) return 'heading'
  if (/^\s{0,3}>/.test(line)) return 'quote'
  if (/^\s{0,8}(?:[-*+]|\d+[.)])\s+/.test(line)) return 'list'
  if ((line.match(/\|/g)?.length ?? 0) >= 2 || /^\s*\|.*\|?\s*$/.test(line) && line.includes('|')) return 'table'
  return undefined
}

/**
 * Split text into highlighted tokens. Concatenating token.text always equals
 * the input exactly, including line endings and malformed Markdown.
 */
export function tokenizeMarkdown(text: string): MarkdownToken[] {
  if (text === '') return []
  const tokens: MarkdownToken[] = []
  const lines = text.match(/[^\n]*\n|[^\n]+$/g) ?? [text]
  let fence: string | undefined
  for (const line of lines) {
    const ending = line.endsWith('\n') ? '\n' : ''
    const content = ending === '' ? line : line.slice(0, -1)
    const fenceMatch = /^\s{0,3}(```|~~~)/.exec(content)
    if (fence !== undefined) {
      tokens.push({ kind: 'code', text: line })
      if (fenceMatch !== null && fenceMatch[1] === fence) fence = undefined
      continue
    }
    if (fenceMatch !== null) {
      fence = fenceMatch[1]
      tokens.push({ kind: 'fence', text: line })
      continue
    }
    const kind = lineKind(content)
    if (kind !== undefined) {
      tokens.push({ kind, text: content })
      if (ending !== '') tokens.push({ kind: 'plain', text: ending })
      continue
    }
    const inline = inlineTokens(content)
    if (ending !== '') {
      if (inline.length > 0 && inline[inline.length - 1]!.kind === 'plain') {
        inline[inline.length - 1] = { kind: 'plain', text: inline[inline.length - 1]!.text + ending }
      } else inline.push({ kind: 'plain', text: ending })
    }
    tokens.push(...inline)
  }
  return tokens
}

/** Reconstruct the exact input for round-trip tests/layout invariants. */
export function markdownTokensText(tokens: readonly MarkdownToken[]): string {
  return tokens.map(token => token.text).join('')
}
