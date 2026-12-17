/** One comment per Workspace, presented in the shipped modal geometry. */

import React, { useEffect, useRef, useState } from 'react'
import type { Translate } from '../../shared/i18n.ts'
import type { RowModel } from '../../shared/types.ts'
import type { LayoutPort } from '../ports/layout-port.ts'
import { DialogShell } from './DialogShell.tsx'
import { CommentContent } from './CommentContent.tsx'
import { Button } from './stock/Button.tsx'
import { ConfirmDeleteButton } from './ConfirmDeleteButton.tsx'

export interface CommentsDialogProps {
  row: RowModel
  t: Translate
  markdown: boolean
  /** Effective character limit from the current settings draft/live settings. */
  maxChars: number
  readonly layout?: Pick<LayoutPort, 'read' | 'write'>
  /** Opening directly into edit mode from a comment popover. */
  initialMode?: 'read' | 'edit'
  /** Selector for the control that opened the dialog; defaults to the native row anchor. */
  returnFocusSelector?: string
  onClose(): void
  onSave(text: string): void
  onDelete(): void
}

export function CommentsDialog(props: CommentsDialogProps): React.ReactNode {
  const { row, t, onClose, markdown, maxChars } = props
  const [mode, setMode] = useState<'read' | 'edit'>(() => (
    row.note === undefined ? 'edit' : props.initialMode ?? 'read'
  ))
  const [text, setText] = useState(row.note?.text ?? '')
  const textarea = useRef<HTMLTextAreaElement>(null)
  const trimmed = text.trim()
  const overLimit = text.length > maxChars

  useEffect(() => {
    if (mode === 'edit') textarea.current?.focus()
  }, [mode])

  const save = (): void => {
    if (trimmed === '' || overLimit) return
    props.onSave(trimmed)
    onClose()
  }

  const footer = mode === 'read'
    ? (
        <>
          <ConfirmDeleteButton t={t} onConfirm={() => { props.onDelete(); onClose() }} />
          <span className="wvt-modal-spacer" />
          <Button variant="outline" size="sm" onClick={() => { setText(row.note?.text ?? ''); setMode('edit') }}>{t('note.edit')}</Button>
          <Button variant="ghost" size="sm" onClick={onClose} data-wvt-autofocus>{t('common.close')}</Button>
        </>
      )
    : (
        <>
          <span className="wvt-modal-spacer" />
          <Button variant="outline" size="sm" onClick={onClose}>{t('note.cancel')}</Button>
          <Button variant="primary" size="sm" disabled={trimmed === '' || overLimit} onClick={save}>{t('note.save')}</Button>
        </>
      )

  return (
    <DialogShell
      title={t('note.title')}
      closeLabel={t('common.close')}
      onClose={onClose}
      className={'wvt-comment-dialog' + (mode === 'edit' ? ' is-editing' : '')}
      footer={footer}
      returnFocusSelector={props.returnFocusSelector ?? '[data-wvt-anchor="comment"]'}
      resizable
      surfaceId="comment-dialog"
      {...(props.layout === undefined ? {} : { layout: props.layout })}
      defaultSize={{ width: 720, height: 520 }}
      minWidth={360}
      minHeight={320}
      resizeLabel={t('common.resize')}
    >
      <div className="wvt-modal-body">
        {mode === 'read' ? (
          <>
            <CommentContent text={row.note?.text ?? ''} markdown={markdown} />
            <div className="wvt-comment-meta">
              {row.note !== undefined && row.note.updatedAt > 0
                ? t('note.edited', { date: new Date(row.note.updatedAt).toLocaleString('en') })
                : ''}
            </div>
          </>
        ) : (
          <>
            <textarea
              ref={textarea}
              className="wvt-textarea"
              value={text}
              maxLength={maxChars}
              placeholder={t('note.placeholder')}
              data-wvt-autofocus
              onChange={event => setText(event.target.value)}
              onKeyDown={event => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); save() }
              }}
            />
            {markdown ? <div className="wvt-comment-hint">{t('note.markdownOn')}</div> : null}
            {overLimit
              ? <div className="wvt-comment-error" role="status">{t('note.overLimit', { max: maxChars })}</div>
              : null}
            <div className={'wvt-comment-meta' + (overLimit ? ' is-error' : '')}>
              {t('note.counter', { count: text.length, max: maxChars })}
            </div>
          </>
        )}
      </div>
    </DialogShell>
  )
}
