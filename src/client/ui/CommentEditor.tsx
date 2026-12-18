/** Accessible Markdown comment editor: toolbar, shortcuts, highlight layer, and file workflow. */

import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { Translate } from '../../shared/i18n.ts'
import { countGraphemes, validateCommentText } from '../../shared/text.ts'
import { applyMarkdownFormat, type CommentFormatAction } from '../application/comment-editing.ts'
import { readDroppedCommentFiles, COMMENT_FILE_ACCEPT } from '../adapters/comment-files.ts'
import { tokenizeMarkdown } from '../domain/markdown-highlight.ts'
import type { CommentFileError, CommentFileResult } from '../domain/comment-file.ts'
import { Button } from './stock/Button.tsx'

export interface CommentEditorProps {
  readonly value: string
  readonly onChange: (value: string) => void
  readonly maxChars: number
  readonly syntaxHighlight: boolean
  readonly t: Translate
  readonly textareaRef?: React.RefObject<HTMLTextAreaElement | null>
  readonly onSave?: () => void
  readonly onCancel?: () => void
  readonly onDownload?: () => void
}

const FORMAT_BUTTONS: readonly { action: CommentFormatAction; labelKey: string }[] = [
  { action: 'bold', labelKey: 'note.formatBold' },
  { action: 'italic', labelKey: 'note.formatItalic' },
  { action: 'inlineCode', labelKey: 'note.formatInlineCode' },
  { action: 'codeBlock', labelKey: 'note.formatCodeBlock' },
  { action: 'link', labelKey: 'note.formatLink' },
  { action: 'quote', labelKey: 'note.formatQuote' },
  { action: 'bulletList', labelKey: 'note.formatBulletList' },
]

function FormatIcon(props: { readonly action: CommentFormatAction }): React.ReactNode {
  const common = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true } as const
  switch (props.action) {
    case 'bold':
      return <svg {...common}><path d="M4.5 3.5h4a2.5 2.5 0 0 1 0 5h-4Zm0 5h4.5a2.5 2.5 0 0 1 0 5H4.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
    case 'italic':
      return <svg {...common}><path d="M7 3.5h4.5M4.5 12.5H9M9.2 3.5 6.8 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
    case 'inlineCode':
      return <svg {...common}><path d="m6 4.5-3 3.5 3 3.5m4-7 3 3.5-3 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    case 'codeBlock':
      return <svg {...common}><rect x="2.5" y="3" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.4" /><path d="m6 6.2-1.8 1.8L6 9.8m4-3.6 1.8 1.8L10 9.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
    case 'link':
      return <svg {...common}><path d="M7 9.2a2.6 2.6 0 0 0 3.7 0l1.9-1.9a2.6 2.6 0 0 0-3.7-3.7l-.8.8M9 6.8a2.6 2.6 0 0 0-3.7 0L3.4 8.7a2.6 2.6 0 0 0 3.7 3.7l.8-.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
    case 'quote':
      return <svg {...common}><path d="M3.5 7.5c0-2 1.2-3.2 3-3.7v1.7c-.8.3-1.2.8-1.3 1.5h1.3v3.5h-3Zm5.5 0c0-2 1.2-3.2 3-3.7v1.7c-.8.3-1.2.8-1.3 1.5h1.3v3.5H9Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
    case 'bulletList':
      return <svg {...common}><circle cx="3.2" cy="4.5" r=".9" fill="currentColor" /><circle cx="3.2" cy="8" r=".9" fill="currentColor" /><circle cx="3.2" cy="11.5" r=".9" fill="currentColor" /><path d="M5.8 4.5h7M5.8 8h7M5.8 11.5h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
    default:
      return null
  }
}

function fileErrorKey(error: CommentFileError): string {
  switch (error) {
    case 'type': return 'note.fileType'
    case 'size':
    case 'byteLimit': return 'note.fileSize'
    case 'encoding': return 'note.fileEncoding'
    case 'empty': return 'note.fileEmpty'
    case 'overLimit': return 'note.fileOverLimit'
    case 'control': return 'note.fileControl'
    case 'multiple': return 'note.fileMultiple'
  }
}

export function CommentEditor(props: CommentEditorProps): React.ReactNode {
  const { value, onChange, maxChars, syntaxHighlight, t } = props
  const localRef = useRef<HTMLTextAreaElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const highlightRef = useRef<HTMLPreElement | null>(null)
  const pendingSelection = useRef<{ start: number; end: number } | undefined>(undefined)
  const [composing, setComposing] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [pendingFile, setPendingFile] = useState<{ name: string; text: string } | undefined>()
  const [status, setStatus] = useState<string | undefined>()
  const [error, setError] = useState<string | undefined>()
  const validation = validateCommentText(value, maxChars)
  const count = countGraphemes(value)
  const tokens = useMemo(() => (syntaxHighlight ? tokenizeMarkdown(value) : []), [value, syntaxHighlight])
  const textarea = props.textareaRef ?? localRef

  useEffect(() => {
    const selection = pendingSelection.current
    if (selection === undefined) return
    pendingSelection.current = undefined
    const element = textarea.current
    if (element === null) return
    element.focus()
    element.setSelectionRange(selection.start, selection.end)
  }, [value, textarea])

  useEffect(() => {
    if (pendingFile === undefined) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setPendingFile(undefined)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [pendingFile])

  const applyFormat = (action: CommentFormatAction): void => {
    const element = textarea.current
    if (element === null) return
    const result = applyMarkdownFormat(value, element.selectionStart, element.selectionEnd, action)
    pendingSelection.current = { start: result.selectionStart, end: result.selectionEnd }
    onChange(result.text)
    setStatus(undefined)
    setError(undefined)
  }

  const replaceDraft = (text: string, name: string): void => {
    onChange(text)
    setStatus(t('note.fileLoaded', { name }))
    setError(undefined)
    pendingSelection.current = { start: text.length, end: text.length }
  }

  const acceptFile = (result: CommentFileResult, name: string): void => {
    if (!result.ok) {
      setError(t(fileErrorKey(result.error), { max: maxChars }))
      setStatus(undefined)
      return
    }
    if (value.trim() !== '') {
      setPendingFile({ name, text: result.text })
      setError(undefined)
      setStatus(undefined)
      return
    }
    replaceDraft(result.text, name)
  }

  const processFiles = async (files: FileList | readonly File[] | null | undefined): Promise<void> => {
    const list = files === null || files === undefined ? [] : Array.from(files)
    const name = list[0]?.name ?? ''
    const result = await readDroppedCommentFiles(files, maxChars)
    acceptFile(result, name)
  }

  const requestSave = (): void => {
    if (props.onSave === undefined || !validation.ok) return
    props.onSave()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (composing) return
    const primary = event.ctrlKey || event.metaKey
    if (primary) {
      const key = event.key.toLowerCase()
      if (key === 's' || key === 'enter') {
        event.preventDefault()
        requestSave()
        return
      }
      const shortcut: CommentFormatAction | undefined = key === 'b' ? 'bold' : key === 'i' ? 'italic' : key === 'k' ? 'link' : undefined
      if (shortcut !== undefined) {
        event.preventDefault()
        applyFormat(shortcut)
      }
    }
  }

  const scrollSync = (): void => {
    const textareaElement = textarea.current
    const pre = highlightRef.current
    if (textareaElement === null || pre === null) return
    pre.scrollTop = textareaElement.scrollTop
    pre.scrollLeft = textareaElement.scrollLeft
  }

  const showHighlight = syntaxHighlight && !composing

  return (
    <div
      className={'wvt-comment-editor' + (dragging ? ' is-dragging' : '')}
      data-wvt-comment-editor
      onDragOver={(event) => {
        if (event.dataTransfer?.types.includes('Files') !== true) return
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
        setDragging(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        void processFiles(event.dataTransfer?.files)
      }}
    >
      <div className="wvt-editor-toolbar" role="toolbar" aria-label={t('note.toolbar')}>
        <select
          className="wvt-editor-heading"
          aria-label={t('note.formatHeading')}
          defaultValue=""
          data-wvt-format="heading"
          onChange={(event) => {
            const action = event.target.value as CommentFormatAction | ''
            event.target.value = ''
            if (action !== '') applyFormat(action)
          }}
        >
          <option value="">{t('note.formatParagraph')}</option>
          <option value="heading1">{t('note.formatHeading1')}</option>
          <option value="heading2">{t('note.formatHeading2')}</option>
          <option value="heading3">{t('note.formatHeading3')}</option>
        </select>
        <span className="wvt-editor-toolgroup">
          {FORMAT_BUTTONS.map(button => (
            <button
              key={button.action}
              type="button"
              className="wvt-editor-tool"
              aria-label={t(button.labelKey)}
              title={t(button.labelKey)}
              data-wvt-format={button.action}
              onMouseDown={event => { event.preventDefault() }}
              onClick={() => { applyFormat(button.action) }}
            ><FormatIcon action={button.action} /></button>
          ))}
        </span>
        <span className="wvt-spacer" />
        {props.onDownload === undefined ? null : (
          <Button variant="ghost" size="sm" onClick={props.onDownload}>{t('note.download')}</Button>
        )}
        <Button variant="outline" size="sm" onClick={() => { inputRef.current?.click() }}>{t('note.upload')}</Button>
        <input
          ref={inputRef}
          type="file"
          hidden
          accept={COMMENT_FILE_ACCEPT}
          aria-label={t('note.upload')}
          onChange={(event) => {
            const files = event.target.files
            event.target.value = ''
            void processFiles(files)
          }}
        />
      </div>
      {pendingFile === undefined ? null : (
        <div className="wvt-editor-confirm" role="group" aria-label={t('note.fileConfirm', { name: pendingFile.name })}>
          <span className="wvt-editor-confirm-text">{t('note.fileConfirm', { name: pendingFile.name })}</span>
          <span className="wvt-spacer" />
          <Button variant="ghost" size="sm" onClick={() => { setPendingFile(undefined) }}>{t('note.cancel')}</Button>
          <Button
            variant="primary"
            size="sm"
            data-wvt-file-replace
            onClick={() => { const file = pendingFile; setPendingFile(undefined); replaceDraft(file.text, file.name) }}
          >{t('note.replace')}</Button>
        </div>
      )}
      <div className={'wvt-editor-surface' + (showHighlight ? ' is-highlighted' : '')}>
        {showHighlight ? (
          <pre ref={highlightRef} className="wvt-comment-highlight" aria-hidden="true" data-wvt-highlight>
            <code>{tokens.map((token, index) => (
              <span key={index} className={'wvt-md-token is-' + token.kind}>{token.text}</span>
            ))}</code>
          </pre>
        ) : null}
        <textarea
          ref={textarea}
          className={'wvt-textarea wvt-comment-textarea wvt-editor-textarea' + (showHighlight ? ' is-highlighted' : '') + (composing ? ' is-composing' : '')}
          value={value}
          placeholder={t('note.placeholder')}
          aria-label={t('note.editorLabel')}
          data-wvt-autofocus
          onChange={event => { onChange(event.target.value); setStatus(undefined); setError(undefined) }}
          onKeyDown={onKeyDown}
          onScroll={scrollSync}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
        />
      </div>
      <div className="wvt-editor-foot">
        <div className="wvt-editor-hints">
          {dragging ? <span className="wvt-comment-hint">{t('note.dropHint')}</span> : null}
          {status === undefined ? null : <span className="wvt-comment-hint" role="status">{status}</span>}
          {error === undefined ? null : <span className="wvt-comment-error" role="alert">{error}</span>}
          {validation.issues.includes('overLimit') ? (
            <span className="wvt-comment-error" role="status">{t('note.overLimit', { max: maxChars })}</span>
          ) : null}
          {validation.issues.includes('control') ? (
            <span className="wvt-comment-error" role="status">{t('note.invalidControl')}</span>
          ) : null}
          {validation.issues.includes('byteLimit') ? (
            <span className="wvt-comment-error" role="status">{t('note.overLimit', { max: maxChars })}</span>
          ) : null}
        </div>
        <div className={'wvt-comment-meta' + (validation.issues.includes('overLimit') ? ' is-error' : '')} data-wvt-comment-counter>
          {t('note.counter', { count, max: maxChars })}
        </div>
      </div>
    </div>
  )
}
