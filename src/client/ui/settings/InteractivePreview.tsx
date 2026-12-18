/** The Interactive preview tab: one canonical Workspace preview driven by local model state. */

import React, { useMemo, useState } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings, ViewMode, ViewState } from '../../../shared/types.ts'
import { totalCounts } from '../../domain/status-rollup.ts'
import { allPreviewFeaturesOff, buildPreviewModel, createPreviewFixture, cyclePreviewSessionState, findPreviewSession, markPreviewSessionRead, togglePreviewPin, togglePreviewSessionArchive, updatePreviewWorkspace, type PreviewFixture } from '../../application/preview-model.ts'
import type { FeatureActions } from '../../application/actions.ts'
import type { SurfaceId, SurfaceSize } from '../../ports/layout-port.ts'
import type { Overlay, OverlayActions } from '../popovers/Overlays.tsx'
import { OverlayLayer } from '../popovers/Overlays.tsx'
import { MenuCard } from '../popovers/MenuCard.tsx'
import { MenuCheckGlyph } from '../popovers/MenuCheckGlyph.tsx'
import { Button } from '../stock/Button.tsx'
import { CommentIcon, PaletteIcon, PinMenuIcon, StatusIcon, TagIcon } from '../icons.tsx'
import { FolderIconGlyph } from '../FolderIconGlyph.tsx'
import { PreviewFrame } from '../workspace/preview-frame.tsx'
import { WorkspacePreview } from '../workspace/workspace-preview.tsx'

interface PreviewMenuState {
  readonly workspaceId: string
  readonly anchor: HTMLElement
}

const GROUP_OPTIONS: readonly { readonly mode: ViewMode; readonly labelKey: string }[] = [
  { mode: 'tree', labelKey: 'preview.groupWorkspaceTree' },
  { mode: 'list', labelKey: 'preview.groupWorkspace' },
  { mode: 'flat', labelKey: 'preview.groupFlat' },
]

const FILTER_OPTIONS: readonly { readonly filter: ViewState['archivedFilter']; readonly labelKey: string }[] = [
  { filter: 'default', labelKey: 'preview.filterHideArchived' },
  { filter: 'show', labelKey: 'preview.filterShowArchived' },
  { filter: 'only', labelKey: 'preview.filterOnlyArchived' },
]

function PreviewWorkspaceMenu(props: {
  readonly state: PreviewMenuState
  readonly settings: PluginSettings
  readonly t: Translate
  readonly canStatus: boolean
  readonly hasComment: boolean
  readonly onClose: () => void
  readonly onPin: () => void
  readonly onPick: (kind: 'color' | 'tag' | 'note' | 'icon' | 'status') => void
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
  if (settings.featureFolderIcons) items.push(item(t('menu.icon'), <FolderIconGlyph icon="folder" />, () => props.onPick('icon'), 'icon'))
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
  const [archivedFilter, setArchivedFilter] = useState<ViewState['archivedFilter']>('default')
  const [viewMode, setViewMode] = useState<ViewMode>('tree')
  const [viewMenu, setViewMenu] = useState<{ readonly anchor: HTMLElement } | undefined>()
  const [selectedId, setSelectedId] = useState<string | undefined>()
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set())
  const [overlay, setOverlay] = useState<Overlay | undefined>()
  const [menu, setMenu] = useState<PreviewMenuState | undefined>()
  const [layoutSizes, setLayoutSizes] = useState<Partial<Record<SurfaceId, SurfaceSize>>>({})

  const settings = disabledAll ? allPreviewFeaturesOff(draft) : draft
  const model = useMemo(
    () => buildPreviewModel(fixture, settings, archivedFilter, viewMode),
    [fixture, settings, archivedFilter, viewMode],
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
    downloadNote: () => {},
    setTag: (workspaceId, tagId) => { patchWorkspace(workspaceId, { tagId }) },
    setColor: (workspaceId, colorId) => { patchWorkspace(workspaceId, { colorId }) },
    setIcon: (workspaceId, iconId) => { patchWorkspace(workspaceId, { iconId }) },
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
    setIcon: overlayActions.setIcon,
    openTag: (workspaceId, anchor) => {
      setMenu(undefined)
      setOverlay({ kind: 'tag', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    openIcon: (workspaceId, anchor) => {
      setMenu(undefined)
      setOverlay({ kind: 'icon', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    openStatus: (workspaceId, anchor) => {
      setMenu(undefined)
      setOverlay({ kind: 'status', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    openNote: (workspaceId, anchor) => {
      setMenu(undefined)
      setOverlay({ kind: 'note', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    editNote: (workspaceId, anchor) => {
      setMenu(undefined)
      setOverlay({ kind: 'note', workspaceId, mode: 'edit', ...(anchor === undefined ? {} : { anchor }) })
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
    setArchivedFilter('default')
    setViewMode('tree')
    setViewMenu(undefined)
    setSelectedId(undefined)
    setCollapsedIds(new Set())
    setOverlay(undefined)
    setMenu(undefined)
    setLayoutSizes({})
  }

  const changeView = (next: ViewMode): void => {
    setMenu(undefined)
    setViewMenu(undefined)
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

  const changeArchivedFilter = (next: ViewState['archivedFilter']): void => {
    setViewMenu(undefined)
    setOverlay(undefined)
    setArchivedFilter(next)
  }

  const selectOverlay = (kind: 'color' | 'tag' | 'note' | 'icon' | 'status'): void => {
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
          onOpenViewOptions={(anchor) => { setViewMenu(current => current === undefined ? { anchor } : undefined) }}
          viewOptionsOpen={viewMenu !== undefined}
          viewOptionsLabel={t('preview.view')}
        />
      </PreviewFrame>
      <div className="wvt-preview-footer">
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
      {viewMenu !== undefined
        ? (
            <MenuCard
              anchor={viewMenu.anchor}
              placement="below-end"
              gap={4}
              role="menu"
              ariaLabel={t('preview.view')}
              className="wvt-popover-tag wvt-popover-view-options"
              onClose={() => { setViewMenu(undefined) }}
            >
              <div className="wvt-view-options">
                <div className="wvt-view-options-label">{t('preview.groupBy')}</div>
                {GROUP_OPTIONS.map(option => (
                  <button
                    key={option.mode}
                    type="button"
                    role="menuitemradio"
                    aria-checked={viewMode === option.mode}
                    className="wvt-tag-option wvt-select-option"
                    data-wvt-preview-view-option={option.mode}
                    onClick={() => { changeView(option.mode) }}
                  >
                    <span className="wvt-tag-option-label">{t(option.labelKey)}</span>
                    {viewMode === option.mode ? <MenuCheckGlyph /> : null}
                  </button>
                ))}
                <div className="wvt-tag-separator" />
                <div className="wvt-view-options-label">{t('preview.filterSessions')}</div>
                {FILTER_OPTIONS.map(option => (
                  <button
                    key={option.filter}
                    type="button"
                    role="menuitemradio"
                    aria-checked={archivedFilter === option.filter}
                    className="wvt-tag-option wvt-select-option"
                    data-wvt-preview-archived-filter={option.filter}
                    onClick={() => { changeArchivedFilter(option.filter) }}
                  >
                    <span className="wvt-tag-option-label">{t(option.labelKey)}</span>
                    {archivedFilter === option.filter ? <MenuCheckGlyph /> : null}
                  </button>
                ))}
              </div>
            </MenuCard>
          )
        : null}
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
              icons={settings.iconPalette}
              markdown={settings.commentMarkdown}
              commentDisplay={settings.commentDisplay}
              commentMaxChars={settings.commentMaxChars}
              syntaxHighlight={settings.commentSyntaxHighlight}
              commentRightClickEdit={settings.commentRightClickEdit}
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
