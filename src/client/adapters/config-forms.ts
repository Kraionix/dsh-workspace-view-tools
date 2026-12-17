/** SettingsPort over the Client config-form service, with namespace discovery. */

import { COMPAT_SETTINGS, STORAGE_KEYS, normalizeCompatValue, type CompatSetting } from '../../shared/defaults.ts'
import { PACKAGE_NAME, ROW_ID } from '../../shared/identity.ts'
import type { ClientContext, ConfigFormLike } from '../context.ts'
import type { SettingsPort, SettingsSnapshot } from '../ports/settings-port.ts'

const SENTINEL_FIELD = 'featurePins'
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

function readJson(storage: StorageLike, key: string): unknown {
  try {
    const raw = storage.getItem(key)
    if (raw === null) return undefined
    return JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

function readLegacyCommentDisplay(storage: StorageLike): unknown {
  const parsed = readJson(storage, STORAGE_KEYS.commentDisplay)
  if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
    return (parsed as { value?: unknown }).value
  }
  return parsed
}

function readCompatValues(storage: StorageLike): Record<string, unknown> {
  const parsed = readJson(storage, STORAGE_KEYS.settingsCompat)
  const values = parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
    ? (parsed as { values?: unknown }).values
    : undefined
  const result: Record<string, unknown> = {}
  if (values !== null && typeof values === 'object' && !Array.isArray(values)) {
    for (const field of COMPAT_SETTINGS) {
      const value = normalizeCompatValue(field, (values as Record<string, unknown>)[field])
      if (value !== undefined) result[field] = value
    }
  }
  if (result.commentDisplay === undefined) {
    const legacy = normalizeCompatValue('commentDisplay', readLegacyCommentDisplay(storage))
    if (legacy !== undefined) result.commentDisplay = legacy
  }
  return result
}

function writeCompatValues(storage: StorageLike, values: Record<string, unknown>): void {
  try {
    storage.setItem(STORAGE_KEYS.settingsCompat, JSON.stringify({ version: 1, values }))
  } catch {
    // Storage may be full or disabled; the in-memory snapshot stays authoritative.
  }
}

function writeLegacyCommentDisplay(storage: StorageLike, value: unknown): void {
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
    if (event.key === STORAGE_KEYS.commentDisplay || event.key === STORAGE_KEYS.settingsCompat || event.key === null) this.emit()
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
    const fallback = snapshot.status === 'ready' && value !== null && typeof value === 'object' && !Array.isArray(value)
      ? readCompatValues(this.storage)
      : {}
    const merged: Record<string, unknown> = {}
    for (const field of COMPAT_SETTINGS) {
      if (this.hostSupportsField(field) || fallback[field] === undefined) continue
      merged[field] = fallback[field]
    }
    return {
      status: snapshot.status,
      ...(value === undefined ? {} : {
        value: Object.keys(merged).length === 0 || value === null || typeof value !== 'object' || Array.isArray(value)
          ? value
          : { ...(value as Record<string, unknown>), ...merged },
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
    const localOps = ops.filter(op => op.path.length === 1 && this.isUnsupportedCompatField(op.path[0]))
    const hostOps = ops.filter(op => !localOps.includes(op))
    if (hostOps.length > 0) {
      const accepted = await this.form.mutate(hostOps, revision)
      if (!accepted) return false
    }
    let changed = false
    if (localOps.length > 0) {
      const values = readCompatValues(this.storage)
      for (const op of localOps) {
        const field = op.path[0] as CompatSetting
        const value = normalizeCompatValue(field, op.value)
        if (value === undefined) continue
        values[field] = value
        if (field === 'commentDisplay') writeLegacyCommentDisplay(this.storage, value)
        changed = true
      }
      if (changed) writeCompatValues(this.storage, values)
    }
    if (changed) {
      this.emit()
    }
    return hostOps.length > 0 || changed || localOps.length === 0
  }

  dispose(): void {
    this.offForm()
    this.offDescribe()
    if (typeof window !== 'undefined') window.removeEventListener('storage', this.onStorage)
    this.listeners.clear()
  }

  private isUnsupportedCompatField(field: string | number | undefined): field is CompatSetting {
    return typeof field === 'string'
      && (COMPAT_SETTINGS as readonly string[]).includes(field)
      && !this.hostSupportsField(field as CompatSetting)
  }

  private hostSupportsField(field: CompatSetting): boolean {
    try {
      const namespaces = this.ctx.configForms.describe().getSnapshot().view?.namespaces ?? []
      const current = namespaces.find(entry => entry.ns === this.namespace)
      return current !== undefined && schemaHasField(current.schema, field)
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
