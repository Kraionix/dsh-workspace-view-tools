/** Pure comment-file validation: filename, size, strict UTF-8, and content rules. */

import { commentByteLimit, validateCommentText, type CommentIssue } from '../../shared/text.ts'

export type CommentFileError = 'type' | 'size' | 'encoding' | 'empty' | 'overLimit' | 'control' | 'byteLimit' | 'multiple'

export type CommentFileResult =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly error: CommentFileError; readonly issues?: readonly CommentIssue[] }

const ALLOWED_EXTENSIONS = /\.(?:md|markdown|txt)$/i

export function isAcceptedCommentFilename(name: string): boolean {
  return ALLOWED_EXTENSIONS.test(name.trim())
}

export function validateCommentFileBytes(bytes: Uint8Array, name: string, maxChars: number): CommentFileResult {
  if (!isAcceptedCommentFilename(name)) return { ok: false, error: 'type' }
  if (bytes.byteLength > commentByteLimit(maxChars)) return { ok: false, error: 'size' }
  let decoded: string
  try {
    decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return { ok: false, error: 'encoding' }
  }
  if (decoded.startsWith('\uFEFF')) decoded = decoded.slice(1)
  const validation = validateCommentText(decoded, maxChars)
  if (!validation.ok) {
    if (validation.issues.includes('empty')) return { ok: false, error: 'empty', issues: validation.issues }
    if (validation.issues.includes('overLimit')) return { ok: false, error: 'overLimit', issues: validation.issues }
    if (validation.issues.includes('control')) return { ok: false, error: 'control', issues: validation.issues }
    return { ok: false, error: 'byteLimit', issues: validation.issues }
  }
  return { ok: true, text: validation.value }
}
