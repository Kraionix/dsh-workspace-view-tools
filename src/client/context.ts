/**
 * Structural mirror of the DSH Client services this plugin uses. The client
 * bundle must not import DSH packages at runtime, so only the members the
 * plugin actually touches are declared here.
 */

import type { Translate } from '../shared/i18n.ts'

export interface Disposer { (): void }

export interface SlotEntryOptions {
  name: string
  key?: string
  id?: string
  order?: number
  label?: () => string
  locale?: string
  inject?: () => unknown
}

export interface SlotRegistry {
  register(options: SlotEntryOptions, component: (props: never) => unknown): Disposer
  inject(name: string, register: () => Disposer): Disposer
  entries(name: string): readonly { options: SlotEntryOptions }[]
  getVersion(name: string): number
  subscribe(name: string, listener: () => void): Disposer
}

export interface LocaleService {
  register(namespace: string, dictionaries: Record<string, Record<string, string>>): Disposer
  bind(namespace: string): Translate
  getSnapshot(): { active: string; revision: number }
}

export interface ConfigSectionSnapshot<T> {
  status: 'loading' | 'ready' | 'unavailable'
  value?: T
  revision?: number
  writable: boolean
}

export interface ConfigFormLike<T> {
  getSnapshot(): ConfigSectionSnapshot<T>
  subscribe(listener: () => void): Disposer
  mutate(ops: readonly { op: 'set'; path: (string | number)[]; value: unknown }[], expectedRevision?: number): Promise<boolean>
}

export interface SettingsNamespaceView {
  ns: string
  schema: unknown
}

export interface DescribeFace {
  getSnapshot(): { view?: { namespaces: readonly SettingsNamespaceView[] } }
  subscribe(listener: () => void): Disposer
  ensure?(): Promise<unknown>
}

export interface ConfigFormsService {
  get<T>(namespace: string): ConfigFormLike<T>
  describe(): DescribeFace
}

export interface Observable<T> {
  getSnapshot(): T
  subscribe(listener: () => void): Disposer
}

export interface RawWorkspace {
  workspaceId: string
  title: string
  path: string
  sessionIds?: readonly string[]
}

export interface RawWorkspaces {
  phase?: string
  items?: readonly RawWorkspace[]
  archivedSessionIds?: readonly string[]
}

export interface RawSession {
  id: string
  title?: string
  origin?: string
  blank?: boolean
  retainedBy?: { mainView?: number }
  running?: boolean
}

export interface RawProjection {
  values?: {
    subagentCatalog?: readonly { id?: unknown }[]
  }
}

export interface RawSessions {
  phase?: string
  byId?: Readonly<Record<string, RawSession>>
  projectionsBySession?: Readonly<Record<string, RawProjection>>
}

export interface RawStatus {
  pendingInteraction?: { kind?: string }
  completionUnread?: boolean
  completionFailed?: boolean
  running?: boolean
}

/** Durable parent/child browsing address, as exposed by the Session Controller. */
export interface RawSubagentAddress {
  parentSessionId: string
  childSessionId: string
  mode: 'one-shot' | 'continuable' | 'unknown'
}

export interface ContextMenuItem {
  id: string
  label: string
  icon?: { key: string }
  separatorBefore?: boolean
  children?: readonly ContextMenuItem[]
  run: () => void
}

export interface ContextMenuSpec {
  id: string
  target: 'workspace'
  order: number
  observe?: () => readonly unknown[]
  resolve: (target: { workspaceId: string }) => readonly ContextMenuItem[]
}

export interface ContextMenusService {
  register(spec: ContextMenuSpec): Disposer
}

export interface ModuleSystemService {
  manifest: { release?: { version?: string } }
}

export interface ClientLogger {
  warn(message: string, error?: unknown): void
  error(message: string, error?: unknown): void
}

export interface ClientContext {
  slots: SlotRegistry
  locale: LocaleService
  configForms: ConfigFormsService
  contextMenus?: ContextMenusService
  workspaces: { list: Observable<RawWorkspaces> }
  sessions: {
    list: Observable<RawSessions>
    subagentAddress?(sessionId: string): RawSubagentAddress | undefined
  }
  uiSession: {
    sessionStatus: Observable<Map<string, RawStatus>> & {
      mark(sessionId: string, unread: boolean): Promise<void>
    }
  }
  uiWorkspace?: {
    openSession(target: string | RawSubagentAddress): void
    openWorkspace?(workspaceId: string): Promise<void>
  }
  modules: ModuleSystemService
  logger: ClientLogger
  effect(run: () => (() => void) | void, label?: string): void
}
