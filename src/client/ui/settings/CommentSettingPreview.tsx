/** Focused settings previews for the Comments group. */

import React from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import { countGraphemes } from '../../../shared/text.ts'
import type { PluginSettings } from '../../../shared/types.ts'
import type { PreviewModel } from '../../application/preview-model.ts'
import { tokenizeMarkdown } from '../../domain/markdown-highlight.ts'
import { CommentCard } from '../CommentCard.tsx'
import { CommentEditor } from '../CommentEditor.tsx'
import { PreviewFrame } from '../workspace/preview-frame.tsx'

export type CommentSettingPreviewId =
  | 'comment-display'
  | 'comment-limit'
  | 'comment-markdown'
  | 'comment-syntax-highlight'
  | 'comment-right-click'

export interface CommentSettingPreviewProps {
  readonly id: CommentSettingPreviewId
  readonly draft: PluginSettings
  readonly model: PreviewModel
  readonly label: string
  readonly t: Translate
}

function EditorSnippet(props: {
  readonly text: string
  readonly syntaxHighlight: boolean
  readonly maxChars?: number
  readonly t: Translate
}): React.ReactNode {
  const tokens = props.syntaxHighlight ? tokenizeMarkdown(props.text) : undefined
  return (
    <div className="wvt-preview-editor" data-wvt-preview-editor data-syntax-highlight={props.syntaxHighlight ? 'true' : 'false'}>
      <div className="wvt-preview-editor-surface">
        {tokens === undefined
          ? <pre className="wvt-preview-editor-plain">{props.text}</pre>
          : (
              <pre className="wvt-comment-highlight is-preview" aria-hidden="true">
                <code>{tokens.map((token, index) => (
                  <span key={index} className={'wvt-md-token is-' + token.kind}>{token.text}</span>
                ))}</code>
              </pre>
            )}
      </div>
      {props.maxChars === undefined
        ? null
        : (
            <div className="wvt-preview-editor-foot">
              <span className="wvt-comment-meta" data-wvt-comment-counter>
                {props.t('note.counter', { count: countGraphemes(props.text), max: props.maxChars })}
              </span>
            </div>
          )}
    </div>
  )
}

export function CommentSettingPreview(props: CommentSettingPreviewProps): React.ReactNode {
  const { draft, model, t } = props
  const row = model.projection.rows.get('ws-design')
    ?? [...model.projection.rows.values()].find(candidate => candidate.note !== undefined)
  if (row?.note === undefined) return null
  const ariaLabel = t('settings.previewAria', { label: props.label })
  const frame = (className: string, previewId: string, children: React.ReactNode): React.ReactNode => (
    <PreviewFrame
      variant="compact"
      className={className}
      previewId={previewId}
      role="img"
      ariaLabel={ariaLabel}
      inert
    >
      {children}
    </PreviewFrame>
  )
  if (props.id === 'comment-syntax-highlight') {
    return frame(
      'is-comment-setting-preview is-editor-preview',
      'comment-syntax-highlight',
      <EditorSnippet text={row.note.text} syntaxHighlight={draft.commentSyntaxHighlight} t={t} />,
    )
  }
  if (props.id === 'comment-limit') {
    return frame(
      'is-comment-setting-preview is-editor-preview',
      'comment-limit',
      <EditorSnippet
        text={row.note.text}
        syntaxHighlight={draft.commentSyntaxHighlight}
        maxChars={draft.commentMaxChars}
        t={t}
      />,
    )
  }
  if (props.id === 'comment-right-click' && draft.commentRightClickEdit) {
    return frame(
      'is-comment-setting-preview is-editor-preview',
      'comment-right-click',
      <div className="wvt-preview-editor-frame" data-wvt-comment-context="editor">
        <CommentEditor
          value={row.note.text}
          onChange={() => {}}
          maxChars={draft.commentMaxChars}
          syntaxHighlight={draft.commentSyntaxHighlight}
          t={t}
        />
      </div>,
    )
  }
  const variant = draft.commentDisplay === 'popover' ? 'popover' : 'dialog'
  return frame(
    'is-comment-setting-preview is-' + variant,
    props.id === 'comment-right-click' ? 'comment-right-click' : props.id,
    <div
      className={'wvt-comment-setting-card is-' + variant}
      data-wvt-comment-preview={props.id}
      data-variant={variant}
      {...(props.id === 'comment-right-click' ? { 'data-wvt-comment-context': 'card' } : {})}
    >
      <CommentCard
        row={row}
        t={t}
        markdown={draft.commentMarkdown}
        variant={variant}
        preview
        onClose={() => {}}
      />
    </div>,
  )
}
