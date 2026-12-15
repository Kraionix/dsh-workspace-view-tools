/** The four browser-local preference keys. */

import type { Preferences } from '../../shared/types.ts'

export interface PreferencePort {
  read(): Preferences
  /** Apply a pure change and persist only the keys that moved. */
  update(mutator: (current: Preferences) => Preferences): void
  subscribe(listener: () => void): () => void
}
