/** Raw settings JSON editor with lossless highlight layer, validation, diff, and prune warning. */

import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings, WorkspaceMetadata } from '../../../shared/types.ts'
import {
  diffSettings, formatSettingsJson, parseSettingsJson, predictPrunedReferences,
} from '../../application/settings-json.ts'
import { tokenizeJson } from '../../domain/json-highlight.ts'
import { downloadTextFile } from '../../adapters/download.ts'
import { DialogShell } from '../DialogShell.tsx'
import { Button } from '../stock/Button.tsx'

export interface JsonEditorDialogProps {
  readonly t: Translate
  readonly settings: PluginSettings
  readonly workspaces?: Readonly<Record<string, WorkspaceMetadata>>
  readonly draggable?: boolean
  onApply(settings: PluginSettings): void
  onClose(): void
}

export function JsonEditorDialog(props: JsonEditorDialogProps): React.ReactNode {
  const { t } = props
  const [text, setText] = useState(() => formatSettingsJson(props.settings))
  const [status, setStatus] = useState<string | undefined>()
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const preRef = useRef<HTMLPreElement | null>(null)
  const parsed = useMemo(() => parseSettingsJson(text), [text])
  const tokens = useMemo(() => tokenizeJson(text), [text])
  const diff = parsed.ok ? diffSettings(props.settings, parsed.settings) : undefined
  const prune = parsed.ok ? predictPrunedReferences(props.workspaces, parsed.settings) : undefined
  const canApply = parsed.ok && diff !== undefined && diff.changedKeys.length > 0

  const syncScroll = (): void => {
    const textarea = textareaRef.current
    const pre = preRef.current
    if (textarea === null || pre === null) return
    pre.scrollTop = textarea.scrollTop
    pre.scrollLeft = textarea.scrollLeft
  }

  // Keep the highlight layer aligned after programmatic text changes (format,
  // reset, apply) as well as while scrolling; without this the pre keeps its
  // previous scroll offset when the textarea shrinks back to the top.
  useLayoutEffect(() => { syncScroll() }, [text])

  const format = (): void => {
    const current = parseSettingsJson(text)
    if (current.ok) { setText(formatSettingsJson(current.settings)); setStatus(undefined) }
    else setStatus(t('settings.jsonCannotFormat'))
  }
  const copy = async (): Promise<void> => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard !== undefined) {
        await navigator.clipboard.writeText(text)
        setStatus(t('settings.copied'))
      } else setStatus(t('settings.copyFailed'))
    } catch {
      setStatus(t('settings.copyFailed'))
    }
  }
  const download = (): void => {
    downloadTextFile('workspace-view-tools-settings.json', text, 'application/json;charset=utf-8')
  }

  const footer = (
    <>
      <Button variant="ghost" size="sm" onClick={() => { setText(formatSettingsJson(props.settings)); setStatus(undefined) }}>{t('settings.jsonReset')}</Button>
      <Button variant="ghost" size="sm" onClick={format}>{t('settings.jsonFormat')}</Button>
      <span className="wvt-modal-spacer" />
      <Button variant="outline" size="sm" onClick={props.onClose}>{t('common.cancel')}</Button>
      <Button
        variant="primary"
        size="sm"
        disabled={!canApply}
        onClick={() => {
          if (!parsed.ok || diff === undefined || diff.changedKeys.length === 0) return
          props.onApply(parsed.settings)
          props.onClose()
        }}
      >{t('settings.jsonApply')}</Button>
    </>
  )

  return (
    <DialogShell
      title={t('settings.jsonTitle')}
      closeLabel={t('common.close')}
      onClose={props.onClose}
      className="wvt-json-dialog"
      draggable={props.draggable !== false}
      footer={footer}
      resizable
      surfaceId="settings-json"
      defaultSize={{ width: 760, height: 600 }}
      minWidth={420}
      minHeight={360}
      resizeLabel={t('common.resize')}
    >
      <div className="wvt-modal-body">
        <p className="wvt-settings-hint">{t('settings.jsonLead')}</p>
        <div className="wvt-json-toolbar">
          <Button variant="ghost" size="sm" onClick={() => { void copy() }}>{t('settings.copy')}</Button>
          <Button variant="ghost" size="sm" onClick={download}>{t('note.download')}</Button>
          {status === undefined ? null : <span className="wvt-settings-hint" role="status">{status}</span>}
        </div>
        <div className="wvt-editor-surface wvt-json-surface is-highlighted">
          <pre ref={preRef} className="wvt-comment-highlight wvt-json-highlight" aria-hidden="true" data-wvt-json-highlight>
            <code>{tokens.map((token, index) => (
              <span key={index} className={'wvt-json-token is-' + token.kind}>{token.text}</span>
            ))}{text.endsWith('\n') ? '\u200b' : null}</code>
          </pre>
          <textarea
            ref={textareaRef}
            className="wvt-textarea wvt-editor-textarea wvt-json-textarea is-highlighted"
            value={text}
            spellCheck={false}
            aria-label={t('settings.jsonTitle')}
            data-wvt-json-textarea
            data-wvt-autofocus
            onChange={(event) => { setText(event.target.value); setStatus(undefined) }}
            onScroll={syncScroll}
          />
        </div>
        {parsed.ok ? (
          <div className="wvt-json-summary" role="status">
            {diff !== undefined && diff.changedKeys.length > 0 ? (
              <>
                <div className="wvt-settings-label">{t('settings.jsonChanges', { count: diff.changedKeys.length })}</div>
                <ul className="wvt-json-diff">
                  {diff.summary.slice(0, 8).map(line => <li key={line}>{line}</li>)}
                </ul>
              </>
            ) : <div className="wvt-settings-hint">{t('settings.jsonNoChanges')}</div>}
            {prune !== undefined && prune.total > 0 ? (
              <div className="wvt-settings-error" role="alert">{t('settings.jsonPruneWarning', { count: prune.total })}</div>
            ) : null}
          </div>
        ) : (
          <div className="wvt-json-summary" role="alert">
            <div className="wvt-settings-error">
              {parsed.parseError
                ? t('settings.jsonParseError', { message: parsed.message }) + (parsed.line === undefined ? '' : ' (' + t('settings.jsonLine', { line: parsed.line }) + ')')
                : t('settings.jsonInvalid')}
            </div>
            {parsed.issues.length > 0 ? (
              <ul className="wvt-json-issues">
                {parsed.issues.slice(0, 5).map((issue, index) => (
                  <li key={index}><code>{issue.path}</code> {issue.message}</li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
      </div>
    </DialogShell>
  )
}
