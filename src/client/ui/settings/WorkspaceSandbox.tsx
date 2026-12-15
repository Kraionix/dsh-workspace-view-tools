/* Interactive synthetic Workspace preview for the settings page. */

import React, { useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type {
  Note,
  PaletteEntry,
  PluginSettings,
  Preferences,
  RowModel,
  SessionProjection,
  SessionRecord,
  StatusRecord,
  StatusState,
  TreeSnapshot,
  WorkspaceRecord,
} from '../../../shared/types.ts'
import { statusSummary, subagentLine } from '../../application/status-summary.ts'
import { sessionActivity } from '../../domain/activity.ts'
import { buildGraph } from '../../domain/graph.ts'
import { ROOT_ORDER_KEY } from '../../domain/pin-order.ts'
import { projectRows } from '../../domain/row-model.ts'
import { primaryState } from '../../domain/status-rollup.ts'
import { CommentsDialog } from '../CommentsDialog.tsx'
import { CommentIcon, PaletteIcon, Swatch, TagIcon } from '../icons.tsx'
import { CommentMarkdown } from '../markdown/CommentMarkdown.tsx'
import { MenuCard } from '../popovers/MenuCard.tsx'
import { StatusTree } from '../popovers/StatusTree.tsx'
import { StateDot } from '../stock/StateDot.tsx'
import { Button } from '../stock/Button.tsx'
import { PinIcon } from '../stock/pin.tsx'
import { Tooltip } from '../stock/Tooltip.tsx'
import { TagMenu } from '../TagMenu.tsx'

type SandboxSessionState = StatusState | 'idle'

interface SandboxNote {
  readonly text: string
  readonly updatedAt: number
}

interface SandboxSession {
  readonly id: string
  readonly titleKey: string
  readonly state: SandboxSessionState
  readonly subagents: number
  readonly archived: boolean
}

interface SandboxWorkspace {
  readonly id: string
  readonly titleKey: string
  readonly path: string
  readonly pinned: boolean
  readonly colorId?: string
  readonly tagId?: string
  readonly note?: SandboxNote
  readonly sessions: readonly SandboxSession[]
}

type SandboxOverlay =
  | { kind: 'status'; workspaceId: string; anchor: HTMLElement }
  | { kind: 'tag'; workspaceId: string; anchor: HTMLElement }
  | { kind: 'color'; workspaceId: string; anchor: HTMLElement }
  | { kind: 'note'; workspaceId: string }

const STATUS_CYCLE: readonly SandboxSessionState[] = ['ongoing', 'warning', 'done', 'error', 'idle']

function initialWorkspaces(): SandboxWorkspace[] {
  return [
    {
      id: 'ws-projects', titleKey: 'preview.row.projects', path: '/workspace/projects', pinned: false, sessions: [],
    },
    {
      id: 'ws-design', titleKey: 'preview.row.design', path: '/workspace/projects/design', pinned: false,
      colorId: 'indigo', tagId: 'focus', note: { text: '**Next review** Thursday at 14:00', updatedAt: 0 },
      sessions: [
        { id: 's-polish', titleKey: 'preview.session.polish', state: 'ongoing', subagents: 0, archived: false },
        { id: 's-review', titleKey: 'preview.session.review', state: 'idle', subagents: 2, archived: false },
      ],
    },
    {
      id: 'ws-research', titleKey: 'preview.row.research', path: '/workspace/projects/research', pinned: true,
      colorId: 'teal', tagId: 'research',
      sessions: [
        { id: 's-plan', titleKey: 'preview.session.plan', state: 'warning', subagents: 0, archived: false },
        { id: 's-interviews', titleKey: 'preview.session.interviews', state: 'done', subagents: 0, archived: false },
      ],
    },
    {
      id: 'ws-website', titleKey: 'preview.row.website', path: '/workspace/projects/website', pinned: false,
      colorId: 'violet', tagId: 'design',
      sessions: [
        { id: 's-landing', titleKey: 'preview.session.landing', state: 'ongoing', subagents: 0, archived: false },
        { id: 's-accessibility', titleKey: 'preview.session.accessibility', state: 'error', subagents: 0, archived: false },
      ],
    },
    {
      id: 'ws-mobile', titleKey: 'preview.row.mobile', path: '/workspace/projects/mobile', pinned: false,
      colorId: 'cyan', tagId: 'build',
      sessions: [
        { id: 's-navigation', titleKey: 'preview.session.navigation', state: 'done', subagents: 0, archived: false },
      ],
    },
    {
      id: 'ws-docs', titleKey: 'preview.row.docs', path: '/workspace/projects/docs', pinned: false,
      colorId: 'slate', tagId: 'longterm',
      sessions: [
        { id: 's-api-guide', titleKey: 'preview.session.apiGuide', state: 'done', subagents: 0, archived: false },
      ],
    },
    {
      id: 'ws-lab', titleKey: 'preview.row.lab', path: '/workspace/lab', pinned: false,
      colorId: 'rose', tagId: 'experiment',
      sessions: [
        { id: 's-benchmark', titleKey: 'preview.session.benchmark', state: 'ongoing', subagents: 0, archived: false },
        { id: 's-spike', titleKey: 'preview.session.spike', state: 'done', subagents: 0, archived: false },
      ],
    },
    {
      id: 'ws-old', titleKey: 'preview.row.archived', path: '/workspace/old-prototype', pinned: false,
      sessions: [
        { id: 's-prototype', titleKey: 'preview.session.prototype', state: 'done', subagents: 0, archived: true },
      ],
    },
  ]
}

function statusRecord(state: SandboxSessionState): StatusRecord | undefined {
  switch (state) {
    case 'ongoing': return { running: true }
    case 'warning': return { pendingInteraction: { kind: 'approval' } }
    case 'done': return { completionUnread: true }
    case 'error': return { completionUnread: true, completionFailed: true }
    case 'idle': return undefined
  }
}

function allFeaturesOff(settings: PluginSettings): PluginSettings {
  return {
    ...settings,
    featurePins: false,
    featureArchiveHiding: false,
    featureIndicators: false,
    featureRootIndicator: false,
    featureSubagentActivity: false,
    featureFolderColors: false,
    folderColorGlyph: false,
    folderColorTitle: false,
    featureTags: false,
    featureComments: false,
    commentMarkdown: false,
  }
}

function buildTree(workspaces: readonly SandboxWorkspace[], t: Translate, showArchived: boolean): TreeSnapshot {
  const sessions = new Map<string, SessionRecord>()
  const statuses = new Map<string, StatusRecord>()
  const projections = new Map<string, SessionProjection>()
  const archivedSessionIds = new Set<string>()
  for (const workspace of workspaces) {
    for (const session of workspace.sessions) {
      sessions.set(session.id, { id: session.id, title: t(session.titleKey), running: session.state === 'ongoing' })
      const status = statusRecord(session.state)
      if (status !== undefined) statuses.set(session.id, status)
      if (session.archived) archivedSessionIds.add(session.id)
      if (session.subagents > 0) {
        const agentIds = Array.from({ length: session.subagents }, (_, index) => `${session.id}:sub:${index + 1}`)
        for (const agentId of agentIds) {
          sessions.set(agentId, { id: agentId, origin: 'subagent', running: true })
          statuses.set(agentId, { running: true })
        }
        projections.set(session.id, { subagentIds: agentIds })
      }
    }
  }
  return {
    workspaces: workspaces.map(workspace => ({
      workspaceId: workspace.id,
      title: t(workspace.titleKey),
      path: workspace.path,
      sessionIds: workspace.sessions.map(session => session.id),
    })),
    sessions,
    statuses,
    projectionsBySession: projections,
    archivedSessionIds,
    view: { groupBy: 'workspace-tree', archivedFilter: showArchived ? 'show' : 'default' },
  }
}

function buildPreferences(workspaces: readonly SandboxWorkspace[]): Preferences {
  const colors: Record<string, string> = {}
  const tags: Record<string, string> = {}
  const notes: Record<string, Note> = {}
  const pins: string[] = []
  for (const workspace of workspaces) {
    if (workspace.pinned) pins.push(workspace.id)
    if (workspace.colorId !== undefined) colors[workspace.id] = workspace.colorId
    if (workspace.tagId !== undefined) tags[workspace.id] = workspace.tagId
    if (workspace.note !== undefined) notes[workspace.id] = { text: workspace.note.text, updatedAt: workspace.note.updatedAt }
  }
  return { pins, colors, tags, notes }
}

function accentStyle(entry: PaletteEntry | undefined): CSSProperties {
  if (entry === undefined) return {}
  return { '--wvt-sandbox-light': entry.light, '--wvt-sandbox-dark': entry.dark } as CSSProperties
}

function commentButtonId(workspaceId: string): string {
  return 'wvt-sandbox-comment-' + workspaceId
}

function FolderGlyph(): ReactNode {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M1.8 5.2c0-.8.6-1.4 1.4-1.4h2.7c.4 0 .7.1 1 .4l.9.9h4.7c.8 0 1.4.6 1.4 1.4v4.9c0 .8-.6 1.4-1.4 1.4H3.2c-.8 0-1.4-.6-1.4-1.4V5.2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

function HeaderGlyphs(): ReactNode {
  return (
    <span className="wvt-sandbox-head-icons">
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="4" stroke="currentColor" strokeWidth="1.2" /><path d="m10 10 3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 5h10M5 8h6M4 11h8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
    </span>
  )
}

function ArchiveIcon(): ReactNode {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.5 4.5h11v2h-11zM3.5 6.5v5.5c0 .6.4 1 1 1h7c.6 0 1-.4 1-1V6.5M6.5 9h3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

function CheckGlyph(): ReactNode {
  return (
    <svg className="wvt-tag-option-check" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="m2.8 7.3 2.8 2.8 5.6-6.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ColorMenu(props: {
  readonly row: RowModel
  readonly palette: readonly PaletteEntry[]
  readonly t: Translate
  onClose(): void
  onSave(colorId: string | undefined): void
}): ReactNode {
  const { row, palette, t, onClose, onSave } = props
  const choose = (colorId: string | undefined): void => { onSave(colorId); onClose() }
  return (
    <div className="wvt-tag-list">
      <button
        type="button"
        role="menuitemradio"
        aria-checked={row.colorId === undefined}
        className="wvt-tag-option"
        onClick={() => choose(undefined)}
      >
        <span className="wvt-tag-option-icon" aria-hidden="true"><PaletteIcon /></span>
        <span className="wvt-tag-option-label">{t('menu.colorNone')}</span>
        {row.colorId === undefined ? <CheckGlyph /> : null}
      </button>
      {palette.length > 0 ? <div className="wvt-tag-separator" role="separator" /> : null}
      {palette.map(entry => (
        <button
          key={entry.id}
          type="button"
          role="menuitemradio"
          aria-checked={row.colorId === entry.id}
          className="wvt-tag-option"
          onClick={() => choose(entry.id)}
        >
          <span className="wvt-tag-option-icon" aria-hidden="true"><Swatch light={entry.light} dark={entry.dark} /></span>
          <span className="wvt-tag-option-label">{entry.label}</span>
          {row.colorId === entry.id ? <CheckGlyph /> : null}
        </button>
      ))}
    </div>
  )
}

export function WorkspaceSandbox(props: { readonly draft: PluginSettings; readonly t: Translate }): ReactNode {
  const { draft, t } = props
  const [workspaces, setWorkspaces] = useState<SandboxWorkspace[]>(() => initialWorkspaces())
  const [disabledAll, setDisabledAll] = useState(false)
  const [showArchived, setShowArchived] = useState(true)
  const [selectedId, setSelectedId] = useState<string | undefined>()
  const [overlay, setOverlay] = useState<SandboxOverlay | undefined>()

  const effectiveSettings = disabledAll ? allFeaturesOff(draft) : draft
  const tree = buildTree(workspaces, t, showArchived)
  const graph = buildGraph(tree.workspaces)
  const preferences = buildPreferences(workspaces)
  const projection = projectRows({ tree, preferences, settings: effectiveSettings, active: true })

  const closeOverlay = (): void => { setOverlay(undefined) }
  const patchWorkspace = (id: string, patch: Partial<SandboxWorkspace>): void => {
    setWorkspaces(current => current.map(workspace => workspace.id === id ? { ...workspace, ...patch } : workspace))
  }
  const patchSession = (workspaceId: string, sessionId: string, patch: Partial<SandboxSession>): void => {
    setWorkspaces(current => current.map(workspace => workspace.id !== workspaceId
      ? workspace
      : { ...workspace, sessions: workspace.sessions.map(session => session.id === sessionId ? { ...session, ...patch } : session) }))
  }
  const togglePin = (workspace: SandboxWorkspace): void => { patchWorkspace(workspace.id, { pinned: !workspace.pinned }) }
  const cycleState = (workspaceId: string, session: SandboxSession): void => {
    const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(session.state) + 1) % STATUS_CYCLE.length] ?? 'idle'
    patchSession(workspaceId, session.id, { state: next })
  }
  const toggleArchived = (workspaceId: string, session: SandboxSession): void => {
    patchSession(workspaceId, session.id, { archived: !session.archived })
  }
  const resetDemo = (): void => {
    setWorkspaces(initialWorkspaces())
    setDisabledAll(false)
    setShowArchived(true)
    setSelectedId(undefined)
    setOverlay(undefined)
  }
  const toggleDisabledAll = (): void => {
    setDisabledAll(current => !current)
    setOverlay(undefined)
  }

  function renderSession(workspace: SandboxWorkspace, row: RowModel, session: SandboxSession): ReactNode {
    const archivedMarked = effectiveSettings.featureArchiveHiding && session.archived
    const selected = selectedId === session.id
    const title = t(session.titleKey)
    const displayState = sessionActivity(
      statusRecord(session.state),
      session.state === 'ongoing',
      session.subagents,
      effectiveSettings.featureSubagentActivity,
    ).state ?? 'idle'
    const dim = archivedMarked ? ' is-dim' : ''
    const classes = 'wvt-sandbox-row wvt-sandbox-session-row' + (selected ? ' is-active' : '') + dim
    const style = { '--wvt-sandbox-indent': (row.depth * 14 + 10) + 'px' } as CSSProperties
    const cycleLabel = t('settings.sandboxCycleStatus', { title })
    return (
      <div
        key={session.id}
        className={classes}
        style={style}
        data-wvt-sandbox-session={session.id}
        data-state={displayState}
        onClick={() => setSelectedId(session.id)}
      >
        {effectiveSettings.featureIndicators
          ? (
              <Tooltip label={cycleLabel}>
                <button
                  type="button"
                  className="wvt-sandbox-session-status"
                  data-wvt-sandbox-session-status
                  data-state={displayState}
                  aria-label={cycleLabel}
                  onClick={(event) => { event.preventDefault(); event.stopPropagation(); cycleState(workspace.id, session) }}
                >
                  {displayState === 'idle' ? <span className="wvt-sandbox-session-glyph" aria-hidden="true" /> : <StateDot state={displayState} size={displayState === 'ongoing' ? 12 : 8} />}
                </button>
              </Tooltip>
            )
          : <span className="wvt-sandbox-session-glyph" aria-hidden="true" />}
        <span className="wvt-sandbox-title">{title}</span>
        <span className="wvt-sandbox-spacer" />
        {archivedMarked ? <span className="wvt-sandbox-pill" data-wvt-sandbox-archived>{t('preview.archived')}</span> : null}
        {effectiveSettings.featureArchiveHiding
          ? (
              <Tooltip label={session.archived ? t('settings.sandboxRestore') : t('settings.sandboxArchive')}>
                <button
                  type="button"
                  className={'wvt-sandbox-iconbtn' + (session.archived ? ' is-on' : ' is-subtle')}
                  data-wvt-sandbox-archive
                  aria-label={session.archived ? t('settings.sandboxRestore') : t('settings.sandboxArchive')}
                  onClick={(event) => { event.preventDefault(); event.stopPropagation(); toggleArchived(workspace.id, session) }}
                >
                  <ArchiveIcon />
                </button>
              </Tooltip>
            )
          : null}
      </div>
    )
  }

  function renderWorkspace(workspace: WorkspaceRecord): ReactNode {
    const row = projection.rows.get(workspace.workspaceId)
    if (row === undefined || row.hidden) return null
    const source = workspaces.find(entry => entry.id === workspace.workspaceId)
    if (source === undefined) return null
    const paletteEntry = row.colorId === undefined ? undefined : draft.palette.find(entry => entry.id === row.colorId)
    const tag = row.tagId === undefined ? undefined : draft.tagPalette.find(entry => entry.id === row.tagId)
    const status = row.status === undefined ? undefined : primaryState(row.status.counts)
    const selected = selectedId === row.id
    const style = {
      ...accentStyle(paletteEntry),
      '--wvt-sandbox-indent': (row.depth * 14) + 'px',
    } as CSSProperties
    const classes = 'wvt-sandbox-row wvt-sandbox-workspace-row' + (selected ? ' is-active' : '') + (row.dim ? ' is-dim' : '')
    const statusDescription = row.status === undefined ? '' : t('row.status', { summary: statusSummary(t, row.status.counts, row.status.subagentCount) })
    const tagLabel = tag === undefined ? t('row.tagAdd') : t('row.tagChange', { label: tag.label })
    const children = graph.children.get(workspace.workspaceId) ?? []
    const childOrder = projection.order.get(workspace.workspaceId) ?? children.map(child => child.workspaceId)
    const orderedChildren = childOrder
      .map(id => graph.byId.get(id))
      .filter((child): child is WorkspaceRecord => child !== undefined)
    const visibleSessions = source.sessions.filter(session => showArchived || !session.archived)
    const commentId = commentButtonId(row.id)
    return (
      <React.Fragment key={workspace.workspaceId}>
        <div
          className={classes}
          style={style}
          data-wvt-sandbox-workspace={workspace.workspaceId}
          onClick={() => setSelectedId(row.id)}
        >
          <span className={'wvt-sandbox-folder' + (paletteEntry !== undefined && row.colorGlyph ? ' wvt-sandbox-accent-glyph' : '')}>
            <FolderGlyph />
          </span>
          <span className={'wvt-sandbox-title' + (paletteEntry !== undefined && row.colorTitle ? ' wvt-sandbox-accent-title' : '')}>{row.title}</span>
          <span className="wvt-sandbox-spacer" />
          {effectiveSettings.featureIndicators && status !== undefined && row.status !== undefined
            ? (
                <Tooltip label={statusDescription}>
                  <button
                    type="button"
                    className="wvt-status wvt-sandbox-status"
                    data-wvt-sandbox-status
                    data-state={status}
                    aria-label={statusDescription}
                    onClick={(event) => { event.preventDefault(); event.stopPropagation(); setOverlay({ kind: 'status', workspaceId: row.id, anchor: event.currentTarget }) }}
                  >
                    <StateDot state={status} />
                  </button>
                </Tooltip>
              )
            : null}
          {effectiveSettings.featureTags
            ? (
                <Tooltip label={tagLabel}>
                  <button
                    type="button"
                    className={'wvt-tag-action wvt-sandbox-tag' + (tag === undefined ? ' is-subtle' : '')}
                    data-wvt-sandbox-tag
                    aria-label={tagLabel}
                    aria-haspopup="menu"
                    onClick={(event) => { event.preventDefault(); event.stopPropagation(); setOverlay({ kind: 'tag', workspaceId: row.id, anchor: event.currentTarget }) }}
                  >
                    {tag === undefined ? <TagIcon /> : tag.emoji}
                  </button>
                </Tooltip>
              )
            : null}
          {effectiveSettings.featureComments
            ? (
                <Tooltip label={t('row.comment')}>
                  <button
                    type="button"
                    id={commentId}
                    className={'wvt-icon-button wvt-comment-action wvt-sandbox-comment' + (row.note === undefined ? ' is-subtle' : ' is-on')}
                    data-wvt-sandbox-comment
                    aria-label={t('row.comment')}
                    onClick={(event) => { event.preventDefault(); event.stopPropagation(); setOverlay({ kind: 'note', workspaceId: row.id }) }}
                  >
                    <CommentIcon />
                  </button>
                </Tooltip>
              )
            : null}
          {effectiveSettings.featurePins
            ? (
                <Tooltip label={row.pinned ? t('menu.unpin') : t('menu.pin')}>
                  <button
                    type="button"
                    className={'wvt-icon-button wvt-sandbox-pin' + (row.pinned ? ' is-on' : ' is-subtle')}
                    data-wvt-sandbox-pin
                    aria-label={row.pinned ? t('menu.unpin') : t('menu.pin')}
                    aria-pressed={row.pinned}
                    onClick={(event) => { event.preventDefault(); event.stopPropagation(); togglePin(source) }}
                  >
                    <PinIcon filled={row.pinned} />
                  </button>
                </Tooltip>
              )
            : null}
          {effectiveSettings.featureFolderColors
            ? (
                <Tooltip label={t('menu.color')}>
                  <button
                    type="button"
                    className={'wvt-sandbox-iconbtn wvt-sandbox-color' + (paletteEntry === undefined ? ' is-subtle' : '')}
                    data-wvt-sandbox-color
                    aria-label={t('menu.color')}
                    aria-haspopup="menu"
                    onClick={(event) => { event.preventDefault(); event.stopPropagation(); setOverlay({ kind: 'color', workspaceId: row.id, anchor: event.currentTarget }) }}
                  >
                    {paletteEntry === undefined ? <PaletteIcon /> : <span className="wvt-sandbox-swatch" aria-hidden="true" />}
                  </button>
                </Tooltip>
              )
            : null}
        </div>
        {row.status !== undefined && row.status.subagentCount > 0
          ? (
              <div className="wvt-sandbox-sublabel" style={style}>
                {subagentLine(t, row.status.subagentCount).label}
              </div>
            )
          : null}
        {row.note !== undefined
          ? (
              <div className="wvt-sandbox-note" style={{ marginLeft: 26 + row.depth * 14 }} data-wvt-sandbox-note>
                {draft.commentMarkdown ? <CommentMarkdown text={row.note.text} /> : row.note.text}
              </div>
            )
          : null}
        {visibleSessions.map(session => renderSession(source, row, session))}
        {orderedChildren.map(child => renderWorkspace(child))}
      </React.Fragment>
    )
  }

  const rootOrder = projection.order.get(ROOT_ORDER_KEY) ?? graph.roots.map(workspace => workspace.workspaceId)
  const roots = rootOrder
    .map(id => graph.byId.get(id))
    .filter((workspace): workspace is WorkspaceRecord => workspace !== undefined)

  function renderOverlay(): ReactNode {
    if (overlay === undefined) return null
    const row = projection.rows.get(overlay.workspaceId)
    if (row === undefined) return null
    if (overlay.kind === 'status') {
      if (row.status === undefined) return null
      return (
        <MenuCard
          anchor={overlay.anchor}
          width={340}
          role="dialog"
          ariaLabel={t('status.details')}
          className="wvt-popover-status"
          onClose={closeOverlay}
        >
          <StatusTree
            root={row}
            rows={projection.rows}
            t={t}
            focusWorkspace={(id) => { closeOverlay(); setSelectedId(id) }}
            openSession={(id) => { closeOverlay(); setSelectedId(id) }}
          />
        </MenuCard>
      )
    }
    if (overlay.kind === 'tag') {
      if (!effectiveSettings.featureTags) return null
      return (
        <MenuCard
          anchor={overlay.anchor}
          gap={4}
          role="menu"
          ariaLabel={t('tag.select')}
          className="wvt-popover-tag"
          onClose={closeOverlay}
        >
          <TagMenu
            row={row}
            tags={draft.tagPalette}
            t={t}
            onClose={closeOverlay}
            onSave={tagId => patchWorkspace(row.id, { tagId })}
          />
        </MenuCard>
      )
    }
    if (overlay.kind === 'color') {
      if (!effectiveSettings.featureFolderColors) return null
      return (
        <MenuCard
          anchor={overlay.anchor}
          gap={4}
          role="menu"
          ariaLabel={t('menu.color')}
          className="wvt-popover-tag"
          onClose={closeOverlay}
        >
          <ColorMenu
            row={row}
            palette={draft.palette}
            t={t}
            onClose={closeOverlay}
            onSave={colorId => patchWorkspace(row.id, { colorId })}
          />
        </MenuCard>
      )
    }
    if (!effectiveSettings.featureComments) return null
    return (
      <CommentsDialog
        row={row}
        t={t}
        markdown={draft.commentMarkdown}
        returnFocusSelector={'#' + commentButtonId(row.id)}
        onClose={closeOverlay}
        onSave={text => patchWorkspace(row.id, { note: { text, updatedAt: Date.now() } })}
        onDelete={() => patchWorkspace(row.id, { note: undefined })}
      />
    )
  }

  return (
    <div className="wvt-sandbox" data-wvt-sandbox data-disabled={disabledAll ? 'true' : 'false'}>
      <div className="wvt-sandbox-toolbar">
        <span className="wvt-sandbox-hint">{t('settings.sandboxHint')}</span>
        <span className="wvt-spacer" />
        <Button
          size="sm"
          variant={disabledAll ? 'primary' : 'outline'}
          aria-pressed={disabledAll}
          data-wvt-sandbox-disable
          onClick={toggleDisabledAll}
        >
          {disabledAll ? t('settings.sandboxEnable') : t('settings.sandboxDisable')}
        </Button>
        <Button size="sm" variant="ghost" data-wvt-sandbox-reset onClick={resetDemo}>{t('settings.sandboxReset')}</Button>
      </div>
      {disabledAll ? <div className="wvt-sandbox-disabled-hint" role="status">{t('settings.sandboxDisabledHint')}</div> : null}
      <div className="wvt-sandbox-stage">
        <div className="wvt-sandbox-panel" role="region" aria-label={t('settings.sandboxAria')}>
          <div className="wvt-sandbox-head">
            <span className="wvt-sandbox-heading">{t('preview.heading')}</span>
            <HeaderGlyphs />
          </div>
          <div className="wvt-sandbox-body">{roots.map(workspace => renderWorkspace(workspace))}</div>
        </div>
      </div>
      <div className="wvt-sandbox-footer">
        <button
          type="button"
          className="wvt-sandbox-chip"
          aria-pressed={showArchived}
          data-wvt-sandbox-show-archived
          onClick={() => setShowArchived(current => !current)}
        >
          {showArchived ? t('settings.sandboxHideArchived') : t('settings.sandboxShowArchived')}
        </button>
        <span className="wvt-sandbox-tip">{t('settings.sandboxTip')}</span>
      </div>
      {overlay === undefined ? null : renderOverlay()}
    </div>
  )
}
