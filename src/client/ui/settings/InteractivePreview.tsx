/** The Interactive preview tab: one canonical Workspace preview driven by local model state. */

import React, { useMemo, useState } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings, ViewMode } from '../../../shared/types.ts'
import { totalCounts } from '../../domain/status-rollup.ts'
import { allPreviewFeaturesOff, buildPreviewModel, createPreviewFixture, cyclePreviewSessionState, findPreviewSession, markPreviewSessionRead, togglePreviewPin, togglePreviewSessionArchive, updatePreviewWorkspace, type PreviewFixture } from '../../application/preview-model.ts'
import type { FeatureActions } from '../../application/actions.ts'
import type { SurfaceId, SurfaceSize } from '../../ports/layout-port.ts'
import type { Overlay, OverlayActions } from '../popovers/Overlays.tsx'
import { OverlayLayer } from '../popovers/Overlays.tsx'
import { MenuCard } from '../popovers/MenuCard.tsx'
import { Button } from '../stock/Button.tsx'
import { CommentIcon, PaletteIcon, PinMenuIcon, StatusIcon, TagIcon } from '../icons.tsx'
import { PreviewFrame } from '../workspace/preview-frame.tsx'
import { WorkspacePreview } from '../workspace/workspace-preview.tsx'

interface PreviewMenuState {
  readonly workspaceId: string
  readonly anchor: HTMLElement
}

function PreviewWorkspaceMenu(props: {
  readonly state: PreviewMenuState
  readonly settings: PluginSettings
  readonly t: Translate
  readonly canStatus: boolean
  readonly hasComment: boolean
  readonly onClose: () => void
  readonly onPin: () => void
  readonly onPick: (kind: 'color' | 'tag' | 'note' | 'status') => void
}): React.ReactNode {
  const { settings, t } = props
  const item = (label: string, icon: React.ReactNode, onClick: () => void, key?: string): React.ReactNode => (
    <button key={key ?? label} type="button" role="menuitem" className="wvt-tag-option" onClick={onClick}>
      <span className="wvt-tag-option-icon" aria-hidden="true">{icon}</span>
      <span className="wvt-tag-option-label">{label}</span>
    </button>
  )
  const items: React.ReactNode[] = []
  if (settings.featurePins) items.push(item(t('menu.pin'), <PinMenuIcon />, props.onPin, 'pin'))
  if (settings.featureFolderColors) items.push(item(t('menu.color'), <PaletteIcon />, () => props.onPick('color'), 'color'))
  if (settings.featureTags) items.push(item(t('menu.tag'), <TagIcon />, () => props.onPick('tag'), 'tag'))
  if (settings.featureComments) {
    items.push(item(props.hasComment ? t('menu.commentOpen') : t('menu.comment'), <CommentIcon />, () => props.onPick('note'), 'note'))
  }
  if (settings.featureIndicators && props.canStatus) items.push(item(t('menu.status'), <StatusIcon />, () => props.onPick('status'), 'status'))
  if (items.length === 0) return null
  return (
    <MenuCard
      anchor={props.state.anchor}
      gap={4}
      role="menu"
      ariaLabel={t('preview.actions')}
      className="wvt-popover-tag"
      onClose={props.onClose}
    >
      <div className="wvt-tag-list">{items}</div>
    </MenuCard>
  )
}

export function InteractivePreview(props: { readonly draft: PluginSettings; readonly t: Translate }): React.ReactNode {
  const { draft, t } = props
  const [fixture, setFixture] = useState<PreviewFixture>(() => createPreviewFixture(t))
  const [disabledAll, setDisabledAll] = useState(false)
  const [showArchived, setShowArchived] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('tree')
  const [selectedId, setSelectedId] = useState<string | undefined>()
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set())
  const [overlay, setOverlay] = useState<Overlay | undefined>()
  const [menu, setMenu] = useState<PreviewMenuState | undefined>()
  const [layoutSizes, setLayoutSizes] = useState<Partial<Record<SurfaceId, SurfaceSize>>>({})

  const settings = disabledAll ? allPreviewFeaturesOff(draft) : draft
  const model = useMemo(
    () => buildPreviewModel(fixture, settings, showArchived ? 'show' : 'default', viewMode),
    [fixture, settings, showArchived, viewMode],
  )

  const patchWorkspace = (workspaceId: string, patch: Parameters<typeof updatePreviewWorkspace>[2]): void => {
    setFixture(current => updatePreviewWorkspace(current, workspaceId, patch))
  }
  const overlayActions: OverlayActions = {
    close: () => setOverlay(undefined),
    saveNote: (workspaceId, text) => {
      patchWorkspace(workspaceId, { note: { text: text.slice(0, draft.commentMaxChars), updatedAt: Date.now() } })
    },
    deleteNote: (workspaceId) => { patchWorkspace(workspaceId, { note: undefined }) },
    editNote: (workspaceId) => { setOverlay({ kind: 'note', workspaceId, mode: 'edit' }) },
    setTag: (workspaceId, tagId) => { patchWorkspace(workspaceId, { tagId }) },
    setColor: (workspaceId, colorId) => { patchWorkspace(workspaceId, { colorId }) },
    focusWorkspace: (workspaceId) => { setOverlay(undefined); setSelectedId(workspaceId) },
    openSession: (sessionId) => { setOverlay(undefined); setSelectedId(`session:${sessionId}`) },
    markRead: async (sessionId) => {
      setFixture(current => markPreviewSessionRead(current, sessionId))
    },
  }
  const featureActions: FeatureActions = {
    togglePin: (workspaceId) => setFixture(current => togglePreviewPin(current, workspaceId)),
    setColor: overlayActions.setColor,
    setTag: overlayActions.setTag,
    openTag: (workspaceId, anchor) => {
      setMenu(undefined)
      setOverlay({ kind: 'tag', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    openStatus: (workspaceId, anchor) => {
      setMenu(undefined)
      setOverlay({ kind: 'status', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    openNote: (workspaceId, anchor) => {
      setMenu(undefined)
      setOverlay({ kind: 'note', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    focusWorkspace: overlayActions.focusWorkspace,
    openSession: overlayActions.openSession,
  }

  const selectedSession = selectedId !== undefined && selectedId.startsWith('session:')
    ? findPreviewSession(fixture, selectedId.slice('session:'.length))
    : undefined
  const menuRow = menu === undefined ? undefined : model.projection.rows.get(menu.workspaceId)
  const resetDemo = (): void => {
    setFixture(createPreviewFixture(t))
    setDisabledAll(false)
    setShowArchived(true)
    setViewMode('tree')
    setSelectedId(undefined)
    setCollapsedIds(new Set())
    setOverlay(undefined)
    setMenu(undefined)
    setLayoutSizes({})
  }

  const changeView = (next: ViewMode): void => {
    setMenu(undefined)
    setOverlay(undefined)
    setViewMode(next)
    setSelectedId(current => {
      if (current === undefined) return current
      if (current.startsWith('session:')) {
        return findPreviewSession(fixture, current.slice('session:'.length)) === undefined ? undefined : current
      }
      return next === 'flat' ? undefined : current
    })
  }

  const selectOverlay = (kind: 'color' | 'tag' | 'note' | 'status'): void => {
    if (menu === undefined) return
    const { workspaceId, anchor } = menu
    setMenu(undefined)
    setOverlay({ kind, workspaceId, anchor })
  }

  return (
    <div className="wvt-interactive-preview" data-wvt-interactive-preview data-disabled={disabledAll ? 'true' : 'false'}>
      <div className="wvt-preview-toolbar">
        <span className="wvt-preview-hint">{t('settings.sandboxHint')}</span>
        <span className="wvt-spacer" />
        <div className="wvt-preview-views" role="group" aria-label={t('preview.view')}>
          {(['tree', 'list', 'flat'] as const).map(mode => (
            <button
              key={mode}
              type="button"
              className="wvt-preview-chip"
              aria-pressed={viewMode === mode}
              data-wvt-preview-view-option={mode}
              onClick={() => changeView(mode)}
            >
              {t('preview.view' + mode.charAt(0).toUpperCase() + mode.slice(1))}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          variant={disabledAll ? 'primary' : 'outline'}
          aria-pressed={disabledAll}
          data-wvt-preview-disable
          onClick={() => { setDisabledAll(current => !current); setOverlay(undefined); setMenu(undefined) }}
        >
          {disabledAll ? t('settings.sandboxEnable') : t('settings.sandboxDisable')}
        </Button>
        <Button size="sm" variant="ghost" data-wvt-preview-reset onClick={resetDemo}>{t('settings.sandboxReset')}</Button>
      </div>
      {disabledAll ? <div className="wvt-preview-disabled-hint" role="status">{t('settings.sandboxDisabledHint')}</div> : null}
      <PreviewFrame variant="full" role="region" ariaLabel={t('settings.sandboxAria')}>
        <WorkspacePreview
          model={model}
          settings={settings}
          t={t}
          actions={featureActions}
          interactive
          selectedId={selectedId}
          onSelectRow={setSelectedId}
          collapsedIds={collapsedIds}
          onToggleCollapse={(workspaceId) => {
            setCollapsedIds(current => {
              const next = new Set(current)
              if (next.has(workspaceId)) next.delete(workspaceId)
              else next.add(workspaceId)
              return next
            })
          }}
          menuEnabled={!disabledAll}
          menuOpenId={menu?.workspaceId}
          onOpenMenu={(workspaceId, anchor) => { setMenu({ workspaceId, anchor }) }}
        />
      </PreviewFrame>
      <div className="wvt-preview-footer">
        <button
          type="button"
          className="wvt-preview-chip"
          aria-pressed={showArchived}
          data-wvt-preview-show-archived
          onClick={() => { setShowArchived(current => !current) }}
        >
          {showArchived ? t('settings.sandboxHideArchived') : t('settings.sandboxShowArchived')}
        </button>
        {selectedSession !== undefined
          ? (
              <>
                <button
                  type="button"
                  className="wvt-preview-chip"
                  data-wvt-preview-cycle-status
                  onClick={() => {
                    setFixture(current => cyclePreviewSessionState(current, selectedSession.workspaceId, selectedSession.node.id))
                  }}
                >
                  {t('settings.sandboxCycleStatus', { title: selectedSession.node.title })}
                </button>
                <button
                  type="button"
                  className="wvt-preview-chip"
                  data-wvt-preview-toggle-archive
                  aria-pressed={selectedSession.node.archived}
                  onClick={() => {
                    setFixture(current => togglePreviewSessionArchive(current, selectedSession.workspaceId, selectedSession.node.id))
                  }}
                >
                  {selectedSession.node.archived ? t('settings.sandboxRestore') : t('settings.sandboxArchive')}
                </button>
              </>
            )
          : null}
        <span className="wvt-preview-tip">{t('settings.sandboxTip')}</span>
      </div>
      {menu !== undefined && menuRow !== undefined
        ? (
            <PreviewWorkspaceMenu
              state={menu}
              settings={settings}
              t={t}
              canStatus={menuRow.status !== undefined && totalCounts(menuRow.status.counts) > 0}
              hasComment={menuRow.note !== undefined}
              onClose={() => setMenu(undefined)}
              onPin={() => { featureActions.togglePin(menu.workspaceId); setMenu(undefined) }}
              onPick={selectOverlay}
            />
          )
        : null}
      {overlay !== undefined
        ? (
            <OverlayLayer
              overlay={overlay}
              rows={model.projection.rows}
              tags={settings.tagPalette}
              palette={settings.palette}
              markdown={settings.commentMarkdown}
              commentDisplay={settings.commentDisplay}
              commentMaxChars={settings.commentMaxChars}
              statusDisplay={settings.statusDisplay}
              statusCollapse={settings.statusCollapse}
              includeSubagents={settings.featureSubagentActivity}
              tree={model.tree}
              layout={{
                read: id => layoutSizes[id],
                write: (id, size) => { setLayoutSizes(current => ({ ...current, [id]: size })) },
              }}
              t={t}
              actions={overlayActions}
            />
          )
        : null}
    </div>
  )
}
