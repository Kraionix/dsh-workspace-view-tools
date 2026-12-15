/** React wrapper for the safe Markdown renderer. */

import React from 'react'
import { renderMarkdown } from './markdown.ts'

export function CommentMarkdown(props: { text: string }): React.ReactNode {
  return renderMarkdown(props.text)
}
