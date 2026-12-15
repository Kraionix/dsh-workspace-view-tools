/** Per-Session activity: native status plus direct running subagents. */

import type { SessionId, StatusRecord, StatusState, TreeSnapshot } from '../../shared/types.ts'

const PENDING_KINDS = new Set(['approval', 'plan-review', 'question'])

export interface SessionActivity {
  readonly state?: StatusState
  readonly subagentCount: number
}

/** The same rule as native runningChildCount, over the normalized projection. */
export function runningSubagentCount(tree: TreeSnapshot, parentId: SessionId): number {
  const ids = tree.projectionsBySession.get(parentId)?.subagentIds ?? []
  let count = 0
  for (const id of ids) {
    const status = tree.statuses.get(id)
    const running = status?.running ?? tree.sessions.get(id)?.running
    if (running === true) count += 1
  }
  return count
}

/**
 * Precedence: pending interaction, failed/unread, running parent, running
 * subagent, idle. The count is independent of the state and is dropped when
 * subagent activity is disabled.
 */
export function sessionActivity(
  status: StatusRecord | undefined,
  fallbackRunning: boolean | undefined,
  subagentCount: number,
  includeSubagents: boolean,
): SessionActivity {
  const count = includeSubagents ? subagentCount : 0
  if (status !== undefined) {
    if (PENDING_KINDS.has(status.pendingInteraction?.kind ?? '')) return { state: 'warning', subagentCount: count }
    if (status.completionUnread === true && status.completionFailed === true) return { state: 'error', subagentCount: count }
    if (status.completionUnread === true) return { state: 'done', subagentCount: count }
    if (status.running === true) return { state: 'ongoing', subagentCount: count }
  }
  if (fallbackRunning === true) return { state: 'ongoing', subagentCount: count }
  if (count > 0) return { state: 'ongoing', subagentCount: count }
  return { subagentCount: 0 }
}
