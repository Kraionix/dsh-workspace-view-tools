/** Wires the ports, the feature host, and the native DSH surfaces into one lifetime. */

import React, { type ReactNode } from 'react'
import { PROJECTION_SLOTS } from './slots-list.ts'
import { NOTE_LIMITS } from '../../shared/defaults.ts'
import type { Translate } from '../../shared/i18n.ts'
import type { PluginSettings, RowModel, RowProjection, TreeSnapshot, WorkspacePatch } from '../../shared/types.ts'
import { LOCALE_NS, ROW_ID } from '../../shared/identity.ts'
import { preferencesOfState } from '../../shared/state.ts'
import { en } from '../i18n/en.ts'
import { ru } from '../i18n/ru.ts'
import { zh } from '../i18n/zh.ts'
import type { ClientContext } from '../context.ts'
import { viewPolicy } from '../domain/view-policy.ts'
import { projectRows } from '../domain/row-model.ts'
import { FEATURE_MODULES } from '../features/index.ts'
import { FeatureHost } from '../application/feature-host.ts'
import type { FeatureContext } from '../application/feature-types.ts'
import { WorkspaceStateService, type StateView } from '../application/state-service.ts'
import { statusLines, subagentLine } from '../application/status-summary.ts'
import type { PageSnapshot, PageStore } from '../application/page-store.ts'
import { FetchHostStatePort } from '../adapters/host-state.ts'
import { LocalLayoutPort } from '../adapters/local-layout.ts'
import { StoreTreePort } from '../adapters/tree-store.ts'
import { registerShellOverlay } from '../adapters/dsh/shell-overlay.tsx'
import { DomRowSurface } from '../adapters/dom/row-surface.tsx'
import { commentAnchorOf } from '../adapters/dom/selectors.ts'
import type { HoverStatusLine } from '../adapters/dom/hover-status.ts'
import { SettingsSection } from '../ui/settings/SettingsSection.tsx'
import { IconWorkspaceViewTools } from '../ui/icons.tsx'
import { OverlayLayer, type Overlay, type OverlayActions } from '../ui/popovers/Overlays.tsx'
import { BASE_CSS, paletteCss } from '../ui/styles.ts'
import { MenuRegistry, SlotRegistryImpl } from './slots.tsx'
import type { FeatureActions } from '../application/actions.ts'
import type { SlotName } from '../application/slot-types.ts'
import { captureAnchor } from '../ui/overlay/anchor.ts'
import { downloadMarkdownComment } from '../adapters/download.ts'
import { FolderIconGlyph } from '../ui/FolderIconGlyph.tsx'

export class Runtime {
  private readonly slots = new SlotRegistryImpl()
  private readonly statePort: FetchHostStatePort
  private readonly stateService: WorkspaceStateService
  private readonly layout: LocalLayoutPort
  private readonly treePort: StoreTreePort
  private readonly menus: MenuRegistry
  private readonly host: FeatureHost
  private readonly surface: DomRowSurface
  private readonly t: Translate
  private actions!: FeatureActions
  private overlayActions!: OverlayActions
  private overlay?: Overlay
  private rows?: RowProjection
  private tree?: TreeSnapshot
  private settings?: PluginSettings
  private currentState?: StateView
  private failure?: string
  private frame?: number
  private disposed = false
  private revision = 0
  private pinTail: Promise<void> = Promise.resolve()
  private readonly storeListeners = new Set<() => void>()
  private page: PageSnapshot = { contract: 'pending', stateStatus: 'loading' }
  private readonly pageListeners = new Set<() => void>()

  constructor(private readonly ctx: ClientContext) {
    this.t = ctx.locale.bind(LOCALE_NS)
    this.statePort = new FetchHostStatePort()
    this.stateService = new WorkspaceStateService(this.statePort)
    this.layout = new LocalLayoutPort()
    this.treePort = new StoreTreePort(ctx)
    this.menus = new MenuRegistry(ctx)
    this.surface = new DomRowSurface({
      getResting: row => this.renderSlots(PROJECTION_SLOTS.resting, row),
      getActions: row => this.renderActions(row),
      getLeading: row => row.iconKey === undefined ? null : <FolderIconGlyph icon={row.iconKey} />,
      requireFolderSlot: () => this.settings?.featureFolderIcons === true,
      getHoverStatus: row => this.hoverLines(row),
      onDiagnostic: message => this.fail(message),
      onContract: () => this.updatePage({ ...this.page, contract: 'ok' }),
    })
    this.host = new FeatureHost({
      modules: FEATURE_MODULES,
      createContext: settings => this.createFeatureContext(settings),
      onError: (id, error) => this.fail(`feature ${id} failed: ${error instanceof Error ? error.message : String(error)}`),
    })
    this.actions = this.createActions()
    this.overlayActions = {
      close: () => { this.overlay = undefined; this.schedule() },
      saveNote: async (workspaceId, text) => {
        const result = await this.patchWorkspace(workspaceId, {
          note: { text: text.slice(0, this.settings?.commentMaxChars ?? NOTE_LIMITS.default) },
        })
        return result
      },
      deleteNote: workspaceId => this.patchWorkspace(workspaceId, { note: null }),
      editNote: (workspaceId) => {
        const anchor = this.overlay?.kind === 'note' ? this.overlay.anchor : undefined
        this.overlay = { kind: 'note', workspaceId, mode: 'edit', ...(anchor === undefined ? {} : { anchor }) }
        this.schedule()
      },
      downloadNote: (workspaceId) => {
        const row = this.rows?.rows.get(workspaceId)
        if (row?.note === undefined) return
        downloadMarkdownComment(row.title, row.note.text)
      },
      setTag: (workspaceId, tagId) => this.patchWorkspace(workspaceId, { tagId: tagId ?? null }),
      setColor: (workspaceId, colorId) => this.patchWorkspace(workspaceId, { colorId: colorId ?? null }),
      setIcon: (workspaceId, iconId) => this.patchWorkspace(workspaceId, { iconId: iconId ?? null }),
      focusWorkspace: (workspaceId) => {
        this.overlay = undefined
        this.actions.focusWorkspace(workspaceId)
        this.schedule()
      },
      openSession: (sessionId) => {
        this.overlay = undefined
        this.openNativeSession(sessionId)
        this.schedule()
      },
      markRead: async (sessionId) => {
        const status = this.ctx.uiSession.sessionStatus
        if (typeof status.mark !== 'function') throw new Error('Session reading is unavailable')
        await status.mark(sessionId, false)
      },
    }
  }

  start(): void {
    this.ctx.effect(() => this.ctx.locale.register(LOCALE_NS, { en, ru, zh }), 'wvt: locale')
    this.ctx.effect(() => {
      const locale = this.ctx.locale
      if (typeof locale.subscribe !== 'function') return
      return locale.subscribe(() => { if (!this.disposed) this.schedule() })
    }, 'wvt: locale sync')
    const offState = this.stateService.subscribe(() => this.schedule())
    const offTree = this.treePort.subscribe(() => this.schedule())
    this.registerSettingsSection()
    this.registerShellOverlay()
    this.statePort.start()
    this.schedule()
    this.ctx.effect(() => () => {
      offState()
      offTree()
    }, 'wvt: subscriptions')
  }

  dispose(): void {
    this.disposed = true
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    this.host.dispose()
    this.surface.dispose()
    this.treePort.dispose()
    this.stateService.dispose()
    this.statePort.dispose()
    this.storeListeners.clear()
    this.pageListeners.clear()
  }

  private registerShellOverlay(): void {
    registerShellOverlay(this.ctx, {
      subscribe: listener => {
        this.storeListeners.add(listener)
        return () => { this.storeListeners.delete(listener) }
      },
      revision: () => this.revision,
      renderOverlay: () => this.renderOverlay(),
      getStyles: () => BASE_CSS + paletteCss(this.settings?.palette ?? []),
    })
  }

  private registerSettingsSection(): void {
    const page: PageStore = {
      subscribe: (listener: () => void) => {
        this.pageListeners.add(listener)
        return () => { this.pageListeners.delete(listener) }
      },
      getSnapshot: () => this.page,
    }
    this.ctx.effect(() => this.ctx.slots.inject('settings.section', () => this.ctx.slots.register({
      name: 'settings.section',
      id: ROW_ID,
      order: 100,
      locale: LOCALE_NS,
      label: () => this.t('settings.title'),
      inject: () => ({ t: this.t, service: this.stateService, page }),
    }, SettingsSection as never)), 'wvt: settings section')
    this.ctx.effect(() => this.ctx.slots.inject('settings.section.icon', () => this.ctx.slots.register({
      name: 'settings.section.icon',
      id: ROW_ID,
      order: 100,
      locale: LOCALE_NS,
      label: () => this.t('settings.title'),
    }, ((props: { size: number }) => <IconWorkspaceViewTools size={props.size} />) as never)), 'wvt: settings icon')
  }

  private schedule(): void {
    if (this.disposed || this.frame !== undefined) return
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined
      if (this.disposed) return
      try {
        this.flush()
      } catch (error) {
        this.fail(error instanceof Error ? error.message : String(error))
      }
    })
  }

  private flush(): void {
    if (this.failure !== undefined) return
    const stateView = this.stateService.getSnapshot()
    this.currentState = stateView
    const settings = stateView.settings
    this.settings = settings
    const tree = this.treePort.getSnapshot()
    const version = this.ctx.modules.manifest.release?.version
    const locale = this.ctx.locale.getSnapshot().active
    const policy = tree === undefined ? undefined : viewPolicy(tree.view.groupBy)
    const active = stateView.available && stateView.state !== undefined && tree !== undefined && policy?.decorate === true
    this.updatePage({
      ...(version === undefined ? {} : { version }),
      locale,
      contract: policy?.mode === 'flat' ? 'ok' : this.page.contract,
      ...(policy === undefined ? {} : { viewMode: policy.mode }),
      stateStatus: stateView.status,
      ...(stateView.message === undefined ? {} : { stateMessage: stateView.message }),
    })
    if (!active || stateView.state === undefined) {
      this.host.sync(false, settings)
      this.surface.clear()
      this.overlay = undefined
      this.tree = undefined
      this.rows = undefined
      this.notify()
      return
    }
    const projection = projectRows({
      tree,
      preferences: preferencesOfState(stateView.state),
      settings,
      active: true,
    })
    this.rows = projection
    this.tree = tree
    this.host.sync(true, settings)
    this.surface.mount()
    this.surface.apply(projection)
    if (this.overlay !== undefined) {
      const row = projection.rows.get(this.overlay.workspaceId)
      if (row === undefined) this.overlay = undefined
    }
    this.notify()
  }

  private notify(): void {
    this.revision += 1
    for (const listener of this.storeListeners) listener()
  }

  private createFeatureContext(settings: PluginSettings): FeatureContext {
    return {
      settings,
      t: this.t,
      slots: this.slots,
      menus: this.menus,
      actions: this.actions,
      getRow: workspaceId => this.rows?.rows.get(workspaceId),
    }
  }

  private async patchWorkspace(workspaceId: string, patch: WorkspacePatch): Promise<boolean> {
    const result = await this.stateService.patchWorkspace(workspaceId, patch)
    if (!result.ok) {
      this.ctx.logger.warn(`[workspace-view-tools] workspace update failed: ${result.error}`)
      return false
    }
    return true
  }

  private createActions(): FeatureActions {
    return {
      togglePin: (workspaceId) => {
        this.pinTail = this.pinTail.then(async () => {
          const snapshot = this.stateService.getSnapshot()
          if (!snapshot.available || snapshot.state === undefined) return
          const current = snapshot.state.pins
          const pinned = current.includes(workspaceId)
          const pins = pinned
            ? current.filter(id => id !== workspaceId)
            : [workspaceId, ...current.filter(id => id !== workspaceId)]
          const result = await this.stateService.replacePins(pins)
          if (!result.ok) this.ctx.logger.warn(`[workspace-view-tools] pin update failed: ${result.error}`)
        }).catch((reason: unknown) => {
          this.ctx.logger.warn(`[workspace-view-tools] pin update failed: ${reason instanceof Error ? reason.message : String(reason)}`)
        })
      },
      setColor: (workspaceId, colorId) => { void this.patchWorkspace(workspaceId, { colorId: colorId ?? null }) },
      setTag: (workspaceId, tagId) => { void this.patchWorkspace(workspaceId, { tagId: tagId ?? null }) },
      setIcon: (workspaceId, iconId) => { void this.patchWorkspace(workspaceId, { iconId: iconId ?? null }) },
      openTag: (workspaceId, anchor) => {
        const captured = captureAnchor(anchor)
        this.overlay = { kind: 'tag', workspaceId, ...(captured === undefined ? {} : { anchor: captured }) }
        this.schedule()
      },
      openIcon: (workspaceId, anchor) => {
        const captured = captureAnchor(anchor)
        this.overlay = { kind: 'icon', workspaceId, ...(captured === undefined ? {} : { anchor: captured }) }
        this.schedule()
      },
      openStatus: (workspaceId, anchor) => {
        const captured = captureAnchor(anchor)
        this.overlay = { kind: 'status', workspaceId, ...(captured === undefined ? {} : { anchor: captured }) }
        this.schedule()
      },
      openNote: (workspaceId, anchor) => {
        const target = anchor ?? commentAnchorOf(workspaceId)
        const captured = captureAnchor(target)
        this.overlay = { kind: 'note', workspaceId, ...(captured === undefined ? {} : { anchor: captured }) }
        this.schedule()
      },
      editNote: (workspaceId, anchor) => {
        const target = anchor ?? commentAnchorOf(workspaceId)
        const captured = captureAnchor(target)
        this.overlay = { kind: 'note', workspaceId, mode: 'edit', ...(captured === undefined ? {} : { anchor: captured }) }
        this.schedule()
      },
      focusWorkspace: (workspaceId) => {
        const openWorkspace = this.ctx.uiWorkspace?.openWorkspace
        if (openWorkspace === undefined) return
        openWorkspace.call(this.ctx.uiWorkspace, workspaceId).catch((reason: unknown) => {
          this.ctx.logger.warn(`[workspace-view-tools] open workspace failed: ${reason instanceof Error ? reason.message : String(reason)}`)
        })
      },
      openSession: (sessionId) => {
        this.openNativeSession(sessionId)
      },
    }
  }

  private renderSlots(names: readonly SlotName[], row: RowModel): ReactNode {
    if (this.settings === undefined) return null
    const props = { row, settings: this.settings, t: this.t, actions: this.actions }
    return <>{names.map(name => <React.Fragment key={name}>{this.slots.render(name, props)}</React.Fragment>)}</>
  }

  private openNativeSession(sessionId: string): void {
    const target = this.ctx.sessions.subagentAddress?.(sessionId) ?? sessionId
    this.ctx.uiWorkspace?.openSession(target)
  }

  private renderActions(row: RowModel): ReactNode {
    if (this.settings === undefined || !this.settings.featurePins) return null
    return this.renderSlots(PROJECTION_SLOTS.action, row)
  }

  private hoverLines(row: RowModel): readonly HoverStatusLine[] {
    if (this.settings === undefined || row.status === undefined) return []
    return [
      ...statusLines(this.t, row.status.counts),
      ...(row.status.subagentCount > 0 ? [subagentLine(this.t, row.status.subagentCount)] : []),
    ]
  }

  private renderOverlay(): ReactNode {
    if (this.overlay === undefined || this.rows === undefined) return null
    return (
      <OverlayLayer
        overlay={this.overlay}
        rows={this.rows.rows}
        tags={this.settings?.tagPalette ?? []}
        palette={this.settings?.palette ?? []}
        icons={this.settings?.iconPalette ?? []}
        markdown={this.settings?.commentMarkdown ?? true}
        commentDisplay={this.settings?.commentDisplay ?? 'dialog'}
        commentMaxChars={this.settings?.commentMaxChars ?? NOTE_LIMITS.default}
        syntaxHighlight={this.settings?.commentSyntaxHighlight ?? true}
        commentRightClickEdit={this.settings?.commentRightClickEdit ?? true}
        statusDisplay={this.settings?.statusDisplay ?? 'popover'}
        statusCollapse={this.settings?.statusCollapse ?? 'subagents'}
        popoverMovement={this.settings?.popoverMovement ?? 'free'}
        includeSubagents={this.settings?.featureSubagentActivity ?? true}
        {...(this.tree === undefined ? {} : { tree: this.tree })}
        layout={this.layout}
        t={this.t}
        actions={this.overlayActions}
      />
    )
  }

  private updatePage(next: PageSnapshot): void {
    const changed = next.version !== this.page.version
      || next.locale !== this.page.locale
      || next.contract !== this.page.contract
      || next.viewMode !== this.page.viewMode
      || next.failure !== this.page.failure
      || next.stateStatus !== this.page.stateStatus
      || next.stateMessage !== this.page.stateMessage
    if (!changed) return
    this.page = next
    for (const listener of this.pageListeners) listener()
  }

  private fail(message: string): void {
    if (this.failure === message) return
    this.failure = message
    this.ctx.logger.error(`[workspace-view-tools] ${message}`)
    this.host.stopAll()
    this.surface.clear()
    this.overlay = undefined
    this.tree = undefined
    this.rows = undefined
    this.notify()
    this.updatePage({ ...this.page, contract: 'failed', failure: message })
  }
}
