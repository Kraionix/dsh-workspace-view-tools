/** Canonical synthetic Workspace view shared by every settings preview surface.
 * The row/tree shell mirrors the shipped DSH 0.3.0-rc.2 sidebar geometry and
 * speaks the production plugin DOM contract; plugin widgets come from the
 * same row-widget components used by the production hosts. */

import React, { useMemo, type CSSProperties } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings, RowModel, StatusState, WorkspaceRecord } from '../../../shared/types.ts'
import { LIST_ORDER_KEY, ROOT_ORDER_KEY } from '../../domain/pin-order.ts'
import { buildGraph } from '../../domain/graph.ts'
import { viewPolicy } from '../../domain/view-policy.ts'
import { runningSubagentCount, sessionActivity } from '../../domain/activity.ts'
import type { FeatureActions } from '../../application/actions.ts'
import type { PreviewModel, PreviewSession } from '../../application/preview-model.ts'
import { CommentCard } from '../CommentCard.tsx'
import { StateDot } from '../stock/StateDot.tsx'
import {
  ChevronRightIcon, FolderCloseIcon, FolderOpenIcon, MoreIcon, ProjectAddIcon, SearchIcon, SlidersIcon,
} from '../stock/workspace-icons.tsx'
import { WORKSPACE_VIEW_METRICS as M } from './metrics.ts'
import { RowActionWidgets, RowRestingWidgets } from './row-widgets.tsx'
import { FolderIconGlyph } from '../FolderIconGlyph.tsx'

export interface WorkspacePreviewProps {
  readonly model: PreviewModel
  readonly settings: PluginSettings
  readonly t: Translate
  readonly actions: FeatureActions
  readonly selectedId?: string
  readonly onSelectRow?: (id: string) => void
  readonly interactive?: boolean
  readonly showHeader?: boolean
  readonly className?: string
  readonly commentPreview?: boolean
  readonly menuEnabled?: boolean
  readonly menuOpenId?: string
  readonly onOpenMenu?: (workspaceId: string, anchor: HTMLElement) => void
  /** Show the row actions permanently in still settings previews. */
  readonly previewActions?: boolean
  /** Interactive preview only: open the stock-style sidebar view/filter menu. */
  readonly onOpenViewOptions?: (anchor: HTMLElement) => void
  readonly viewOptionsOpen?: boolean
  readonly viewOptionsLabel?: string
  readonly collapsedIds?: ReadonlySet<string>
  readonly onToggleCollapse?: (workspaceId: string) => void
}

const METRICS_STYLE = {
  '--wvt-wp-row-height': `${M.rowHeight}px`,
  '--wvt-wp-title-size': `${M.titleSize}px`,
  '--wvt-wp-title-line': `${M.titleLine}px`,
  '--wvt-wp-leading-width': `${M.leadingWidth}px`,
  '--wvt-wp-leading-height': `${M.leadingHeight}px`,
  '--wvt-wp-row-gap': `${M.rowGap}px`,
  '--wvt-wp-group-gap': `${M.groupGap}px`,
  '--wvt-wp-row-padding': `${M.rowPadding}px`,
  '--wvt-wp-label-gap': `${M.labelGap}px`,
  '--wvt-wp-paint-inset': `${M.paintInset}px`,
  '--wvt-wp-indent-step': `${M.indent}px`,
  '--wvt-wp-header-height': `${M.headerHeight}px`,
  '--wvt-wp-header-label-size': `${M.headerLabelSize}px`,
  '--wvt-wp-header-label-line': `${M.headerLabelLine}px`,
  '--wvt-wp-header-button': `${M.headerButton}px`,
  '--wvt-wp-panel-padding-block': `${M.panelPaddingBlock}px`,
  '--wvt-wp-panel-padding-inline': `${M.panelPaddingInline}px`,
  '--wvt-wp-panel-width': `${M.panelWidth}px`,
} as CSSProperties

function sessionState(model: PreviewModel, session: PreviewSession): StatusState | 'idle' {
  const status = model.tree.statuses.get(session.id)
  const subagents = runningSubagentCount(model.tree, session.id)
  return sessionActivity(status, session.state === 'ongoing', subagents, true).state ?? 'idle'
}

export function WorkspacePreview(props: WorkspacePreviewProps): React.ReactNode {
  const { model, settings, t, actions, selectedId, onSelectRow, interactive = false, showHeader = true } = props
  const graph = useMemo(() => buildGraph(model.tree.workspaces), [model.tree.workspaces])
  const fixtureById = useMemo(() => new Map(model.fixture.workspaces.map(workspace => [workspace.id, workspace])), [model.fixture.workspaces])
  const archivedFilter = model.tree.view.archivedFilter

  const policy = viewPolicy(model.tree.view.groupBy)

  function renderSession(workspace: WorkspaceRecord, row: RowModel, session: PreviewSession): React.ReactNode {
    const visible = archivedFilter === 'show' || archivedFilter === 'only' ? true : !session.archived
    if (!visible) return null
    if (archivedFilter === 'only' && !session.archived) return null
    const state = sessionState(model, session)
    const selected = selectedId === `session:${session.id}`
    const style = { '--wvt-wp-indent': `${row.depth * M.indent}px` } as CSSProperties
    return (
      <div
        key={session.id}
        className={'wvt-wp-row wvt-wp-session-row' + (selected ? ' is-selected' : '') + (session.archived ? ' is-archived' : '')}
        style={style}
        data-row-key={`session:${session.id}`}
        data-wvt-session={session.id}
        data-state={state}
        role="treeitem"
        aria-selected={selected}
        tabIndex={0}
        onClick={() => onSelectRow?.(`session:${session.id}`)}
      >
        <span className="wvt-wp-session-slot" aria-hidden="true">
          {state === 'idle' ? null : <StateDot state={state} />}
        </span>
        <span className="wvt-wp-session-title">{session.title}</span>
        <span className="wvt-wp-session-rest">{model.sessionTimes.get(session.id) ?? session.time}</span>
      </div>
    )
  }

  function renderWorkspace(workspace: WorkspaceRecord): React.ReactNode {
    const row = model.projection.rows.get(workspace.workspaceId)
    if (row === undefined || row.hidden) return null
    const source = fixtureById.get(workspace.workspaceId)
    if (source === undefined) return null
    const children = graph.children.get(workspace.workspaceId) ?? []
    const childOrder = model.projection.order.get(workspace.workspaceId) ?? children.map(child => child.workspaceId)
    const orderedChildren = childOrder
      .map(id => graph.byId.get(id))
      .filter((child): child is WorkspaceRecord => child !== undefined)
    const selected = selectedId === row.id
    const menuOpen = props.menuOpenId === row.id
    const collapsed = props.collapsedIds?.has(workspace.workspaceId) === true
    const collapsible = props.onToggleCollapse !== undefined
    const hasMenu = interactive && props.menuEnabled !== false && props.onOpenMenu !== undefined
    const previewActions = props.previewActions === true
    const hasRowActions = hasMenu || previewActions
    const style = {
      '--wvt-wp-indent': `${row.depth * M.indent}px`,
    } as CSSProperties
    const classes = 'wvt-wp-row wvt-wp-project-row'
      + (selected ? ' is-selected' : '')
      + (menuOpen ? ' is-menu-open' : '')
      + (hasRowActions ? ' wvt-wp-has-actions' : '')
      + (previewActions ? ' wvt-wp-preview-actions' : '')
      + (row.dim ? ' wvt-dim' : '')
    return (
      <div className="wvt-wp-group" key={workspace.workspaceId} data-wvt-workspace={workspace.workspaceId}>
        <div
          className={classes}
          style={style}
          data-row-key={`workspace:${workspace.workspaceId}`}
          data-wvt-row=""
          data-wvt-color={row.colorId}
          data-wvt-color-glyph={row.colorId !== undefined && row.iconColor === true ? '' : undefined}
          data-wvt-color-title={row.colorId !== undefined && row.colorTitle === true ? '' : undefined}
          data-wvt-icon={row.iconKey !== undefined ? '' : undefined}
          data-wvt-icon-color={row.iconKey !== undefined && row.colorId !== undefined && row.iconColor === true ? '' : undefined}
          role="treeitem"
          aria-expanded={!collapsed}
          aria-selected={selected}
          tabIndex={0}
          onClick={() => onSelectRow?.(row.id)}
        >
          <button
            type="button"
            className="wvt-wp-toggle"
            data-wvt-collapse={workspace.workspaceId}
            aria-label={t(collapsed ? 'preview.expand' : 'preview.collapse', { title: row.title })}
            aria-expanded={!collapsed}
            tabIndex={collapsible ? 0 : -1}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              props.onToggleCollapse?.(workspace.workspaceId)
            }}
          >
            <span
              className={'wvt-wp-slot wvt-wp-folder' + (selected ? ' is-active' : '')}
              aria-hidden="true"
              style={row.colorId !== undefined && row.iconColor === true
                ? { color: 'var(--wvt-accent)' }
                : undefined}
            >
              {settings.featureFolderIcons && row.iconKey !== undefined
                ? <FolderIconGlyph icon={row.iconKey} />
                : collapsed ? <FolderCloseIcon /> : <FolderOpenIcon />}
            </span>
            <span className="wvt-wp-slot wvt-wp-chevron" aria-hidden="true">
              <ChevronRightIcon />
            </span>
          </button>
          <span className="wvt-wp-projectText">
            <span className="wvt-wp-title">{row.title}</span>
          </span>
          <span className="wvt-resting" data-wvt-resting>
            <RowRestingWidgets row={row} settings={settings} t={t} actions={actions} />
          </span>
          {hasRowActions
            ? (
                <span className="wvt-wp-rowActions">
                  {hasMenu
                    ? (
                        <button
                          type="button"
                          className="wvt-wp-menu-button"
                          data-wvt-workspace-menu={row.id}
                          aria-label={t('preview.actions')}
                          aria-haspopup="menu"
                          onClick={(event) => {
                            event.preventDefault()
                            event.stopPropagation()
                            props.onOpenMenu?.(row.id, event.currentTarget)
                          }}
                        >
                          <MoreIcon size={14} />
                        </button>
                      )
                    : null}
                  <span className="wvt-actions" data-wvt-actions>
                    <RowActionWidgets row={row} settings={settings} t={t} actions={actions} />
                  </span>
                </span>
              )
            : null}
        </div>
        {collapsed
          ? null
          : (
              <>
                {props.commentPreview === true && row.note !== undefined
                  ? (
                      <div
                        className={'wvt-wp-comment-preview is-' + settings.commentDisplay}
                        style={style}
                        data-wvt-preview-comment={settings.commentDisplay}
                      >
                        <CommentCard
                          row={row}
                          t={t}
                          markdown={settings.commentMarkdown}
                          variant={settings.commentDisplay === 'dialog' ? 'dialog' : 'popover'}
                          preview
                        />
                      </div>
                    )
                  : null}
                {policy.nest && orderedChildren.length > 0
                  ? <div role="group">{orderedChildren.map(child => renderWorkspace(child))}</div>
                  : null}
                {source.sessions.map(session => renderSession(workspace, row, session))}
              </>
            )}
      </div>
    )
  }

  const rootOrder = model.projection.order.get(ROOT_ORDER_KEY) ?? graph.roots.map(workspace => workspace.workspaceId)
  const roots = rootOrder
    .map(id => graph.byId.get(id))
    .filter((workspace): workspace is WorkspaceRecord => workspace !== undefined)

  const listOrder = model.projection.order.get(LIST_ORDER_KEY) ?? graph.items.map(workspace => workspace.workspaceId)
  const listWorkspaces = listOrder
    .map(id => graph.byId.get(id))
    .filter((workspace): workspace is WorkspaceRecord => workspace !== undefined)

  const flat = model.tree.view.groupBy === 'flat'
  const flatSessions = model.fixture.workspaces.flatMap(workspace => workspace.sessions.map(session => ({ workspace, session })))
    .filter(({ session }) => archivedFilter === 'show'
      ? true
      : archivedFilter === 'only'
        ? session.archived
        : !session.archived)

  return (
    <div className={'wvt-wp' + (props.className === undefined ? '' : ' ' + props.className)} style={METRICS_STYLE} data-wvt-preview-host data-wvt-preview-view={model.viewMode}>
      {showHeader
        ? (
            <div className="wvt-wp-header" data-wvt-preview-header>
              <span className="wvt-wp-heading">{t(flat ? 'preview.headingSessions' : 'preview.heading')}</span>
              <span className="wvt-wp-head-actions">
                <span className="wvt-wp-head-button" aria-hidden="true"><SearchIcon size={14} /></span>
                {props.onOpenViewOptions === undefined
                  ? <span className="wvt-wp-head-button" aria-hidden="true"><SlidersIcon size={16} /></span>
                  : (
                      <button
                        type="button"
                        className="wvt-wp-head-button wvt-wp-head-button-action"
                        data-wvt-preview-options-button
                        aria-label={props.viewOptionsLabel ?? t('preview.view')}
                        aria-haspopup="menu"
                        aria-expanded={props.viewOptionsOpen === true}
                        onClick={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          props.onOpenViewOptions?.(event.currentTarget)
                        }}
                      >
                        <SlidersIcon size={16} />
                      </button>
                    )}
                <span className="wvt-wp-head-button" aria-hidden="true"><ProjectAddIcon size={16} /></span>
              </span>
            </div>
          )
        : null}
      <div className="wvt-wp-body" role={flat ? 'list' : 'tree'}>
        {flat
          ? flatSessions.map(({ session }) => {
              const selected = selectedId === `session:${session.id}`
              const state = sessionState(model, session)
              return (
                <div
                  key={session.id}
                  className={'wvt-wp-row wvt-wp-session-row wvt-wp-flat-session-row' + (selected ? ' is-selected' : '') + (session.archived ? ' is-archived' : '')}
                  data-row-key={`session:${session.id}`}
                  data-wvt-session={session.id}
                  data-state={state}
                  role="listitem"
                  aria-selected={selected}
                  tabIndex={0}
                  onClick={() => onSelectRow?.(`session:${session.id}`)}
                >
                  <span className="wvt-wp-session-slot" aria-hidden="true">
                    {state === 'idle' ? null : <StateDot state={state} />}
                  </span>
                  <span className="wvt-wp-session-title">{session.title}</span>
                  <span className="wvt-wp-session-rest">{model.sessionTimes.get(session.id) ?? session.time}</span>
                </div>
              )
            })
          : (policy.nest ? roots : listWorkspaces).map(workspace => renderWorkspace(workspace))}
      </div>
    </div>
  )
}
