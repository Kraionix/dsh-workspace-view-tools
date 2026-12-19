/** Snapshot the settings page reads without touching the DSH store. */

export interface PageSnapshot {
  version?: string
  /** Active interface language reported by the locale service. */
  locale?: string
  /** Read-only DOM contract state for the support card. */
  contract: 'pending' | 'ok' | 'failed'
  viewMode?: 'tree' | 'list' | 'flat'
  failure?: string
  stateStatus?: 'loading' | 'ready' | 'unavailable'
  stateMessage?: string
}

export interface PageStore {
  subscribe(listener: () => void): () => void
  getSnapshot(): PageSnapshot
}
