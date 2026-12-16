/** Shared frame for compact setting previews and the full Interactive preview. */

import React from 'react'

export interface PreviewFrameProps {
  readonly variant: 'compact' | 'full'
  readonly children: React.ReactNode
  readonly className?: string
  readonly previewId?: string
  readonly ariaLabel?: string
  readonly role?: 'img' | 'region' | 'group'
  readonly muted?: boolean
  readonly inert?: boolean
}

export function PreviewFrame(props: PreviewFrameProps): React.ReactNode {
  const classes = 'wvt-preview-frame is-' + props.variant
    + (props.muted === true ? ' is-muted' : '')
    + (props.className === undefined ? '' : ' ' + props.className)
  const inertProps = props.inert === true ? { inert: true } : {}
  return (
    <div
      className={classes}
      data-wvt-preview={props.previewId}
      role={props.role}
      aria-label={props.ariaLabel}
      {...inertProps}
    >
      <div className="wvt-preview-frame-stage">{props.children}</div>
    </div>
  )
}
