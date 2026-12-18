/** Pure comment editor helpers: Markdown formatting, selection, and filenames. */

export type CommentFormatAction =
  | 'paragraph' | 'heading1' | 'heading2' | 'heading3'
  | 'bold' | 'italic' | 'inlineCode' | 'bulletList' | 'quote' | 'codeBlock' | 'link'

export interface CommentSelectionResult {
  readonly text: string
  readonly selectionStart: number
  readonly selectionEnd: number
}

function wrapSelection(text: string, start: number, end: number, prefix: string, suffix: string): CommentSelectionResult {
  const selected = text.slice(start, end)
  const next = text.slice(0, start) + prefix + selected + suffix + text.slice(end)
  const innerStart = start + prefix.length
  return { text: next, selectionStart: innerStart, selectionEnd: innerStart + selected.length }
}

function transformLines(
  text: string, start: number, end: number,
  transform: (lines: readonly string[]) => string[],
): CommentSelectionResult {
  const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1
  let lineEnd = text.indexOf('\n', end)
  if (lineEnd === -1) lineEnd = text.length
  const block = text.slice(lineStart, lineEnd)
  const nextBlock = transform(block.split('\n')).join('\n')
  const next = text.slice(0, lineStart) + nextBlock + text.slice(lineEnd)
  return { text: next, selectionStart: lineStart, selectionEnd: lineStart + nextBlock.length }
}

function setHeading(line: string, level: number | undefined): string {
  const stripped = line.replace(/^\s{0,3}#{1,6}\s+/, '')
  return level === undefined ? stripped : '#'.repeat(level) + ' ' + stripped
}

function toggleLinePrefix(lines: readonly string[], prefix: string): string[] {
  const content = lines.filter(line => line.trim() !== '')
  const allPrefixed = content.length > 0 && content.every(line => line.startsWith(prefix))
  return lines.map(line => {
    if (line.trim() === '') return line
    if (allPrefixed) return line.slice(prefix.length)
    return line.startsWith(prefix) ? line : prefix + line
  })
}

/** Apply one toolbar formatting action to the current selection. */
export function applyMarkdownFormat(
  text: string, selectionStart: number, selectionEnd: number, action: CommentFormatAction,
): CommentSelectionResult {
  const start = Math.max(0, Math.min(text.length, Math.min(selectionStart, selectionEnd)))
  const end = Math.max(start, Math.min(text.length, Math.max(selectionStart, selectionEnd)))
  switch (action) {
    case 'bold':
      return wrapSelection(text, start, end, '**', '**')
    case 'italic':
      return wrapSelection(text, start, end, '*', '*')
    case 'inlineCode':
      return wrapSelection(text, start, end, '`', '`')
    case 'paragraph':
      return transformLines(text, start, end, lines => lines.map(line => setHeading(line, undefined)))
    case 'heading1':
      return transformLines(text, start, end, lines => lines.map(line => setHeading(line, 1)))
    case 'heading2':
      return transformLines(text, start, end, lines => lines.map(line => setHeading(line, 2)))
    case 'heading3':
      return transformLines(text, start, end, lines => lines.map(line => setHeading(line, 3)))
    case 'bulletList':
      return transformLines(text, start, end, lines => toggleLinePrefix(lines, '- '))
    case 'quote':
      return transformLines(text, start, end, lines => toggleLinePrefix(lines, '> '))
    case 'codeBlock': {
      const selected = text.slice(start, end)
      const before = text.slice(0, start)
      const after = text.slice(end)
      const needsLeadingNewline = before !== '' && !before.endsWith('\n')
      const prefix = (needsLeadingNewline ? '\n' : '') + '```\n'
      const suffix = '\n```' + (after.startsWith('\n') || after === '' ? '' : '\n')
      const next = before + prefix + selected + suffix + after
      const innerStart = before.length + prefix.length
      return { text: next, selectionStart: innerStart, selectionEnd: innerStart + selected.length }
    }
    case 'link': {
      const selected = text.slice(start, end)
      const next = text.slice(0, start) + '[' + selected + ']()' + text.slice(end)
      const targetStart = start + 1 + selected.length + 2
      return { text: next, selectionStart: targetStart, selectionEnd: targetStart }
    }
  }
}

/** Safe download filename derived from a Workspace title. */
export function commentFilename(title: string): string {
  const cleaned = title
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 80)
    .trim()
  return (cleaned === '' ? 'workspace-comment' : cleaned) + '.md'
}
