/** The only client port that owns shipped Workspace-row DOM nodes. */

import type { RowProjection } from '../../shared/types.ts'

export interface RowSurface {
  /** Attach to the shipped sidebar; safe to call more than once. */
  mount(): void
  /** Reconcile containers, hooks, and presentation for one projection. */
  apply(projection: RowProjection): void
  /** Remove everything the surface added while keeping it reusable. */
  clear(): void
  /** Remove everything and make the surface final. */
  dispose(): void
}
