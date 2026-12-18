/** Locale-neutral text rules for comments and emoji tags. */

const segmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('en', { granularity: 'grapheme' })
  : undefined

/** Split text into extended grapheme clusters, with a deterministic fallback. */
export function graphemes(text: string): string[] {
  if (segmenter !== undefined) return Array.from(segmenter.segment(text), part => part.segment)
  return Array.from(text)
}

export function countGraphemes(text: string): number {
  return graphemes(text).length
}

export function truncateGraphemes(text: string, max: number): string {
  if (max <= 0) return ''
  const parts = graphemes(text)
  return parts.length <= max ? text : parts.slice(0, max).join('')
}

/** UTF-8 byte length without requiring TextEncoder in every environment. */
export function utf8ByteLength(text: string): number {
  let bytes = 0
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0
    bytes += code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4
  }
  return bytes
}

/** Conservative derived byte guard for imported comment files. */
export function commentByteLimit(maxGraphemes: number): number {
  return Math.max(4096, maxGraphemes * 64)
}

/** Reject NUL and C0 controls that are not ordinary whitespace. */
export function hasDisallowedControl(text: string): boolean {
  return /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)
}

export function normalizeCommentDraft(text: string): string {
  return text.replace(/\r\n?/g, '\n').trim()
}

export type CommentIssue = 'empty' | 'overLimit' | 'control' | 'byteLimit'

export interface CommentValidation {
  readonly ok: boolean
  readonly value: string
  readonly graphemes: number
  readonly issues: readonly CommentIssue[]
}

/** Validate one editable comment; the returned value is the normalized saved text. */
export function validateCommentText(raw: string, maxGraphemes: number): CommentValidation {
  const value = normalizeCommentDraft(raw)
  const issues: CommentIssue[] = []
  if (value === '') issues.push('empty')
  if (hasDisallowedControl(raw)) issues.push('control')
  const count = countGraphemes(value)
  if (count > maxGraphemes) issues.push('overLimit')
  if (utf8ByteLength(value) > commentByteLimit(maxGraphemes)) issues.push('byteLimit')
  return { ok: issues.length === 0, value, graphemes: count, issues }
}

/** Whether a glyph is exactly one non-whitespace grapheme cluster. */
export function isSingleEmojiGrapheme(value: string): boolean {
  const trimmed = value.trim()
  if (trimmed === '' || /\s/.test(trimmed) || hasDisallowedControl(trimmed)) return false
  return countGraphemes(trimmed) === 1
}
