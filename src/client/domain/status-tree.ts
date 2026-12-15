/**
 * The status-details tree: one Workspace hierarchy where each Session belongs
 * to exactly one node (its own Workspace's ownSessions). Pure projection over
 * the already-aggregated RowModel entries.
 */

import type { StatusEntry, StatusSession, StatusState, RowModel, WorkspaceId } from '../../shared/types.ts'
import { primaryState, totalCounts, type Counts } from './status-rollup.ts'

export interface StatusTreeNode {
  workspaceId: WorkspaceId
  title: string
  counts: Counts
  state?: StatusState
  sessions: readonly StatusSession[]
  children: readonly StatusTreeNode[]
}

export interface StatusTreeRow {
  key: string
  kind: 'workspace' | 'session'
  id: string
  title: string
  depth: number
  state?: StatusState
  counts?: Counts
  session?: StatusSession
  hasChildren: boolean
  expanded: boolean
}

const STATE_ORDER: Readonly<Record<StatusState, number>> = { warning: 0, error: 1, done: 2, ongoing: 3 }

function sortSessions(sessions: readonly StatusSession[]): StatusSession[] {
  return [...sessions].sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || a.title.localeCompare(b.title))
}

/**
 * Build the tree rooted at one Workspace from StatusEntry.children. The entry
 * is populated only in tree mode; workspace-list mode intentionally produces
 * one flat root plus that Workspace's own Sessions.
 */
export function buildStatusTree(rootId: WorkspaceId, rows: ReadonlyMap<WorkspaceId, RowModel>): StatusTreeNode | undefined {
  const root = rows.get(rootId)
  if (root?.status === undefined) return undefined
  const visit = (entry: StatusEntry): StatusTreeNode | undefined => {
    const children = entry.children
      .map(child => rows.get(child.workspaceId)?.status)
      .filter((candidate): candidate is StatusEntry => candidate !== undefined)
      .map(visit)
      .filter((child): child is StatusTreeNode => child !== undefined)
      .sort((a, b) => a.title.localeCompare(b.title))
    const sessions = sortSessions(entry.ownSessions)
    const counts = entry.counts
    if (sessions.length === 0 && children.length === 0) return undefined
    if (totalCounts(counts) === 0 && children.length === 0) return undefined
    const state = primaryState(counts)
    return {
      workspaceId: entry.workspaceId,
      title: rows.get(entry.workspaceId)?.title ?? entry.workspaceId,
      counts: { ...counts },
      ...(state === undefined ? {} : { state }),
      sessions,
      children,
    }
  }
  return visit(root.status)
}

/**
 * Flatten the visible part of the tree. The root is always open; depth 1 is
 * open by default; deeper branches use the caller's overrides.
 */
export function flattenStatusTree(
  tree: StatusTreeNode,
  overrides: ReadonlyMap<string, boolean> = new Map(),
  rootDepth = 0,
): StatusTreeRow[] {
  const output: StatusTreeRow[] = []
  const visit = (node: StatusTreeNode, depth: number): void => {
    const hasChildren = node.children.length > 0
    const expanded = overrides.get(node.workspaceId) ?? depth <= 1
    const expandedNow = expanded
    output.push({
      key: 'workspace:' + node.workspaceId,
      kind: 'workspace',
      id: node.workspaceId,
      title: node.title,
      depth,
      ...(node.state === undefined ? {} : { state: node.state }),
      counts: node.counts,
      hasChildren,
      expanded: expandedNow,
    })
    if (expandedNow) for (const session of node.sessions) {
      output.push({
        key: 'session:' + session.id,
        kind: 'session',
        id: session.id,
        title: session.title,
        depth: depth + 1,
        state: session.state,
        session,
        hasChildren: false,
        expanded: false,
      })
    }
    if (expandedNow) for (const child of node.children) visit(child, depth + 1)
  }
  visit(tree, rootDepth)
  return output
}

/** Count every Session the tree still shows, pruned or not. */
export function countTreeSessions(tree: StatusTreeNode): number {
  return tree.sessions.length + tree.children.reduce((sum, child) => sum + countTreeSessions(child), 0)
}
