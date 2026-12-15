/** Host settings as the Client sees them. */

export interface SettingsSnapshot {
  status: 'loading' | 'ready' | 'unavailable'
  /** Raw section; normalize before use. */
  value?: unknown
  revision?: number
  writable: boolean
}

export interface SettingsPort {
  getSnapshot(): SettingsSnapshot
  subscribe(listener: () => void): () => void
  /** One atomic write; false when the Host refused or skipped it. */
  write(ops: readonly { op: 'set'; path: (string | number)[]; value: unknown }[], revision?: number): Promise<boolean>
}
