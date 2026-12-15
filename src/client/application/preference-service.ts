/** Cached preferences over the storage port. */

import type { Preferences } from '../../shared/types.ts'
import type { PreferencePort } from '../ports/preference-port.ts'

export class PreferenceService {
  private cache: Preferences
  private readonly listeners = new Set<() => void>()
  private readonly off: () => void

  constructor(private readonly port: PreferencePort) {
    this.cache = port.read()
    this.off = port.subscribe(() => {
      this.cache = port.read()
      for (const listener of this.listeners) listener()
    })
  }

  getSnapshot(): Preferences {
    return this.cache
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  update(mutator: (current: Preferences) => Preferences): void {
    this.port.update(mutator)
  }

  dispose(): void {
    this.off()
    this.listeners.clear()
  }
}
