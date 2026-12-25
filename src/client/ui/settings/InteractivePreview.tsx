/** The Interactive preview tab: one canonical Workspace preview driven by local model state. */

import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings, ViewMode, ViewState } from '../../../shared/types.ts'
import { totalCounts } from '../../domain/status-rollup.ts'
import {
  addPreviewSession, addPreviewWorkspace, allPreviewFeaturesOff, archiveAllPreviewSessions,
  buildPreviewModel, createPreviewFixture, cyclePreviewSessionState, deletePreviewWorkspace,
  findPreviewSession, markPreviewSessionRead, renamePreviewSession, renamePreviewWorkspace,
  togglePreviewPin, togglePreviewSessionArchive, togglePreviewSessionPin, uniquePreviewTitle,
  updatePreviewWorkspace, type PreviewFixture, type PreviewSession,
} from '../../application/preview-model.ts'
import type { FeatureActions } from '../../application/actions.ts'
import type { SurfaceId, SurfaceSize } from '../../ports/layout-port.ts'
import type { Overlay, OverlayActions } from '../popovers/Overlays.tsx'
import { OverlayLayer } from '../popovers/Overlays.tsx'
import { MenuCard } from '../popovers/MenuCard.tsx'
import { MenuCheckGlyph } from '../popovers/MenuCheckGlyph.tsx'
import { Button } from '../stock/Button.tsx'
import { CommentIcon, PaletteIcon, PinMenuIcon, StatusIcon, TagIcon } from '../icons.tsx'
import { ArchiveIcon, EditIcon, NewChatIcon, TrashIcon, UnarchiveIcon } from '../stock/workspace-icons.tsx'
import { FolderIconGlyph } from '../FolderIconGlyph.tsx'
import { DialogShell } from '../DialogShell.tsx'
import { PreviewFrame } from '../workspace/preview-frame.tsx'
import { WorkspacePreview } from '../workspace/workspace-preview.tsx'

interface PreviewMenuState {
  readonly workspaceId: string
  readonly anchor: HTMLElement
}

interface PreviewSessionMenuState {
  readonly workspaceId: string
  readonly sessionId: string
  readonly anchor: HTMLElement
}

type PreviewDialogState =
  | { readonly kind: 'rename-workspace'; readonly workspaceId: string; readonly initial: string }
  | { readonly kind: 'rename-session'; readonly workspaceId: string; readonly sessionId: string; readonly initial: string }
  | { readonly kind: 'delete-workspace'; readonly workspaceId: string; readonly title: string }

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

function PreviewMenuItem(props: {
  readonly label: string
  readonly icon: React.ReactNode
  readonly action: string
  readonly surface: 'workspace' | 'session'
  readonly disabled?: boolean
  readonly danger?: boolean
  onClick(): void
}): React.ReactNode {
  const actionAttr = props.surface === 'workspace'
    ? { 'data-wvt-workspace-action': props.action }
    : { 'data-wvt-session-action': props.action }
  return (
    <button
      type="button"
      role="menuitem"
      className={'wvt-tag-option' + (props.danger === true ? ' is-danger' : '')}
      disabled={props.disabled === true}
      {...actionAttr}
      onClick={props.onClick}
    >
      <span className="wvt-tag-option-icon" aria-hidden="true">{props.icon}</span>
      <span className="wvt-tag-option-label">{props.label}</span>
    </button>
  )
}

function PreviewMenuGroups(props: { readonly groups: readonly (readonly React.ReactNode[])[] }): React.ReactNode {
  const visible = props.groups.filter(group => group.length > 0)
  return (
    <div className="wvt-tag-list">
      {visible.map((group, index) => (
        <React.Fragment key={index}>
          {index === 0 ? null : <div className="wvt-tag-separator" role="separator" />}
          {group}
        </React.Fragment>
      ))}
    </div>
  )
}

function PreviewWorkspaceMenu(props: {
  readonly state: PreviewMenuState
  readonly settings: PluginSettings
  readonly t: Translate
  readonly draggable: boolean
  readonly canStatus: boolean
  readonly hasComment: boolean
  readonly canArchiveAll: boolean
  readonly onClose: () => void
  readonly onPin: () => void
  readonly onPick: (kind: 'color' | 'tag' | 'note' | 'icon' | 'status') => void
  readonly onRename: () => void
  readonly onArchiveAll: () => void
  readonly onDelete: () => void
}): React.ReactNode {
  const { settings, t } = props
  const item = (
    label: string, icon: React.ReactNode, action: string, onClick: () => void,
    options: { readonly disabled?: boolean; readonly danger?: boolean } = {},
  ): React.ReactNode => (
    <PreviewMenuItem
      key={action}
      label={label}
      icon={icon}
      action={action}
      surface="workspace"
      onClick={onClick}
      {...(options.disabled === true ? { disabled: true } : {})}
      {...(options.danger === true ? { danger: true } : {})}
    />
  )
  const pluginItems: React.ReactNode[] = []
  if (settings.featurePins) pluginItems.push(item(t('menu.pin'), <PinMenuIcon />, 'pin', props.onPin))
  if (settings.featureFolderColors) pluginItems.push(item(t('menu.color'), <PaletteIcon />, 'color', () => props.onPick('color')))
  if (settings.featureTags) pluginItems.push(item(t('menu.tag'), <TagIcon />, 'tag', () => props.onPick('tag')))
  if (settings.featureFolderIcons) pluginItems.push(item(t('menu.icon'), <FolderIconGlyph icon="folder" />, 'icon', () => props.onPick('icon')))
  if (settings.featureComments) {
    pluginItems.push(item(props.hasComment ? t('menu.commentOpen') : t('menu.comment'), <CommentIcon />, 'note', () => props.onPick('note')))
  }
  if (settings.featureIndicators && props.canStatus) {
    pluginItems.push(item(t('menu.status'), <StatusIcon />, 'status', () => props.onPick('status')))
  }
  const groups = [
    [item(t('preview.rename'), <EditIcon />, 'rename', props.onRename)],
    pluginItems,
    [item(t('preview.archiveAllSessions'), <ArchiveIcon />, 'archive-all', props.onArchiveAll, { disabled: !props.canArchiveAll })],
    [item(t('preview.deleteWorkspace'), <TrashIcon />, 'delete', props.onDelete, { danger: true })],
  ]
  return (
    <MenuCard
      anchor={props.state.anchor}
      gap={4}
      role="menu"
      ariaLabel={t('preview.actions')}
      className="wvt-popover-tag"
      draggable={props.draggable}
      onClose={props.onClose}
    >
      <PreviewMenuGroups groups={groups} />
    </MenuCard>
  )
}

function PreviewSessionMenu(props: {
  readonly state: PreviewSessionMenuState
  readonly session: PreviewSession
  readonly t: Translate
  readonly draggable: boolean
  readonly onClose: () => void
  readonly onPin: () => void
  readonly onRename: () => void
  readonly onCycle: () => void
  readonly onArchive: () => void
}): React.ReactNode {
  const { session, t } = props
  const item = (label: string, icon: React.ReactNode, action: string, onClick: () => void): React.ReactNode => (
    <PreviewMenuItem key={action} label={label} icon={icon} action={action} surface="session" onClick={onClick} />
  )
  const primary: React.ReactNode[] = []
  if (!session.archived) {
    primary.push(item(
      t(session.pinned ? 'preview.unpinSession' : 'preview.pinSession'),
      <PinMenuIcon />,
      'pin',
      props.onPin,
    ))
  }
  primary.push(item(t('preview.rename'), <EditIcon />, 'rename', props.onRename))
  primary.push(item(t('preview.cycleStatus'), <StatusIcon />, 'cycle-status', props.onCycle))
  const archive = item(
    t(session.archived ? 'preview.unarchiveSession' : 'preview.archiveSession'),
    session.archived ? <UnarchiveIcon size={14} /> : <ArchiveIcon size={14} />,
    'archive',
    props.onArchive,
  )
  return (
    <MenuCard
      anchor={props.state.anchor}
      gap={4}
      role="menu"
      ariaLabel={t('preview.sessionActions')}
      className="wvt-popover-tag"
      draggable={props.draggable}
      onClose={props.onClose}
    >
      <PreviewMenuGroups groups={[primary, [archive]]} />
    </MenuCard>
  )
}

function PreviewNameDialog(props: {
  readonly title: string
  readonly label: string
  readonly initial: string
  readonly confirmLabel: string
  readonly cancelLabel: string
  readonly closeLabel: string
  readonly draggable?: boolean
  onConfirm(value: string): void
  onClose(): void
}): React.ReactNode {
  const [value, setValue] = useState(props.initial)
  const trimmed = value.trim()
  const confirm = (): void => {
    if (trimmed === '') return
    props.onConfirm(trimmed)
    props.onClose()
  }
  return (
    <DialogShell
      title={props.title}
      closeLabel={props.closeLabel}
      onClose={props.onClose}
      className="wvt-preview-prompt"
      draggable={props.draggable !== false}
      footer={(
        <>
          <span className="wvt-modal-spacer" />
          <Button variant="outline" size="sm" onClick={props.onClose}>{props.cancelLabel}</Button>
          <Button variant="primary" size="sm" disabled={trimmed === ''} onClick={confirm}>{props.confirmLabel}</Button>
        </>
      )}
    >
      <div className="wvt-modal-body">
        <input
          className="wvt-input wvt-preview-prompt-input"
          value={value}
          aria-label={props.label}
          data-wvt-autofocus
          onFocus={(event) => { event.currentTarget.select() }}
          onChange={(event) => { setValue(event.target.value) }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              confirm()
            }
          }}
        />
      </div>
    </DialogShell>
  )
}

function PreviewDeleteDialog(props: {
  readonly title: string
  readonly description: string
  readonly confirmLabel: string
  readonly cancelLabel: string
  readonly closeLabel: string
  readonly draggable?: boolean
  onConfirm(): void
  onClose(): void
}): React.ReactNode {
  return (
    <DialogShell
      title={props.title}
      closeLabel={props.closeLabel}
      onClose={props.onClose}
      className="wvt-preview-prompt"
      draggable={props.draggable !== false}
      footer={(
        <>
          <span className="wvt-modal-spacer" />
          <Button variant="outline" size="sm" onClick={props.onClose}>{props.cancelLabel}</Button>
          <Button variant="danger" size="sm" onClick={() => { props.onConfirm(); props.onClose() }}>{props.confirmLabel}</Button>
        </>
      )}
    >
      <div className="wvt-modal-body">
        <p className="wvt-settings-desc">{props.description}</p>
      </div>
    </DialogShell>
  )
}

export function InteractivePreview(props: { readonly draft: PluginSettings; readonly t: Translate }): React.ReactNode {
  const { draft, t } = props
  const [fixture, setFixture] = useState<PreviewFixture>(() => createPreviewFixture(t))
  const fixtureTranslator = useRef(t)
  useEffect(() => {
    if (fixtureTranslator.current === t) return
    fixtureTranslator.current = t
    setFixture(createPreviewFixture(t))
  }, [t])
  const [disabledAll, setDisabledAll] = useState(false)
  const [archivedFilter, setArchivedFilter] = useState<ViewState['archivedFilter']>('default')
  const [viewMode, setViewMode] = useState<ViewMode>('tree')
  const [viewMenu, setViewMenu] = useState<{ readonly anchor: HTMLElement } | undefined>()
  const [selectedId, setSelectedId] = useState<string | undefined>()
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set())
  const [overlay, setOverlay] = useState<Overlay | undefined>()
  const [menu, setMenu] = useState<PreviewMenuState | undefined>()
  const [sessionMenu, setSessionMenu] = useState<PreviewSessionMenuState | undefined>()
  const [dialog, setDialog] = useState<PreviewDialogState | undefined>()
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
      patchWorkspace(workspaceId, { note: { text, updatedAt: Date.now() } })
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
      setSessionMenu(undefined)
      setOverlay({ kind: 'tag', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    openIcon: (workspaceId, anchor) => {
      setMenu(undefined)
      setSessionMenu(undefined)
      setOverlay({ kind: 'icon', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    openStatus: (workspaceId, anchor) => {
      setMenu(undefined)
      setSessionMenu(undefined)
      setOverlay({ kind: 'status', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    openNote: (workspaceId, anchor) => {
      setMenu(undefined)
      setSessionMenu(undefined)
      setOverlay({ kind: 'note', workspaceId, ...(anchor === undefined ? {} : { anchor }) })
    },
    editNote: (workspaceId, anchor) => {
      setMenu(undefined)
      setSessionMenu(undefined)
      setOverlay({ kind: 'note', workspaceId, mode: 'edit', ...(anchor === undefined ? {} : { anchor }) })
    },
    focusWorkspace: overlayActions.focusWorkspace,
    openSession: overlayActions.openSession,
  }

  const menuRow = menu === undefined ? undefined : model.projection.rows.get(menu.workspaceId)
  const menuWorkspace = menu === undefined ? undefined : fixture.workspaces.find(workspace => workspace.id === menu.workspaceId)
  const canArchiveAll = menuWorkspace !== undefined
    && menuWorkspace.sessions.some(session => !session.archived)
  const menuSession = sessionMenu === undefined
    ? undefined
    : fixture.workspaces
        .find(workspace => workspace.id === sessionMenu.workspaceId)
        ?.sessions.find(session => session.id === sessionMenu.sessionId)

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
    setSessionMenu(undefined)
    setDialog(undefined)
    setLayoutSizes({})
  }

  const changeView = (next: ViewMode): void => {
    setMenu(undefined)
    setSessionMenu(undefined)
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

  const createWorkspace = (): void => {
    const title = uniquePreviewTitle(fixture.workspaces.map(workspace => workspace.title), t('preview.newWorkspace'))
    const added = addPreviewWorkspace(fixture, title)
    setFixture(added.fixture)
    setSelectedId(added.workspaceId)
    setViewMode(current => current === 'flat' ? 'list' : current)
    setViewMenu(undefined)
    setMenu(undefined)
    setSessionMenu(undefined)
    setOverlay(undefined)
  }

  const createSession = (workspaceId: string): void => {
    const workspace = fixture.workspaces.find(entry => entry.id === workspaceId)
    if (workspace === undefined) return
    const title = uniquePreviewTitle(workspace.sessions.map(entry => entry.title), t('preview.newSession'))
    const added = addPreviewSession(fixture, workspaceId, title)
    if (added.sessionId === undefined) return
    setFixture(added.fixture)
    setSelectedId(`session:${added.sessionId}`)
    setCollapsedIds(current => {
      if (!current.has(workspaceId)) return current
      const next = new Set(current)
      next.delete(workspaceId)
      return next
    })
    setArchivedFilter(current => current === 'only' ? 'default' : current)
    setMenu(undefined)
    setSessionMenu(undefined)
    setOverlay(undefined)
  }

  const removeWorkspace = (workspaceId: string): void => {
    setFixture(current => deletePreviewWorkspace(current, workspaceId))
    setSelectedId(current => {
      if (current === undefined) return current
      if (current === workspaceId) return undefined
      if (current.startsWith('session:')) {
        const id = current.slice('session:'.length)
        return findPreviewSession(fixture, id)?.workspaceId === workspaceId ? undefined : current
      }
      return current
    })
    setCollapsedIds(current => {
      if (!current.has(workspaceId)) return current
      const next = new Set(current)
      next.delete(workspaceId)
      return next
    })
    setOverlay(current => current?.workspaceId === workspaceId ? undefined : current)
    setMenu(undefined)
    setSessionMenu(undefined)
  }

  return (
    <div className="wvt-interactive-preview" data-wvt-interactive-preview data-disabled={disabledAll ? 'true' : 'false'}>
      <div className="wvt-preview-toolbar">
        <p className="wvt-preview-hint">{t('settings.sandboxHint')}</p>
        <div className="wvt-preview-actions">
          <Button
            size="sm"
            variant={disabledAll ? 'primary' : 'outline'}
            aria-pressed={disabledAll}
            data-wvt-preview-disable
            onClick={() => {
              setDisabledAll(current => !current)
              setOverlay(undefined)
              setMenu(undefined)
              setSessionMenu(undefined)
              setViewMenu(undefined)
            }}
          >
            {disabledAll ? t('settings.sandboxEnable') : t('settings.sandboxDisable')}
          </Button>
          <Button size="sm" variant="ghost" data-wvt-preview-reset onClick={resetDemo}>{t('settings.sandboxReset')}</Button>
        </div>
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
          menuOpenId={sessionMenu === undefined ? menu?.workspaceId : `session:${sessionMenu.sessionId}`}
          onOpenMenu={(workspaceId, anchor) => {
            setSessionMenu(undefined)
            setViewMenu(undefined)
            setOverlay(undefined)
            setMenu({ workspaceId, anchor })
          }}
          onOpenViewOptions={(anchor) => {
            setMenu(undefined)
            setSessionMenu(undefined)
            setViewMenu(current => current === undefined ? { anchor } : undefined)
          }}
          viewOptionsOpen={viewMenu !== undefined}
          viewOptionsLabel={t('preview.view')}
          onOpenSessionMenu={(workspaceId, sessionId, anchor) => {
            setMenu(undefined)
            setViewMenu(undefined)
            setOverlay(undefined)
            setSessionMenu({ workspaceId, sessionId, anchor })
          }}
          onToggleSessionArchive={(workspaceId, sessionId) => {
            setFixture(current => togglePreviewSessionArchive(current, workspaceId, sessionId))
            setSessionMenu(undefined)
          }}
          onToggleSessionPin={(workspaceId, sessionId) => {
            setFixture(current => togglePreviewSessionPin(current, workspaceId, sessionId))
            setSessionMenu(undefined)
          }}
          onNewSession={createSession}
          onAddWorkspace={createWorkspace}
        />
      </PreviewFrame>
      <div className="wvt-preview-footer">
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
              draggable={settings.popoverMovement !== 'fixed'}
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
              draggable={settings.popoverMovement !== 'fixed'}
              canStatus={menuRow.status !== undefined && totalCounts(menuRow.status.counts) > 0}
              hasComment={menuRow.note !== undefined}
              canArchiveAll={canArchiveAll}
              onClose={() => setMenu(undefined)}
              onPin={() => { featureActions.togglePin(menu.workspaceId); setMenu(undefined) }}
              onPick={selectOverlay}
              onRename={() => {
                const workspace = fixture.workspaces.find(entry => entry.id === menu.workspaceId)
                setMenu(undefined)
                if (workspace !== undefined) {
                  setDialog({ kind: 'rename-workspace', workspaceId: workspace.id, initial: workspace.title })
                }
              }}
              onArchiveAll={() => {
                setFixture(current => archiveAllPreviewSessions(current, menu.workspaceId))
                setMenu(undefined)
              }}
              onDelete={() => {
                const workspace = fixture.workspaces.find(entry => entry.id === menu.workspaceId)
                setMenu(undefined)
                if (workspace !== undefined) {
                  setDialog({ kind: 'delete-workspace', workspaceId: workspace.id, title: workspace.title })
                }
              }}
            />
          )
        : null}
      {sessionMenu !== undefined && menuSession !== undefined
        ? (
            <PreviewSessionMenu
              state={sessionMenu}
              session={menuSession}
              t={t}
              draggable={settings.popoverMovement !== 'fixed'}
              onClose={() => setSessionMenu(undefined)}
              onPin={() => {
                setFixture(current => togglePreviewSessionPin(current, sessionMenu.workspaceId, sessionMenu.sessionId))
                setSessionMenu(undefined)
              }}
              onRename={() => {
                const initial = menuSession.title
                setSessionMenu(undefined)
                setDialog({
                  kind: 'rename-session',
                  workspaceId: sessionMenu.workspaceId,
                  sessionId: sessionMenu.sessionId,
                  initial,
                })
              }}
              onCycle={() => {
                setFixture(current => cyclePreviewSessionState(current, sessionMenu.workspaceId, sessionMenu.sessionId))
                setSessionMenu(undefined)
              }}
              onArchive={() => {
                setFixture(current => togglePreviewSessionArchive(current, sessionMenu.workspaceId, sessionMenu.sessionId))
                setSessionMenu(undefined)
              }}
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
              popoverMovement={settings.popoverMovement}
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
      {dialog?.kind === 'rename-workspace'
        ? (
            <PreviewNameDialog
              key={'rename-workspace:' + dialog.workspaceId}
              title={t('preview.renameWorkspaceTitle')}
              label={t('preview.workspaceName')}
              initial={dialog.initial}
              confirmLabel={t('preview.rename')}
              cancelLabel={t('common.cancel')}
              closeLabel={t('common.close')}
              draggable={settings.popoverMovement !== 'fixed'}
              onConfirm={(title) => { setFixture(current => renamePreviewWorkspace(current, dialog.workspaceId, title)) }}
              onClose={() => { setDialog(undefined) }}
            />
          )
        : null}
      {dialog?.kind === 'rename-session'
        ? (
            <PreviewNameDialog
              key={'rename-session:' + dialog.sessionId}
              title={t('preview.renameSessionTitle')}
              label={t('preview.sessionName')}
              initial={dialog.initial}
              confirmLabel={t('preview.rename')}
              cancelLabel={t('common.cancel')}
              closeLabel={t('common.close')}
              draggable={settings.popoverMovement !== 'fixed'}
              onConfirm={(title) => { setFixture(current => renamePreviewSession(current, dialog.workspaceId, dialog.sessionId, title)) }}
              onClose={() => { setDialog(undefined) }}
            />
          )
        : null}
      {dialog?.kind === 'delete-workspace'
        ? (
            <PreviewDeleteDialog
              title={t('preview.deleteWorkspace')}
              description={t('preview.deleteWorkspaceDesc', { title: dialog.title })}
              confirmLabel={t('preview.deleteWorkspace')}
              cancelLabel={t('common.cancel')}
              closeLabel={t('common.close')}
              draggable={settings.popoverMovement !== 'fixed'}
              onConfirm={() => { removeWorkspace(dialog.workspaceId) }}
              onClose={() => { setDialog(undefined) }}
            />
          )
        : null}
    </div>
  )
}
