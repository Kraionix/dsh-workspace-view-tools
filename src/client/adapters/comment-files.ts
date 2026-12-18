/** DOM file adapter for comment uploads and drag-and-drop. */

import { isAcceptedCommentFilename, validateCommentFileBytes, type CommentFileResult } from '../domain/comment-file.ts'

export const COMMENT_FILE_ACCEPT = '.md,.markdown,.txt,text/markdown,text/plain'

export async function readCommentFile(file: File, maxChars: number): Promise<CommentFileResult> {
  if (!isAcceptedCommentFilename(file.name)) return { ok: false, error: 'type' }
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    return validateCommentFileBytes(bytes, file.name, maxChars)
  } catch {
    return { ok: false, error: 'encoding' }
  }
}

export async function readDroppedCommentFiles(files: FileList | readonly File[] | null | undefined, maxChars: number): Promise<CommentFileResult> {
  const list = files === null || files === undefined ? [] : Array.from(files)
  if (list.length === 0) return { ok: false, error: 'empty' }
  if (list.length > 1) return { ok: false, error: 'multiple' }
  return readCommentFile(list[0]!, maxChars)
}
