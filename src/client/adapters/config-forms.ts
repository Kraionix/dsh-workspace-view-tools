/** SettingsPort over the Client config-form service, with namespace discovery. */

import { PACKAGE_NAME, ROW_ID } from '../../shared/identity.ts'
import type { ClientContext, ConfigFormLike } from '../context.ts'
import type { SettingsPort, SettingsSnapshot } from '../ports/settings-port.ts'

const SENTINEL_FIELD = 'featurePins'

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

/**
 * Binds the discovered namespace, re-binding when the describe mirror gains
 * or moves it, and forwards writes through the form's revision fence.
 */
export class ConfigFormSettingsPort implements SettingsPort {
  private readonly listeners = new Set<() => void>()
  private namespace: string
  private form: ConfigFormLike<unknown>
  private offForm: () => void
  private readonly offDescribe: () => void

  constructor(private readonly ctx: ClientContext) {
    this.namespace = discoverNamespace(ctx)
    this.form = ctx.configForms.get<unknown>(this.namespace)
    this.offForm = this.form.subscribe(() => this.emit())
    this.offDescribe = ctx.configForms.describe().subscribe(() => this.rebind())
    void ctx.configForms.describe().ensure?.()
  }

  /** Namespace currently read; the settings page shows it in diagnostics. */
  get namespaceId(): string {
    return this.namespace
  }

  getSnapshot(): SettingsSnapshot {
    const snapshot = this.form.getSnapshot()
    return {
      status: snapshot.status,
      ...(snapshot.value === undefined ? {} : { value: snapshot.value }),
      ...(snapshot.revision === undefined ? {} : { revision: snapshot.revision }),
      writable: snapshot.writable,
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  async write(ops: readonly { op: 'set'; path: (string | number)[]; value: unknown }[], revision?: number): Promise<boolean> {
    return this.form.mutate(ops, revision)
  }

  dispose(): void {
    this.offForm()
    this.offDescribe()
    this.listeners.clear()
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
