/** Wires the ports, the feature host, and the native DSH surfaces into one lifetime. */

import React, { type ReactNode } from 'react'
import { PROJECTION_SLOTS } from './slots-list.ts'
import { NOTE_LIMITS } from '../../shared/defaults.ts'
import type { Translate } from '../../shared/i18n.ts'
import type { PluginSettings, RowModel, RowProjection, TreeSnapshot } from '../../shared/types.ts'
import { LOCALE_NS, ROW_ID } from '../../shared/identity.ts'
import { en } from '../i18n/en.ts'
import type { ClientContext } from '../context.ts'
import { viewPolicy } from '../domain/view-policy.ts'
import { projectRows } from '../domain/row-model.ts'
import { FEATURE_MODULES } from '../features/index.ts'
import { FeatureHost } from '../application/feature-host.ts'
import type { FeatureContext } from '../application/feature-types.ts'
import { SettingsService } from '../application/settings-service.ts'
import { statusLines, subagentLine } from '../application/status-summary.ts'
import type { PageSnapshot, PageStore } from '../application/page-store.ts'
import { PreferenceService } from '../application/preference-service.ts'
import { ConfigFormSettingsPort } from '../adapters/config-forms.ts'
import { LocalPreferencePort } from '../adapters/local-preferences.ts'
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

export class Runtime {
  private readonly slots = new SlotRegistryImpl()
  private readonly settingsPort: ConfigFormSettingsPort
  private readonly settingsService: SettingsService
  private readonly prefsPort: LocalPreferencePort
  private readonly preferences: PreferenceService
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
  private failure?: string
  private frame?: number
  private disposed = false
  private revision = 0
  private readonly storeListeners = new Set<() => void>()
  private page: PageSnapshot = { contract: 'pending' }
  private readonly pageListeners = new Set<() => void>()

  constructor(private readonly ctx: ClientContext) {
    this.t = ctx.locale.bind(LOCALE_NS)
    this.settingsPort = new ConfigFormSettingsPort(ctx)
    this.settingsService = new SettingsService(this.settingsPort)
    this.prefsPort = new LocalPreferencePort()
    this.preferences = new PreferenceService(this.prefsPort)
    this.layout = new LocalLayoutPort()
    this.treePort = new StoreTreePort(ctx)
    this.menus = new MenuRegistry(ctx)
    this.surface = new DomRowSurface({
      getResting: row => this.renderSlots(PROJECTION_SLOTS.resting, row),
      getActions: row => this.renderActions(row),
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
      saveNote: (workspaceId, text) => this.prefsPort.update(current => ({
        ...current,
        notes: {
          ...current.notes,
          [workspaceId]: {
            text: text.slice(0, this.settings?.commentMaxChars ?? NOTE_LIMITS.default),
            updatedAt: Date.now(),
          },
        },
      })),
      deleteNote: (workspaceId) => this.prefsPort.update(current => {
        const notes = { ...current.notes }
        delete notes[workspaceId]
        return { ...current, notes }
      }),
      editNote: (workspaceId) => {
        const anchor = this.overlay?.kind === 'note' ? this.overlay.anchor : undefined
        this.overlay = { kind: 'note', workspaceId, mode: 'edit', ...(anchor === undefined ? {} : { anchor }) }
        this.schedule()
      },
      setTag: (workspaceId, tagId) => this.actions.setTag(workspaceId, tagId),
      setColor: (workspaceId, colorId) => this.actions.setColor(workspaceId, colorId),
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
    this.ctx.effect(() => this.ctx.locale.register(LOCALE_NS, { en }), 'wvt: locale')
    const offSettings = this.settingsService.subscribe(() => this.schedule())
    const offPreferences = this.preferences.subscribe(() => this.schedule())
    const offTree = this.treePort.subscribe(() => this.schedule())
    this.registerSettingsSection()
    this.registerShellOverlay()
    this.schedule()
    this.ctx.effect(() => () => {
      offSettings()
      offPreferences()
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
    this.prefsPort.dispose()
    this.settingsService.dispose()
    this.settingsPort.dispose()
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
      label: () => this.t('settings.title'),
      inject: () => ({ t: this.t, service: this.settingsService, page }),
    }, SettingsSection as never)), 'wvt: settings section')
    this.ctx.effect(() => this.ctx.slots.inject('settings.section.icon', () => this.ctx.slots.register({
      name: 'settings.section.icon',
      id: ROW_ID,
      order: 100,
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
    const settingsView = this.settingsService.getSnapshot()
    const settings = settingsView.settings
    this.settings = settings
    const tree = this.treePort.getSnapshot()
    const version = this.ctx.modules.manifest.release?.version
    const policy = tree === undefined ? undefined : viewPolicy(tree.view.groupBy)
    const active = settingsView.available && tree !== undefined && policy?.decorate === true
    this.updatePage({
      ...(version === undefined ? {} : { version }),
      contract: policy?.mode === 'flat' ? 'ok' : this.page.contract,
      ...(policy === undefined ? {} : { viewMode: policy.mode }),
    })
    if (!active) {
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
      preferences: this.preferences.getSnapshot(),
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
      preferences: this.prefsPort,
      t: this.t,
      slots: this.slots,
      menus: this.menus,
      actions: this.actions,
      getRow: (workspaceId) => this.rows?.rows.get(workspaceId),
    }
  }

  private createActions(): FeatureActions {
    return {
      togglePin: (workspaceId) => this.prefsPort.update(current => {
        const pinned = current.pins.includes(workspaceId)
        return {
          ...current,
          pins: pinned ? current.pins.filter(id => id !== workspaceId) : [workspaceId, ...current.pins.filter(id => id !== workspaceId)],
        }
      }),
      setColor: (workspaceId, colorId) => this.prefsPort.update(current => {
        const colors = { ...current.colors }
        if (colorId === undefined) delete colors[workspaceId]
        else colors[workspaceId] = colorId
        return { ...current, colors }
      }),
      setTag: (workspaceId, tagId) => this.prefsPort.update(current => {
        const tags = { ...current.tags }
        if (tagId === undefined) delete tags[workspaceId]
        else tags[workspaceId] = tagId
        return { ...current, tags }
      }),
      openTag: (workspaceId, anchor) => {
        this.overlay = { kind: 'tag', workspaceId, ...(anchor === undefined ? {} : { anchor }) }
        this.schedule()
      },
      openStatus: (workspaceId, anchor) => {
        this.overlay = { kind: 'status', workspaceId, ...(anchor === undefined ? {} : { anchor }) }
        this.schedule()
      },
      openNote: (workspaceId, anchor) => {
        const target = anchor ?? commentAnchorOf(workspaceId)
        this.overlay = { kind: 'note', workspaceId, ...(target === undefined ? {} : { anchor: target }) }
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
        markdown={this.settings?.commentMarkdown ?? true}
        commentDisplay={this.settings?.commentDisplay ?? 'dialog'}
        commentMaxChars={this.settings?.commentMaxChars ?? NOTE_LIMITS.default}
        statusDisplay={this.settings?.statusDisplay ?? 'popover'}
        statusCollapse={this.settings?.statusCollapse ?? 'subagents'}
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
      || next.contract !== this.page.contract
      || next.viewMode !== this.page.viewMode
      || next.failure !== this.page.failure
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
