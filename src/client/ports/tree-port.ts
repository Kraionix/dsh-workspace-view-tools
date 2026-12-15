/** Workspace, Session, and status sources, normalized. */

import type { TreeSnapshot } from '../../shared/types.ts'

export interface TreePort {
  getSnapshot(): TreeSnapshot | undefined
  subscribe(listener: () => void): () => void
}
