/** Client port for the authoritative Host state document. */

import type { PluginStateDocument, PrunedReferences, StateMutation, ValidationIssue } from '../../shared/types.ts'

export interface HostStateSnapshot {
  readonly status: 'loading' | 'ready' | 'unavailable'
  readonly state?: PluginStateDocument
  readonly message?: string
}

export type StateMutationOutcome =
  | { readonly ok: true; readonly state: PluginStateDocument; readonly changed: boolean; readonly pruned?: PrunedReferences }
  | { readonly ok: false; readonly error: 'conflict'; readonly state: PluginStateDocument }
  | { readonly ok: false; readonly error: 'invalid'; readonly issues: readonly ValidationIssue[] }
  | { readonly ok: false; readonly error: 'unavailable' | 'network'; readonly message: string; readonly state?: PluginStateDocument }

export interface HostStatePort {
  getSnapshot(): HostStateSnapshot
  subscribe(listener: () => void): () => void
  start(): void
  refresh(force?: boolean): Promise<void>
  /** Mutate with an explicit revision fence, or the latest known revision when omitted. */
  mutate(mutation: StateMutation, baseRevision?: number): Promise<StateMutationOutcome>
  dispose(): void
}
