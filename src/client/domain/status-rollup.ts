/** Bottom-up Session status aggregation for Workspace rows. */

import { STATUS_STATES, type StatusChild, type StatusEntry, type StatusRecord, type StatusSession, type StatusState, type TreeSnapshot, type WorkspaceId } from '../../shared/types.ts'
import type { WorkspaceGraph } from './graph.ts'
import type { ViewPolicy } from './view-policy.ts'
import { runningSubagentCount, sessionActivity } from './activity.ts'

const EMPTY: Readonly<Record<StatusState, number>> = Object.freeze({ warning: 0, error: 0, done: 0, ongoing: 0 })

export type Counts = Record<StatusState, number>

export function emptyCounts(): Counts {
  return { ...EMPTY }
}

/** Collapse one Session status into the rollup state, or nothing when idle. */
export function sessionState(status: StatusRecord | undefined): StatusState | undefined {
  return sessionActivity(status, undefined, 0, false).state
}

/** The state shown by the dot: warning > error > done > ongoing. */
export function primaryState(counts: Readonly<Record<StatusState, number>>): StatusState | undefined {
  return STATUS_STATES.find(state => counts[state] > 0)
}

export function totalCounts(counts: Readonly<Record<StatusState, number>>): number {
  return STATUS_STATES.reduce((sum, state) => sum + counts[state], 0)
}

function mergeCounts(target: Counts, source: Readonly<Record<StatusState, number>>): void {
  for (const state of STATUS_STATES) target[state] += source[state]
}

/**
 * One entry per Workspace. In tree mode a folder includes nested folders and
 * their Sessions; otherwise it reports only its own Sessions.
 */
export function projectStatus(
  tree: TreeSnapshot,
  graph: WorkspaceGraph,
  policy: ViewPolicy,
  featureSubagentActivity: boolean,
): ReadonlyMap<WorkspaceId, StatusEntry> {
  const own = new Map<WorkspaceId, StatusEntry>()
  for (const workspace of graph.items) {
    const counts = emptyCounts()
    const sessions: StatusSession[] = []
    let subagentCount = 0
    for (const id of workspace.sessionIds) {
      if (tree.archivedSessionIds.has(id)) continue
      const summary = tree.sessions.get(id)
      if (summary === undefined) continue
      if (summary.origin === 'subagent' || summary.origin === 'side') continue
      if (summary.blank === true) continue
      const activity = sessionActivity(
        tree.statuses.get(id),
        summary.running,
        runningSubagentCount(tree, id),
        featureSubagentActivity,
      )
      if (activity.state === undefined) continue
      const state = activity.state
      counts[state] += 1
      subagentCount += activity.subagentCount
      sessions.push({
        id,
        title: summary.title?.trim() || 'Untitled session',
        state,
        workspaceId: workspace.workspaceId,
        workspaceTitle: workspace.title,
        subagentCount: activity.subagentCount,
      })
    }
    own.set(workspace.workspaceId, {
      workspaceId: workspace.workspaceId,
      counts: { ...counts },
      ownCounts: { ...counts },
      sessions,
      ownSessions: sessions,
      children: [],
      subagentCount,
    })
  }
  if (!policy.aggregate) return own

  const aggregated = new Map<WorkspaceId, StatusEntry>()
  const visit = (workspaceId: WorkspaceId): StatusEntry | undefined => {
    const base = own.get(workspaceId)
    if (base === undefined) return undefined
    const counts = { ...base.counts }
    const sessions: StatusSession[] = [...base.sessions]
    const children: StatusChild[] = []
    let subagentCount = base.subagentCount
    for (const child of graph.children.get(workspaceId) ?? []) {
      const childEntry = visit(child.workspaceId)
      if (childEntry === undefined || totalCounts(childEntry.counts) === 0) continue
      mergeCounts(counts, childEntry.counts)
      sessions.push(...childEntry.sessions)
      subagentCount += childEntry.subagentCount
      children.push({ workspaceId: child.workspaceId, title: child.title, counts: { ...childEntry.counts } })
    }
    const entry: StatusEntry = {
      workspaceId,
      counts,
      ownCounts: { ...base.ownCounts },
      sessions,
      ownSessions: base.ownSessions,
      children,
      subagentCount,
    }
    aggregated.set(workspaceId, entry)
    return entry
  }
  for (const root of graph.roots) visit(root.workspaceId)
  return aggregated
}
