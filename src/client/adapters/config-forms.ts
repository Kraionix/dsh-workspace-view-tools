/** SettingsPort over the Client config-form service, with namespace discovery. */

import { STORAGE_KEYS } from '../../shared/defaults.ts'
import { PACKAGE_NAME, ROW_ID } from '../../shared/identity.ts'
import type { CommentDisplayMode } from '../../shared/types.ts'
import type { ClientContext, ConfigFormLike } from '../context.ts'
import type { SettingsPort, SettingsSnapshot } from '../ports/settings-port.ts'

const SENTINEL_FIELD = 'featurePins'
const COMMENT_DISPLAY_FIELD = 'commentDisplay'

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

/** The row config namespace, or the profile row id when discovery fails. */
function discoverNamespace(ctx: ClientContext): string {
  try {
    const view = ctx.configForms.describe().getSnapshot().view
    for (const namespace of view?.namespaces ?? []) {
      if (JSON.stringify(namespace.schema).includes(SENTINEL_FIELD)) return namespace.ns
    }
  } catch {
    // Fall through to the authored row id.
  }
  return ROW_ID
}

/** Whether one described namespace schema declares the given top-level field. */
function schemaHasField(schema: unknown, field: string): boolean {
  if (schema === null || typeof schema !== 'object') return false
  const node = schema as { uid?: number; refs?: Record<string, unknown>; dict?: Record<string, unknown> }
  if (node.dict !== undefined && Object.hasOwn(node.dict, field)) return true
  const root = node.uid === undefined ? undefined : node.refs?.[String(node.uid)]
  if (root === null || typeof root !== 'object') return false
  const dict = (root as { dict?: Record<string, unknown> }).dict
  return dict !== undefined && Object.hasOwn(dict, field)
}

function readLocalCommentDisplay(storage: StorageLike): CommentDisplayMode | undefined {
  try {
    const raw = storage.getItem(STORAGE_KEYS.commentDisplay)
    if (raw === null) return undefined
    const parsed: unknown = JSON.parse(raw)
    const value = parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as { value?: unknown }).value
      : parsed
    return value === 'dialog' || value === 'popover' ? value : undefined
  } catch {
    return undefined
  }
}

function writeLocalCommentDisplay(storage: StorageLike, value: CommentDisplayMode): void {
  try {
    storage.setItem(STORAGE_KEYS.commentDisplay, JSON.stringify({ version: 1, value }))
  } catch {
    // Storage may be full or disabled; the in-memory snapshot stays authoritative.
  }
}

/**
 * Binds the discovered namespace, re-binding when the describe mirror gains
 * or moves it, and forwards writes through the form's revision fence.
 */
export class ConfigFormSettingsPort implements SettingsPort {
  private readonly listeners = new Set<() => void>()
  private readonly storage: StorageLike
  private namespace: string
  private form: ConfigFormLike<unknown>
  private offForm: () => void
  private readonly offDescribe: () => void
  private readonly onStorage = (event: StorageEvent): void => {
    if (event.key === STORAGE_KEYS.commentDisplay || event.key === null) this.emit()
  }

  constructor(private readonly ctx: ClientContext, storage: StorageLike = localStorage) {
    this.storage = storage
    this.namespace = discoverNamespace(ctx)
    this.form = ctx.configForms.get<unknown>(this.namespace)
    this.offForm = this.form.subscribe(() => this.emit())
    this.offDescribe = ctx.configForms.describe().subscribe(() => this.rebind())
    if (typeof window !== 'undefined') window.addEventListener('storage', this.onStorage)
    void ctx.configForms.describe().ensure?.()
  }

  /** Namespace currently read; the settings page shows it in diagnostics. */
  get namespaceId(): string {
    return this.namespace
  }

  getSnapshot(): SettingsSnapshot {
    const snapshot = this.form.getSnapshot()
    const value = snapshot.value
    const local = !this.hostSupportsCommentDisplay() && snapshot.status === 'ready'
      && value !== null && typeof value === 'object' && !Array.isArray(value)
      ? readLocalCommentDisplay(this.storage)
      : undefined
    return {
      status: snapshot.status,
      ...(value === undefined ? {} : {
        value: local === undefined
          ? value
          : { ...(value as Record<string, unknown>), [COMMENT_DISPLAY_FIELD]: local },
      }),
      ...(snapshot.revision === undefined ? {} : { revision: snapshot.revision }),
      writable: snapshot.writable,
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  async write(ops: readonly { op: 'set'; path: (string | number)[]; value: unknown }[], revision?: number): Promise<boolean> {
    if (this.hostSupportsCommentDisplay()) return this.form.mutate(ops, revision)
    const localOps = ops.filter(op => op.path.length === 1 && op.path[0] === COMMENT_DISPLAY_FIELD)
    const hostOps = ops.filter(op => !(op.path.length === 1 && op.path[0] === COMMENT_DISPLAY_FIELD))
    if (hostOps.length > 0) {
      const accepted = await this.form.mutate(hostOps, revision)
      if (!accepted) return false
    }
    const last = localOps[localOps.length - 1]?.value
    if (last === 'dialog' || last === 'popover') {
      writeLocalCommentDisplay(this.storage, last)
      this.emit()
    }
    return true
  }

  dispose(): void {
    this.offForm()
    this.offDescribe()
    if (typeof window !== 'undefined') window.removeEventListener('storage', this.onStorage)
    this.listeners.clear()
  }

  private hostSupportsCommentDisplay(): boolean {
    try {
      const namespaces = this.ctx.configForms.describe().getSnapshot().view?.namespaces ?? []
      const current = namespaces.find(entry => entry.ns === this.namespace)
      return current !== undefined && schemaHasField(current.schema, COMMENT_DISPLAY_FIELD)
    } catch {
      return false
    }
  }

  private rebind(): void {
    const next = discoverNamespace(this.ctx)
    if (next === this.namespace) {
      this.emit()
      return
    }
    this.offForm()
    this.namespace = next
    this.form = this.ctx.configForms.get<unknown>(next)
    this.offForm = this.form.subscribe(() => this.emit())
    this.emit()
  }

  private emit(): void {
    for (const listener of this.listeners) listener()
  }
}

/** Package name is useful in diagnostics; export it without a second import. */
export const SETTINGS_PACKAGE = PACKAGE_NAME
