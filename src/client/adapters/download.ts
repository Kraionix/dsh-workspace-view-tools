/** Browser download adapter: UTF-8 text/JSON blobs without server round-trips. */


export function downloadTextFile(filename: string, text: string, mime = 'text/plain;charset=utf-8'): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  link.style.display = 'none'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => { URL.revokeObjectURL(url) }, 0)
}

export function downloadMarkdownComment(title: string, text: string): void {
  downloadTextFile(commentFilename(title), text, 'text/markdown;charset=utf-8')
}

export function downloadJson(filename: string, value: unknown): void {
  downloadTextFile(filename, JSON.stringify(value, null, 2) + '\n', 'application/json;charset=utf-8')
}

import { commentFilename } from '../application/comment-editing.ts'
