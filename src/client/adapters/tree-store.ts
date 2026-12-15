/** Normalize the shipped stores into one TreeSnapshot. */

import { DEFAULT_VIEW, STORAGE_KEYS } from '../../shared/defaults.ts'
import type { SessionProjection, SessionRecord, StatusRecord, TreeSnapshot, ViewState, WorkspaceRecord } from '../../shared/types.ts'
import type { ClientContext, RawSession, RawStatus } from '../context.ts'
import type { TreePort } from '../ports/tree-port.ts'

/** Read the newest archive view snapshot; malformed or missing data keeps the shipped defaults. */
export function readViewState(storage: Pick<Storage, 'length' | 'key' | 'getItem'> = localStorage): ViewState {
  let bestKey: string | undefined
  let bestVersion = -1
  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (key === null || !key.startsWith(STORAGE_KEYS.viewPrefix)) continue
      const version = Number(key.slice(STORAGE_KEYS.viewPrefix.length).replace(/^v/, ''))
      if (Number.isFinite(version) && version >= bestVersion) {
        bestVersion = version
        bestKey = key
      }
    }
    if (bestKey !== undefined) {
      const raw = JSON.parse(storage.getItem(bestKey) ?? '{}') as {
        groupBy?: unknown
        archivedFilter?: unknown
      }
      return {
        groupBy: raw.groupBy === 'workspace-tree' || raw.groupBy === 'flat' ? raw.groupBy : 'workspace',
        archivedFilter: raw.archivedFilter === 'show' || raw.archivedFilter === 'only' ? raw.archivedFilter : 'default',
      }
    }
  } catch {
    // Fall through to the defaults.
  }
  return DEFAULT_VIEW
}

function toSession(raw: RawSession): SessionRecord {
  return {
    id: raw.id,
    ...(typeof raw.title === 'string' ? { title: raw.title } : {}),
    ...(typeof raw.origin === 'string' ? { origin: raw.origin } : {}),
    ...(raw.blank === true ? { blank: true } : {}),
    ...(typeof raw.retainedBy?.mainView === 'number' ? { retainedByMainView: raw.retainedBy.mainView } : {}),
    ...(raw.running === true ? { running: true } : {}),
  }
}

function toStatus(raw: RawStatus): StatusRecord {
  return {
    ...(raw.pendingInteraction === undefined ? {} : { pendingInteraction: raw.pendingInteraction }),
    ...(raw.completionUnread === true ? { completionUnread: true } : {}),
    ...(raw.completionFailed === true ? { completionFailed: true } : {}),
    ...(raw.running === true ? { running: true } : {}),
  }
}

/** Compose the three shipped observables plus the archive view key. */
export class StoreTreePort implements TreePort {
  private readonly listeners = new Set<() => void>()
  private readonly offs: readonly (() => void)[]
  private readonly onStorage = (event: StorageEvent): void => {
    if (event.key !== null && event.key.startsWith(STORAGE_KEYS.viewPrefix)) this.emit()
  }

  constructor(private readonly ctx: ClientContext) {
    const emit = (): void => { this.emit() }
    this.offs = [
      ctx.workspaces.list.subscribe(emit),
      ctx.sessions.list.subscribe(emit),
      ctx.uiSession.sessionStatus.subscribe(emit),
    ]
    window.addEventListener('storage', this.onStorage)
  }

  getSnapshot(): TreeSnapshot | undefined {
    const workspaces = this.ctx.workspaces.list.getSnapshot()
    const sessions = this.ctx.sessions.list.getSnapshot()
    if (workspaces.phase !== undefined && workspaces.phase !== 'ready') return undefined
    if (sessions.phase !== undefined && sessions.phase !== 'ready') return undefined
    const items: WorkspaceRecord[] = []
    for (const workspace of workspaces.items ?? []) {
      if (typeof workspace.workspaceId !== 'string' || workspace.workspaceId === '') continue
      items.push({
        workspaceId: workspace.workspaceId,
        title: typeof workspace.title === 'string' && workspace.title !== '' ? workspace.title : 'Workspace',
        path: typeof workspace.path === 'string' ? workspace.path : '',
        sessionIds: (workspace.sessionIds ?? []).filter(id => typeof id === 'string'),
      })
    }
    const sessionMap = new Map<string, SessionRecord>()
    for (const [id, raw] of Object.entries(sessions.byId ?? {})) {
      if (typeof id !== 'string' || raw === null || typeof raw !== 'object') continue
      sessionMap.set(id, toSession({ ...raw, id }))
    }
    const projectionsBySession = new Map<string, SessionProjection>()
    for (const [parentId, projection] of Object.entries(sessions.projectionsBySession ?? {})) {
      if (typeof parentId !== 'string' || projection === null || typeof projection !== 'object') continue
      const catalog = projection.values?.subagentCatalog
      if (!Array.isArray(catalog)) continue
      const subagentIds: string[] = []
      for (const entry of catalog) {
        if (entry !== null && typeof entry === 'object' && typeof entry.id === 'string' && entry.id !== '') subagentIds.push(entry.id)
      }
      projectionsBySession.set(parentId, { subagentIds })
    }
    const statusMap = new Map<string, StatusRecord>()
    const rawStatuses = this.ctx.uiSession.sessionStatus.getSnapshot()
    if (rawStatuses instanceof Map) {
      for (const [id, raw] of rawStatuses) {
        if (typeof id === 'string' && raw !== null && typeof raw === 'object') statusMap.set(id, toStatus(raw))
      }
    }
    return {
      workspaces: items,
      sessions: sessionMap,
      statuses: statusMap,
      projectionsBySession,
      archivedSessionIds: new Set((workspaces.archivedSessionIds ?? []).filter(id => typeof id === 'string')),
      view: readViewState(),
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  dispose(): void {
    for (const off of this.offs) off()
    window.removeEventListener('storage', this.onStorage)
    this.listeners.clear()
  }

  private emit(): void {
    for (const listener of this.listeners) listener()
  }
}
