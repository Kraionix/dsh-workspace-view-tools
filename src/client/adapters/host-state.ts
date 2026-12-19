/** Fetch-based Host state adapter with one-time localStorage migration and visibility sync. */

import { upgradeStoredStateDocument, validateStateDocument } from '../../shared/state.ts'
import type { PluginStateDocument, StateMutation, ValidationIssue } from '../../shared/types.ts'
import type { HostStatePort, HostStateSnapshot, StateMutationOutcome } from '../ports/state-port.ts'
import { readLegacyImportPayload } from './legacy-local-state.ts'

type FetchLike = typeof fetch
type StorageLike = Pick<Storage, 'getItem'>

export interface FetchHostStateOptions {
  readonly url?: string
  readonly fetcher?: FetchLike
  readonly storage?: StorageLike
  readonly pollMs?: number
}

interface WireStateResponse {
  ok?: unknown
  state?: unknown
  error?: unknown
  issues?: unknown
  message?: unknown
  changed?: unknown
  pruned?: unknown
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseState(value: unknown): PluginStateDocument | undefined {
  // Host upgrades stored documents on read; applying the same forward-only
  // migration here tolerates a client reload that lands before the Host half.
  const parsed = validateStateDocument(upgradeStoredStateDocument(value))
  return parsed.ok ? parsed.state : undefined
}

function parseIssues(value: unknown): ValidationIssue[] {
  if (!Array.isArray(value)) return []
  const issues: ValidationIssue[] = []
  for (const item of value) {
    if (isRecord(item) && typeof item.path === 'string' && typeof item.message === 'string') {
      issues.push({ path: item.path, message: item.message })
    }
  }
  return issues
}

export class FetchHostStatePort implements HostStatePort {
  readonly url: string
  private readonly fetcher: FetchLike
  private readonly storage: StorageLike | undefined
  private readonly pollMs: number
  private readonly listeners = new Set<() => void>()
  private snapshot: HostStateSnapshot = { status: 'loading' }
  private started = false
  private disposed = false
  private inFlight?: Promise<void>
  private writeTail: Promise<unknown> = Promise.resolve()
  private timer?: ReturnType<typeof setInterval>
  private migrationChecked = false
  private readonly onFocus = (): void => { void this.refresh() }
  private readonly onVisibility = (): void => {
    if (typeof document === 'undefined' || document.visibilityState !== 'hidden') void this.refresh()
  }

  constructor(options: FetchHostStateOptions = {}) {
    this.url = options.url ?? '/api/workspace-view-tools/state'
    this.fetcher = options.fetcher ?? ((input, init) => fetch(input, init))
    this.storage = options.storage ?? (typeof localStorage === 'undefined' ? undefined : localStorage)
    this.pollMs = options.pollMs ?? 2000
  }

  getSnapshot(): HostStateSnapshot {
    return this.snapshot
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  start(): void {
    if (this.started || this.disposed) return
    this.started = true
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', this.onFocus)
      window.addEventListener('pageshow', this.onFocus)
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility)
    this.timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      void this.refresh()
    }, this.pollMs)
    const timer = this.timer as unknown as { unref?: () => void }
    timer.unref?.()
    void this.refresh(true)
  }

  refresh(force = false): Promise<void> {
    if (this.disposed) return Promise.resolve()
    if (this.inFlight !== undefined) return this.inFlight
    this.inFlight = this.loadOnce().finally(() => { this.inFlight = undefined })
    return this.inFlight
  }

  private async loadOnce(): Promise<void> {
    let response: Response
    try {
      response = await this.fetcher(this.url, {
        method: 'GET',
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
        cache: 'no-store',
      })
    } catch (error) {
      this.setUnavailable('Workspace state request failed: ' + (error instanceof Error ? error.message : String(error)))
      return
    }
    const payload = await readWire(response)
    if (!response.ok || !isRecord(payload) || payload.ok !== true) {
      const message = isRecord(payload) && typeof payload.message === 'string'
        ? payload.message
        : 'Workspace state request failed with status ' + response.status
      this.setUnavailable(message)
      return
    }
    let state = parseState(payload.state)
    if (state === undefined) {
      this.setUnavailable('The Host returned an invalid workspace state document.')
      return
    }
    if (!state.meta.legacyLocalStorageMigrated) {
      const outcome = await this.postMutation({
        baseRevision: state.revision,
        mutation: { kind: 'legacy.import', legacy: readLegacyImportPayload(this.storage) },
      })
      if (!outcome.ok) {
        if (outcome.error === 'conflict') state = outcome.state
        else {
          this.setUnavailable(outcome.error === 'invalid'
            ? 'Legacy workspace state migration was rejected.'
            : outcome.message)
          return
        }
      } else {
        state = outcome.state
      }
    }
    this.migrationChecked = true
    this.applyState(state)
  }

  applyState(state: PluginStateDocument): void {
    if (this.disposed) return
    const current = this.snapshot.state
    if (current !== undefined && state.revision < current.revision) return
    const unchanged = current !== undefined && JSON.stringify(current) === JSON.stringify(state)
    this.snapshot = { status: 'ready', state }
    if (!unchanged) this.emit()
  }

  private setUnavailable(message: string): void {
    if (this.disposed) return
    this.snapshot = { status: 'unavailable', message }
    this.emit()
  }

  mutate(mutation: StateMutation, baseRevision?: number): Promise<StateMutationOutcome> {
    const task = async (): Promise<StateMutationOutcome> => {
      if (this.disposed) return { ok: false, error: 'unavailable', message: 'Workspace state adapter is disposed' }
      const latest = this.snapshot
      if (latest.status !== 'ready' || latest.state === undefined) {
        return { ok: false, error: 'unavailable', message: latest.message ?? 'Workspace state is unavailable' }
      }
      const base = baseRevision ?? latest.state.revision
      const outcome = await this.postMutation({ baseRevision: base, mutation })
      if (outcome.ok) {
        this.applyState(outcome.state)
      } else if (outcome.error === 'conflict') {
        this.applyState(outcome.state)
      } else if (outcome.error === 'unavailable' || outcome.error === 'network') {
        this.setUnavailable(outcome.message)
      } else if (outcome.error === 'invalid') {
        return outcome
      }
      return outcome
    }
    const next = this.writeTail.then(task, task)
    this.writeTail = next.then(() => undefined, () => undefined)
    return next
  }

  private async postMutation(body: { baseRevision: number; mutation: unknown }): Promise<StateMutationOutcome> {
    let response: Response
    try {
      response = await this.fetcher(this.url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
    } catch (error) {
      return { ok: false, error: 'network', message: 'Workspace state request failed: ' + (error instanceof Error ? error.message : String(error)) }
    }
    const payload = await readWire(response)
    const record = isRecord(payload) ? payload : {}
    if (response.ok && record.ok === true) {
      const state = parseState(record.state)
      if (state === undefined) return { ok: false, error: 'unavailable', message: 'The Host returned an invalid workspace state document.' }
      return {
        ok: true,
        state,
        changed: record.changed !== false,
        ...(isRecord(record.pruned) ? { pruned: record.pruned as { colors: number; tags: number; icons: number } } : {}),
      }
    }
    if (response.status === 409) {
      const state = parseState(record.state)
      if (state !== undefined) return { ok: false, error: 'conflict', state }
      return { ok: false, error: 'unavailable', message: 'Workspace state conflict without a readable state document.' }
    }
    if (response.status === 400) {
      return { ok: false, error: 'invalid', issues: parseIssues(record.issues) }
    }
    if (response.status === 503) {
      return { ok: false, error: 'unavailable', message: typeof record.message === 'string' ? record.message : 'Workspace state storage is unavailable.' }
    }
    return { ok: false, error: 'network', message: 'Workspace state request failed with status ' + response.status }
  }

  dispose(): void {
    this.disposed = true
    if (this.timer !== undefined) clearInterval(this.timer)
    this.timer = undefined
    if (typeof window !== 'undefined') {
      window.removeEventListener('focus', this.onFocus)
      window.removeEventListener('pageshow', this.onFocus)
    }
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisibility)
    this.listeners.clear()
  }

  private emit(): void {
    for (const listener of this.listeners) listener()
  }
}

async function readWire(response: Response): Promise<unknown> {
  try {
    const text = await response.text()
    if (text === '') return undefined
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}
