/** Shared read-only comment card: compact popover and settings preview. */

import React, { useState } from 'react'
import type { Translate } from '../../shared/i18n.ts'
import type { RowModel } from '../../shared/types.ts'
import { CommentContent } from './CommentContent.tsx'
import { Button } from './stock/Button.tsx'
import { ConfirmDeleteButton } from './ConfirmDeleteButton.tsx'

export type CommentCardVariant = 'popover' | 'dialog'

export interface CommentCardProps {
  readonly row: RowModel
  readonly t: Translate
  readonly markdown: boolean
  readonly variant?: CommentCardVariant
  /** Preview cards are inert snapshots rendered inside the settings page. */
  readonly preview?: boolean
  /** Whether right-click opens the editor; settings-driven, off disables interception. */
  readonly contextEdit?: boolean
  /** Whether the card header shows the drag handle. */
  readonly draggable?: boolean
  onEdit?(): void
  onDelete?(): boolean | void | Promise<boolean | void>
  onDownload?(): void
  onClose?(): void
}

function CloseGlyph(): React.ReactNode {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="m3.5 3.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

export function CommentCard(props: CommentCardProps): React.ReactNode {
  const { row, t, markdown, variant = 'popover' } = props
  const [deleting, setDeleting] = useState(false)
  const [failed, setFailed] = useState(false)
  if (row.note === undefined) return null
  const confirmDelete = async (): Promise<void> => {
    if (deleting) return
    setDeleting(true)
    setFailed(false)
    try {
      const result = await props.onDelete?.()
      if (result === false) setFailed(true)
    } catch {
      setFailed(true)
    } finally {
      setDeleting(false)
    }
  }
  return (
    <div
      className={'wvt-comment-card is-' + variant + (props.preview === true ? ' is-preview' : '')}
      data-wvt-comment-card=""
      data-variant={variant}
      onContextMenu={props.preview === true || props.contextEdit !== true || props.onEdit === undefined ? undefined : (event) => {
        event.preventDefault()
        event.stopPropagation()
        props.onEdit?.()
      }}
    >
      <div className="wvt-comment-card-head" data-wvt-drag-handle={props.preview === true || props.draggable === false ? undefined : ''}>
        <span className="wvt-comment-card-title">{t('note.title')}</span>
        <button
          type="button"
          className="wvt-comment-card-close"
          aria-label={t('common.close')}
          tabIndex={props.preview === true ? -1 : undefined}
          onClick={props.onClose}
        >
          <CloseGlyph />
        </button>
      </div>
      <div className="wvt-comment-card-body">
        <CommentContent text={row.note.text} markdown={markdown} />
        {row.note.updatedAt > 0
          ? <div className="wvt-comment-meta">{t('note.edited', { date: new Date(row.note.updatedAt).toLocaleString('en') })}</div>
          : null}
      </div>
      {failed ? <div className="wvt-comment-error" role="alert">{t('note.deleteFailed')}</div> : null}
      <div className="wvt-comment-card-foot">
        <ConfirmDeleteButton
          t={t}
          {...(props.preview === true ? { tabIndex: -1 } : {})}
          onConfirm={confirmDelete}
        />
        <span className="wvt-modal-spacer" />
        {props.onDownload === undefined || props.preview === true ? null : (
          <Button variant="ghost" size="sm" onClick={props.onDownload}>{t('note.download')}</Button>
        )}
        <Button
          variant="outline"
          size="sm"
          tabIndex={props.preview === true ? -1 : undefined}
          onClick={props.onEdit}
        >{t('note.edit')}</Button>
        {variant === 'dialog'
          ? (
              <Button
                variant="ghost"
                size="sm"
                tabIndex={props.preview === true ? -1 : undefined}
                onClick={props.onClose}
              >{t('common.close')}</Button>
            )
          : null}
      </div>
    </div>
  )
}
