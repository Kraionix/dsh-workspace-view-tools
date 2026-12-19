/** One comment per Workspace, presented in the shipped modal geometry. */

import React, { useState } from 'react'
import type { Translate } from '../../shared/i18n.ts'
import type { RowModel } from '../../shared/types.ts'
import { validateCommentText } from '../../shared/text.ts'
import type { LayoutPort } from '../ports/layout-port.ts'
import { CommentEditor } from './CommentEditor.tsx'
import { DialogShell } from './DialogShell.tsx'
import { CommentContent } from './CommentContent.tsx'
import { Button } from './stock/Button.tsx'
import { ConfirmDeleteButton } from './ConfirmDeleteButton.tsx'

export interface CommentsDialogProps {
  row: RowModel
  t: Translate
  markdown: boolean
  /** Effective grapheme limit from the current settings draft/live settings. */
  maxChars: number
  syntaxHighlight: boolean
  readonly layout?: Pick<LayoutPort, 'read' | 'write'>
  /** Opening directly into edit mode from a comment popover. */
  initialMode?: 'read' | 'edit'
  /** Selector for the control that opened the dialog; defaults to the native row anchor. */
  returnFocusSelector?: string
  /** Whether the dialog header can move the dialog. */
  readonly draggable?: boolean
  onClose(): void
  onSave(text: string): boolean | void | Promise<boolean | void>
  onDelete(): boolean | void | Promise<boolean | void>
  onDownload?(): void
}

export function CommentsDialog(props: CommentsDialogProps): React.ReactNode {
  const { row, t, onClose, markdown, maxChars, syntaxHighlight } = props
  const [mode, setMode] = useState<'read' | 'edit'>(() => (
    row.note === undefined ? 'edit' : props.initialMode ?? 'read'
  ))
  const [text, setText] = useState(row.note?.text ?? '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<'save' | 'delete' | undefined>()
  const validation = validateCommentText(text, maxChars)
  const canSave = validation.ok && !saving && !deleting

  const save = async (): Promise<void> => {
    if (!canSave) return
    setSaving(true)
    setError(undefined)
    try {
      const result = await props.onSave(validation.value)
      if (result === false) {
        setError('save')
        return
      }
      onClose()
    } catch {
      setError('save')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (): Promise<boolean> => {
    if (deleting) return false
    setDeleting(true)
    setError(undefined)
    try {
      const result = await props.onDelete()
      if (result === false) {
        setError('delete')
        return false
      }
      onClose()
      return true
    } catch {
      setError('delete')
      return false
    } finally {
      setDeleting(false)
    }
  }

  const footer = mode === 'read'
    ? (
        <>
          <ConfirmDeleteButton t={t} onConfirm={() => remove()} />
          <span className="wvt-modal-spacer" />
          {props.onDownload === undefined ? null : (
            <Button variant="ghost" size="sm" onClick={props.onDownload}>{t('note.download')}</Button>
          )}
          <Button variant="outline" size="sm" onClick={() => { setText(row.note?.text ?? ''); setError(undefined); setMode('edit') }}>{t('note.edit')}</Button>
          <Button variant="ghost" size="sm" onClick={onClose} data-wvt-autofocus>{t('common.close')}</Button>
        </>
      )
    : (
        <>
          <span className="wvt-modal-spacer" />
          <Button variant="outline" size="sm" disabled={saving} onClick={onClose}>{t('note.cancel')}</Button>
          <Button variant="primary" size="sm" disabled={!canSave} onClick={() => { void save() }}>
            {saving ? t('settings.saving') : t('note.save')}
          </Button>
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
      draggable={props.draggable !== false}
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
          <CommentEditor
            value={text}
            onChange={setText}
            maxChars={maxChars}
            syntaxHighlight={syntaxHighlight}
            t={t}
            onSave={() => { void save() }}
            onCancel={onClose}
            {...(props.onDownload === undefined ? {} : { onDownload: props.onDownload })}
          />
        )}
        {error === undefined ? null : (
          <div className="wvt-comment-error" role="alert">
            {error === 'save' ? t('note.saveFailed') : t('note.deleteFailed')}
          </div>
        )}
      </div>
    </DialogShell>
  )
}
