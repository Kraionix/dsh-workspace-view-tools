/** Shared read view for one Workspace note: safe Markdown or literal text. */

import React from 'react'
import { CommentMarkdown } from './markdown/CommentMarkdown.tsx'

export interface CommentContentProps {
  readonly text: string
  readonly markdown: boolean
  readonly className?: string
}

export function CommentContent(props: CommentContentProps): React.ReactNode {
  const className = props.className === undefined ? '' : ' ' + props.className
  return props.markdown
    ? <div className={'wvt-comment-read' + className}><CommentMarkdown text={props.text} /></div>
    : <div className={'wvt-comment-text' + className}>{props.text}</div>
}
