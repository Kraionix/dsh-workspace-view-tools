/** Watch the shipped view-mode key, including same-tab writes that fire no storage event. */

import { DEFAULT_VIEW, STORAGE_KEYS } from '../../shared/defaults.ts'
import type { ViewState } from '../../shared/types.ts'

type ViewStorage = Pick<Storage, 'length' | 'key' | 'getItem'>

/** Read the newest archive view snapshot; malformed or missing data keeps the shipped defaults. */
export function readViewState(storage: ViewStorage = localStorage): ViewState {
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

function sameView(left: ViewState, right: ViewState): boolean {
  return left.groupBy === right.groupBy && left.archivedFilter === right.archivedFilter
}

/**
 * DSH persists the sidebar view mode synchronously in the same document, so no
 * storage event reaches this tab. Poll the tiny view key at a low cadence and
 * re-check on focus; callers only see normalized changes. The adapter never
 * writes the shipped key and never patches Storage or DSH modules.
 */
export class ViewStateWatcher {
  private last: ViewState
  private timer: ReturnType<typeof setInterval> | undefined
  private readonly onWindowChange = (): void => { this.tick() }
  private readonly onVisibility = (): void => {
    if (typeof document === 'undefined' || document.visibilityState !== 'hidden') this.tick()
  }
  private readonly onStorage = (event: StorageEvent): void => {
    if (event.key === null || event.key.startsWith(STORAGE_KEYS.viewPrefix)) this.tick()
  }

  constructor(
    private readonly emit: () => void,
    private readonly storage: ViewStorage = localStorage,
    private readonly pollMs = 250,
  ) {
    this.last = readViewState(this.storage)
  }

  start(): void {
    this.last = readViewState(this.storage)
    if (this.timer !== undefined) return
    this.timer = setInterval(() => { this.tick() }, this.pollMs)
    const timer = this.timer as unknown as { unref?: () => void }
    timer.unref?.()
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.onStorage)
      window.addEventListener('focus', this.onWindowChange)
      window.addEventListener('pageshow', this.onWindowChange)
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibility)
    }
  }

  dispose(): void {
    if (this.timer !== undefined) clearInterval(this.timer)
    this.timer = undefined
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', this.onStorage)
      window.removeEventListener('focus', this.onWindowChange)
      window.removeEventListener('pageshow', this.onWindowChange)
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibility)
    }
  }

  tick(): void {
    const next = readViewState(this.storage)
    if (sameView(next, this.last)) return
    this.last = next
    this.emit()
  }
}
