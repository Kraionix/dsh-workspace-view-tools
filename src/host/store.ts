/** Host state service: storageDomain durability, serialized revisions, legacy Config bootstrap. */

import { LIMITS } from '../shared/defaults.ts'
import { normalizeSettings } from '../shared/settings.ts'
import { upgradeLegacyDefaults } from '../shared/migration.ts'
import { applyStateMutation, createInitialState, upgradeStoredStateDocument, validateStateDocument } from '../shared/state.ts'
import type { PluginSettings, PluginStateDocument, StateMutation, ValidationIssue } from '../shared/types.ts'
import type { HostContext, HostDomain, HostStorageDomain } from './context.ts'
import { STATE_DOMAIN_SPEC } from './state-schema.ts'

export type ReadyResult =
  | { readonly ok: true; readonly state: PluginStateDocument }
  | { readonly ok: false; readonly message: string }

export type HostMutationResult =
  | { readonly ok: true; readonly state: PluginStateDocument; readonly changed: boolean; readonly pruned?: { colors: number; tags: number; icons: number } }
  | { readonly ok: false; readonly error: 'conflict'; readonly state: PluginStateDocument }
  | { readonly ok: false; readonly error: 'invalid'; readonly issues: readonly ValidationIssue[] }
  | { readonly ok: false; readonly error: 'unavailable'; readonly message: string }

const LEGACY_FIELDS = [
  'featurePins', 'featureArchiveHiding', 'featureIndicators', 'featureRootIndicator',
  'featureSubagentActivity', 'featureFolderColors', 'folderColorTitle',
  'featureTags', 'featureComments', 'commentMarkdown', 'commentDisplay', 'commentMaxChars',
  'statusDisplay', 'statusCollapse', 'palette', 'tagPalette',
] as const

type Raw = Record<string, unknown>

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function configValue(config: unknown, field: string): unknown {
  if (!isRecord(config)) return undefined
  const raw = config[field]
  if (raw !== null && typeof raw === 'object' && typeof (raw as { get?: unknown }).get === 'function') {
    return (raw as { get(): unknown }).get()
  }
  return raw
}

/** Build normalized settings from the 0.1.x Host Config fields, upgrading untouched old defaults. */
export function legacySettingsFromConfig(config: unknown): PluginSettings {
  const raw: Raw = {}
  for (const field of LEGACY_FIELDS) {
    const value = configValue(config, field)
    if (value !== undefined) raw[field] = value
  }
  const legacyGlyph = configValue(config, 'folderColorGlyph')
  if (raw.folderIconColor === undefined && typeof legacyGlyph === 'boolean' && configValue(config, 'folderIconColor') === undefined) {
    raw.folderIconColor = legacyGlyph
  }
  const settings = normalizeSettings(raw)
  return upgradeLegacyDefaults(settings, raw)
}

export class HostStateStore {
  private domain?: HostDomain
  private state?: PluginStateDocument
  private error?: string
  private starting?: Promise<void>
  private ready = false
  private closed = false
  private tail: Promise<unknown> = Promise.resolve()

  constructor(
    private readonly config: unknown,
    private readonly logger?: { warn(message: string, error?: unknown): void; error(message: string, error?: unknown): void },
  ) {}

  /** Open the domain once; never throws to the caller. */
  start(storageDomain: HostStorageDomain): void {
    if (this.starting !== undefined) return
    this.starting = (async () => {
      try {
        const domain = await storageDomain.open(STATE_DOMAIN_SPEC)
        this.domain = domain
        if (this.closed) {
          await domain.close()
          return
        }
        const stored = domain.global.get()
        const parsed = validateStateDocument(upgradeStoredStateDocument(stored))
        if (!parsed.ok) {
          this.error = 'Stored workspace view tools state is invalid: ' + parsed.issues[0]?.path + ' ' + parsed.issues[0]?.message
          this.logger?.error('[workspace-view-tools] ' + this.error)
          return
        }
        const settings = legacySettingsFromConfig(this.config)
        const isBootInitial = parsed.state.revision === 0 && parsed.state.meta.legacyLocalStorageMigrated === false
          && Object.keys(parsed.state.workspaces).length === 0 && parsed.state.pins.length === 0
        this.state = isBootInitial ? createInitialState(settings) : parsed.state
        this.ready = true
      } catch (error) {
        this.error = 'Workspace view tools storage is unavailable: ' + (error instanceof Error ? error.message : String(error))
        this.logger?.error('[workspace-view-tools] ' + this.error, error)
      }
    })()
  }

  async close(): Promise<void> {
    this.closed = true
    await this.starting
    const domain = this.domain
    this.domain = undefined
    this.ready = false
    this.state = undefined
    if (domain !== undefined) {
      try { await domain.close() } catch (error) { this.logger?.warn('[workspace-view-tools] state domain close failed', error) }
    }
  }

  readyState(): ReadyResult {
    if (this.ready && this.state !== undefined) return { ok: true, state: this.state }
    return { ok: false, message: this.error ?? 'Workspace view tools state is still loading' }
  }

  async whenReady(): Promise<ReadyResult> {
    await this.starting
    return this.readyState()
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.tail.then(task, task)
    this.tail = next.then(() => undefined, () => undefined)
    return next
  }

  async mutate(baseRevision: unknown, mutation: StateMutation): Promise<HostMutationResult> {
    await this.starting
    return this.enqueue(async () => {
      const ready = this.readyState()
      if (!ready.ok) return { ok: false, error: 'unavailable', message: ready.message }
      if (typeof baseRevision !== 'number' || !Number.isInteger(baseRevision) || baseRevision < 0) {
        return { ok: false, error: 'invalid', issues: [{ path: 'baseRevision', message: 'expected a non-negative integer' }] }
      }
      if (baseRevision !== ready.state.revision) {
        return { ok: false, error: 'conflict', state: ready.state }
      }
      const applied = applyStateMutation(ready.state, mutation)
      if (!applied.ok) return { ok: false, error: 'invalid', issues: applied.issues }
      if (!applied.changed) {
        return { ok: true, state: ready.state, changed: false, ...(applied.pruned === undefined ? {} : { pruned: applied.pruned }) }
      }
      try {
        if (this.domain === undefined || this.closed) {
          return { ok: false, error: 'unavailable', message: 'Workspace view tools storage is closed' }
        }
        await this.domain.global.set(applied.state)
      } catch (error) {
        const message = 'Saving workspace view tools state failed: ' + (error instanceof Error ? error.message : String(error))
        this.logger?.error('[workspace-view-tools] ' + message, error)
        return { ok: false, error: 'unavailable', message }
      }
      this.state = applied.state
      return { ok: true, state: applied.state, changed: true, ...(applied.pruned === undefined ? {} : { pruned: applied.pruned }) }
    })
  }
}

export const STATE_LIMITS = LIMITS
