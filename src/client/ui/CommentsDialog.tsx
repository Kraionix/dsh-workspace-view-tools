/** One comment per Workspace, presented in the shipped modal geometry. */

import React, { useEffect, useRef, useState } from 'react'
import { LIMITS } from '../../shared/defaults.ts'
import type { Translate } from '../../shared/i18n.ts'
import type { RowModel } from '../../shared/types.ts'
import { DialogShell } from './DialogShell.tsx'
import { CommentMarkdown } from './markdown/CommentMarkdown.tsx'
import { Button } from './stock/Button.tsx'

export interface CommentsDialogProps {
  row: RowModel
  t: Translate
  markdown: boolean
  /** Selector for the control that opened the dialog; defaults to the native row anchor. */
  returnFocusSelector?: string
  onClose(): void
  onSave(text: string): void
  onDelete(): void
}

export function CommentsDialog(props: CommentsDialogProps): React.ReactNode {
  const { row, t, onClose, markdown } = props
  const [mode, setMode] = useState<'read' | 'edit'>(row.note === undefined ? 'edit' : 'read')
  const [text, setText] = useState(row.note?.text ?? '')
  const textarea = useRef<HTMLTextAreaElement>(null)
  const trimmed = text.trim()

  useEffect(() => {
    if (mode === 'edit') textarea.current?.focus()
  }, [mode])

  const save = (): void => {
    if (trimmed === '') return
    props.onSave(trimmed)
    onClose()
  }

  const footer = mode === 'read'
    ? (
        <>
          <Button variant="danger" size="sm" onClick={() => { props.onDelete(); onClose() }}>{t('note.delete')}</Button>
          <span className="wvt-modal-spacer" />
          <Button variant="outline" size="sm" onClick={() => { setText(row.note?.text ?? ''); setMode('edit') }}>{t('note.edit')}</Button>
          <Button variant="ghost" size="sm" onClick={onClose} data-wvt-autofocus>{t('common.close')}</Button>
        </>
      )
    : (
        <>
          <span className="wvt-modal-spacer" />
          <Button variant="outline" size="sm" onClick={onClose}>{t('note.cancel')}</Button>
          <Button variant="primary" size="sm" disabled={trimmed === ''} onClick={save}>{t('note.save')}</Button>
        </>
      )

  return (
    <DialogShell
      title={t('note.title')}
      closeLabel={t('common.close')}
      onClose={onClose}
      className="wvt-comment-dialog"
      footer={footer}
      returnFocusSelector={props.returnFocusSelector ?? '[data-wvt-anchor="comment"]'}
    >
      <div className="wvt-modal-body">
        {mode === 'read' ? (
          <>
            {markdown
              ? <div className="wvt-comment-read">{renderRead(row.note?.text ?? '')}</div>
              : <div className="wvt-comment-text">{row.note?.text ?? ''}</div>}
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
              maxLength={LIMITS.noteChars}
              placeholder={t('note.placeholder')}
              data-wvt-autofocus
              onChange={event => setText(event.target.value)}
              onKeyDown={event => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); save() }
              }}
            />
            {markdown ? <div className="wvt-comment-hint">{t('note.markdownOn')}</div> : null}
            <div className="wvt-comment-meta">{t('note.counter', { count: text.length, max: LIMITS.noteChars })}</div>
          </>
        )}
      </div>
    </DialogShell>
  )
}

function renderRead(text: string): React.ReactNode {
  return <CommentMarkdown text={text} />
}
