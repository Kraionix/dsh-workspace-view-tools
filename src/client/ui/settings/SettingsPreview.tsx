/** Live HTML/SVG illustrations for settings rows (synthetic Workspace fragments, no images). */

import React, { type CSSProperties, type ReactNode } from 'react'
import { DEFAULT_PALETTE, DEFAULT_TAGS } from '../../../shared/defaults.ts'
import type { Translate } from '../../../shared/i18n.ts'
import type { PaletteEntry, PluginSettings } from '../../../shared/types.ts'
import type { FeatureId } from '../../application/feature-registry.ts'
import type { SubSettingId } from '../../application/sub-settings.ts'
import { CommentIcon } from '../icons.tsx'
import { PinIcon } from '../stock/pin.tsx'

export type SettingsPreviewId = FeatureId | SubSettingId | 'palette-editor' | 'tags-editor'

export interface SettingsPreviewProps {
  readonly id: SettingsPreviewId
  readonly draft: PluginSettings
  readonly label: string
  readonly t: Translate
  readonly muted?: boolean
}

type PreviewRowProps = {
  readonly title: string
  readonly accent?: PaletteEntry | undefined
  readonly folderColor?: boolean
  readonly titleColor?: boolean
  readonly indent?: number
  readonly active?: boolean
  readonly dim?: boolean
  readonly trailing?: ReactNode
}

function accentStyle(entry: PaletteEntry | undefined): CSSProperties {
  const color = entry ?? DEFAULT_PALETTE[0]!
  return { '--wvt-preview-light': color.light, '--wvt-preview-dark': color.dark } as CSSProperties
}

function FolderGlyph(): React.ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M1.8 5.2c0-.8.6-1.4 1.4-1.4h2.7c.4 0 .7.1 1 .4l.9.9h4.7c.8 0 1.4.6 1.4 1.4v4.9c0 .8-.6 1.4-1.4 1.4H3.2c-.8 0-1.4-.6-1.4-1.4V5.2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

function HeaderGlyphs(): React.ReactNode {
  return (
    <span className="wvt-preview-head-icons">
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="4" stroke="currentColor" strokeWidth="1.2" /><path d="m10 10 3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 5h10M5 8h6M4 11h8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
    </span>
  )
}

function PreviewRow(props: PreviewRowProps): React.ReactNode {
  const style = {
    ...accentStyle(props.accent),
    '--wvt-preview-indent': (props.indent ?? 0) + 'px',
  } as CSSProperties
  return (
    <div className={'wvt-preview-row' + (props.active ? ' is-active' : '') + (props.dim ? ' is-dim' : '')} style={style}>
      <span className={'wvt-preview-folder' + (props.folderColor ? ' wvt-preview-accent-glyph' : '')}><FolderGlyph /></span>
      <span className={'wvt-preview-row-title' + (props.titleColor ? ' wvt-preview-accent-title' : '')}>{props.title}</span>
      <span className="wvt-preview-row-spacer" />
      {props.trailing}
    </div>
  )
}

type PreviewSessionRowProps = {
  readonly title: string
  readonly indent?: number
  readonly active?: boolean
  readonly dim?: boolean
  readonly trailing?: ReactNode
}

function PreviewSessionRow(props: PreviewSessionRowProps): React.ReactNode {
  const style = { '--wvt-preview-indent': (props.indent ?? 18) + 'px' } as CSSProperties
  return (
    <div className={'wvt-preview-row wvt-preview-session-row' + (props.active ? ' is-active' : '') + (props.dim ? ' is-dim' : '')} style={style}>
      <span className="wvt-preview-session-glyph" aria-hidden="true" />
      <span className="wvt-preview-row-title">{props.title}</span>
      <span className="wvt-preview-row-spacer" />
      {props.trailing}
    </div>
  )
}

function StatusDot(props: { state: 'ongoing' | 'done' | 'warning' | 'error' }): React.ReactNode {
  return <span className="wvt-preview-dot" data-state={props.state} />
}

function PinBadge(props: { filled?: boolean }): React.ReactNode {
  return (
    <span className={'wvt-preview-icon' + (props.filled === false ? '' : ' wvt-preview-pin')}>
      <PinIcon filled={props.filled !== false} size={13} />
    </span>
  )
}

function CommentBadge(): React.ReactNode {
  return <span className="wvt-preview-icon"><CommentIcon /></span>
}

function TagBadge(props: { emoji: string }): React.ReactNode {
  return <span className="wvt-preview-emoji">{props.emoji}</span>
}

function Frame(props: {
  readonly id: SettingsPreviewId
  readonly label: string
  readonly t: Translate
  readonly accent: PaletteEntry
  readonly compact?: boolean
  readonly muted?: boolean
  readonly children: ReactNode
}): React.ReactNode {
  return (
    <div
      className={'wvt-preview' + (props.compact ? ' is-compact' : '') + (props.muted ? ' is-muted' : '')}
      data-wvt-preview={props.id}
      role="img"
      aria-label={props.t('settings.previewAria', { label: props.label })}
      style={accentStyle(props.accent)}
    >
      <div className="wvt-preview-panel">
        {props.compact ? null : (
          <div className="wvt-preview-head">
            <span className="wvt-preview-heading">{props.t('preview.heading')}</span>
            <HeaderGlyphs />
          </div>
        )}
        <div className="wvt-preview-body">{props.children}</div>
      </div>
    </div>
  )
}

function firstPalette(draft: PluginSettings, index: number): PaletteEntry {
  return draft.palette[index] ?? DEFAULT_PALETTE[index] ?? DEFAULT_PALETTE[0]!
}

function firstTag(draft: PluginSettings, index: number): string {
  return (draft.tagPalette[index] ?? DEFAULT_TAGS[index] ?? DEFAULT_TAGS[0])?.emoji ?? '🏷'
}

export function SettingsPreview(props: SettingsPreviewProps): React.ReactNode {
  const { id, draft, t } = props
  const first = firstPalette(draft, 0)
  const second = firstPalette(draft, 1)
  const third = firstPalette(draft, 2)
  const design = t('preview.row.design')
  const research = t('preview.row.research')
  const projects = t('preview.row.projects')
  const archived = t('preview.row.archived')
  const sessionPolish = t('preview.session.polish')
  const sessionReview = t('preview.session.review')
  const sessionPlan = t('preview.session.plan')
  const commentBadge = <CommentBadge />
  const compact = id === 'root-indicator' || id === 'subagent-activity' || id === 'color-glyph' || id === 'color-title' || id === 'comment-markdown'

  let body: ReactNode
  switch (id) {
    case 'pins':
      body = (
        <>
          <PreviewRow title={design} active trailing={<PinBadge />} />
          <PreviewSessionRow title={sessionPolish} />
          <PreviewRow title={research} />
          <PreviewSessionRow title={sessionReview} />
        </>
      )
      break
    case 'indicators':
      body = (
        <>
          <PreviewRow title={projects} active trailing={draft.featureRootIndicator ? <StatusDot state="ongoing" /> : null} />
          <PreviewSessionRow title={sessionPolish} trailing={<StatusDot state="ongoing" />} />
          <PreviewSessionRow title={sessionReview} trailing={<StatusDot state="done" />} />
          <PreviewRow title={design} trailing={<StatusDot state="warning" />} />
          <PreviewSessionRow title={sessionPlan} trailing={<StatusDot state="warning" />} />
        </>
      )
      break
    case 'folder-colors':
      body = (
        <>
          <PreviewRow title={design} accent={first} folderColor={draft.folderColorGlyph} titleColor={draft.folderColorTitle} active />
          <PreviewSessionRow title={sessionPolish} />
          <PreviewRow title={research} accent={second} folderColor={draft.folderColorGlyph} titleColor={draft.folderColorTitle} />
          <PreviewSessionRow title={sessionReview} />
        </>
      )
      break
    case 'tags':
      body = (
        <>
          <PreviewRow title={design} active trailing={<TagBadge emoji={firstTag(draft, 0)} />} />
          <PreviewSessionRow title={sessionPolish} />
          <PreviewRow title={research} trailing={<TagBadge emoji={firstTag(draft, 1)} />} />
          <PreviewSessionRow title={sessionReview} />
        </>
      )
      break
    case 'comments':
      body = (
        <>
          <PreviewRow title={design} active trailing={commentBadge} />
          <PreviewSessionRow title={sessionPolish} />
          <div className="wvt-preview-note"><strong>{t('note.title')}</strong><br />{t('preview.note.body')}</div>
        </>
      )
      break
    case 'archive-hiding':
      body = (
        <>
          <PreviewRow title={design} active />
          <PreviewSessionRow title={sessionPolish} />
          <PreviewRow title={archived} dim trailing={<span className="wvt-preview-pill">{t('preview.archived')}</span>} />
          <PreviewSessionRow title={sessionReview} dim />
        </>
      )
      break
    case 'root-indicator':
      body = (
        <>
          <PreviewRow title={projects} trailing={draft.featureRootIndicator ? <StatusDot state="ongoing" /> : null} />
          <PreviewSessionRow title={sessionPolish} />
          <PreviewRow title={design} trailing={<StatusDot state="warning" />} />
          <PreviewSessionRow title={sessionReview} />
        </>
      )
      break
    case 'subagent-activity':
      body = (
        <>
          <PreviewRow title={design} active trailing={<StatusDot state="ongoing" />} />
          <PreviewSessionRow title={sessionPolish} />
          {draft.featureSubagentActivity ? <div className="wvt-preview-subline"><StatusDot state="ongoing" />{t('status.subagents', { count: 2 })}</div> : null}
        </>
      )
      break
    case 'color-glyph':
      body = (
        <>
          <PreviewRow title={design} accent={first} folderColor={draft.folderColorGlyph} active />
          <PreviewSessionRow title={sessionPolish} />
        </>
      )
      break
    case 'color-title':
      body = (
        <>
          <PreviewRow title={design} accent={first} titleColor={draft.folderColorTitle} active />
          <PreviewSessionRow title={sessionPolish} />
        </>
      )
      break
    case 'comment-markdown':
      body = (
        <>
          <PreviewRow title={design} active trailing={commentBadge} />
          <PreviewSessionRow title={sessionPolish} />
          <div className="wvt-preview-note">
            {draft.commentMarkdown ? <><strong>{t('preview.note.title')}</strong> {t('preview.note.body')}</> : t('preview.note.raw')}
          </div>
        </>
      )
      break
    case 'palette-editor':
      body = (
        <>
          <PreviewRow title={design} accent={first} folderColor={draft.folderColorGlyph} titleColor={draft.folderColorTitle} active />
          <PreviewSessionRow title={sessionPolish} />
          <PreviewRow title={research} accent={second} folderColor={draft.folderColorGlyph} titleColor={draft.folderColorTitle} />
          <PreviewSessionRow title={sessionReview} />
          <PreviewRow title={projects} accent={third} folderColor={draft.folderColorGlyph} titleColor={draft.folderColorTitle} />
          <PreviewSessionRow title={sessionPlan} />
        </>
      )
      break
    case 'tags-editor':
      body = (
        <>
          <PreviewRow title={design} active trailing={<TagBadge emoji={firstTag(draft, 0)} />} />
          <PreviewSessionRow title={sessionPolish} />
          <PreviewRow title={research} trailing={<TagBadge emoji={firstTag(draft, 1)} />} />
          <PreviewSessionRow title={sessionReview} />
        </>
      )
      break
  }

  return (
    <Frame id={id} label={props.label} t={t} accent={first} compact={compact} muted={props.muted}>
      {body}
    </Frame>
  )
}
