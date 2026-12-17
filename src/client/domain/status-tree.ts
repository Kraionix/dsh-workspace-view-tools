/**
 * The status-details tree: one Workspace hierarchy where each Session belongs
 * to exactly one node, plus the recursive subagent sessions under a Session.
 * Pure projection over the already-aggregated RowModel entries and TreeSnapshot.
 */

import type {
  RowModel, StatusCollapseMode, StatusEntry, StatusRecord, StatusSession, StatusState, TreeSnapshot, WorkspaceId,
} from '../../shared/types.ts'
import { runningSubagentCount, sessionActivity } from './activity.ts'
import { primaryState, totalCounts, type Counts } from './status-rollup.ts'

export interface StatusSubagentNode {
  id: string
  title: string
  state?: StatusState
  runningChildren: number
  children: readonly StatusSubagentNode[]
}

export interface StatusTreeSession {
  id: string
  title: string
  state: StatusState
  workspaceId: WorkspaceId
  workspaceTitle: string
  subagentCount: number
  subagents: readonly StatusSubagentNode[]
}

export interface StatusTreeNode {
  workspaceId: WorkspaceId
  title: string
  counts: Counts
  state?: StatusState
  sessions: readonly StatusTreeSession[]
  children: readonly StatusTreeNode[]
}

export interface StatusTreeRow {
  key: string
  kind: 'workspace' | 'session' | 'subagent'
  id: string
  title: string
  depth: number
  state?: StatusState
  counts?: Counts
  session?: StatusTreeSession
  subagent?: StatusSubagentNode
  hasChildren: boolean
  expanded: boolean
}

export interface StatusDetailsSource {
  readonly tree: TreeSnapshot
  /** False when the subagent-activity feature is off; subagent groups are then absent. */
  readonly includeSubagents: boolean
}

const STATE_ORDER: Readonly<Record<StatusState, number>> = { warning: 0, error: 1, done: 2, ongoing: 3 }

function sortSessions(sessions: readonly StatusSession[]): StatusSession[] {
  return [...sessions].sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || a.title.localeCompare(b.title))
}

function sessionTitle(title: string | undefined): string {
  return title?.trim() || 'Untitled session'
}

function buildSubagents(
  source: StatusDetailsSource,
  parentId: string,
  seen: ReadonlySet<string>,
): StatusSubagentNode[] {
  const ids = source.tree.projectionsBySession.get(parentId)?.subagentIds ?? []
  const nodes: StatusSubagentNode[] = []
  for (const id of ids) {
    if (seen.has(id) || source.tree.archivedSessionIds.has(id)) continue
    const summary = source.tree.sessions.get(id)
    const activity = sessionActivity(
      source.tree.statuses.get(id),
      summary?.running,
      runningSubagentCount(source.tree, id),
      true,
    )
    const nextSeen = new Set(seen)
    nextSeen.add(id)
    nodes.push({
      id,
      title: sessionTitle(summary?.title),
      ...(activity.state === undefined ? {} : { state: activity.state }),
      runningChildren: activity.subagentCount,
      children: buildSubagents(source, id, nextSeen),
    })
  }
  return nodes
}

/**
 * Build the tree rooted at one Workspace from StatusEntry.children. The entry
 * is populated only in tree mode; workspace-list mode intentionally produces
 * one flat root plus that Workspace's own Sessions. Subagent sessions are
 * resolved from the native parent projection when the source is supplied.
 */
export function buildStatusTree(
  rootId: WorkspaceId,
  rows: ReadonlyMap<WorkspaceId, RowModel>,
  source?: StatusDetailsSource,
): StatusTreeNode | undefined {
  const root = rows.get(rootId)
  if (root?.status === undefined) return undefined
  const visit = (entry: StatusEntry): StatusTreeNode | undefined => {
    const children = entry.children
      .map(child => rows.get(child.workspaceId)?.status)
      .filter((candidate): candidate is StatusEntry => candidate !== undefined)
      .map(visit)
      .filter((child): child is StatusTreeNode => child !== undefined)
      .sort((a, b) => a.title.localeCompare(b.title))
    const sessions: StatusTreeSession[] = sortSessions(entry.ownSessions).map(session => ({
      ...session,
      subagents: source?.includeSubagents === true
        ? buildSubagents(source, session.id, new Set([session.id]))
        : [],
    }))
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

function initialWorkspaceExpanded(depth: number, collapse: StatusCollapseMode): boolean {
  if (depth === 0) return true
  if (collapse === 'all') return false
  if (collapse === 'top-folders') return depth !== 1
  // Only subagent groups are collapsed in the default mode; Workspace folders stay open.
  return true
}

function initialSubagentGroupExpanded(collapse: StatusCollapseMode): boolean {
  return collapse === 'top-folders'
}

/**
 * Flatten the visible part of the tree. Root starts open; deeper branches use
 * the caller overrides and the collapse-mode defaults. Manual overrides are
 * keyed by the node key (workspace:, session:, subagent:).
 */
export function flattenStatusTree(
  tree: StatusTreeNode,
  overrides: ReadonlyMap<string, boolean> = new Map(),
  rootDepth = 0,
  collapse: StatusCollapseMode = 'subagents',
): StatusTreeRow[] {
  const output: StatusTreeRow[] = []

  const visitSubagent = (node: StatusSubagentNode, depth: number): void => {
    const key = 'subagent:' + node.id
    const hasChildren = node.children.length > 0
    const expanded = overrides.get(key) ?? initialSubagentGroupExpanded(collapse)
    output.push({
      key,
      kind: 'subagent',
      id: node.id,
      title: node.title,
      depth,
      ...(node.state === undefined ? {} : { state: node.state }),
      subagent: node,
      hasChildren,
      expanded: hasChildren && expanded,
    })
    if (hasChildren && expanded) for (const child of node.children) visitSubagent(child, depth + 1)
  }

  const visitSession = (session: StatusTreeSession, depth: number): void => {
    const key = 'session:' + session.id
    const hasChildren = session.subagents.length > 0
    const expanded = overrides.get(key) ?? initialSubagentGroupExpanded(collapse)
    output.push({
      key,
      kind: 'session',
      id: session.id,
      title: session.title,
      depth,
      state: session.state,
      session,
      hasChildren,
      expanded: hasChildren && expanded,
    })
    if (hasChildren && expanded) for (const subagent of session.subagents) visitSubagent(subagent, depth + 1)
  }

  const visitWorkspace = (node: StatusTreeNode, depth: number): void => {
    const key = 'workspace:' + node.workspaceId
    const hasChildren = node.children.length > 0 || node.sessions.length > 0
    const expanded = depth === 0
      ? (overrides.get(key) ?? true)
      : (overrides.get(key) ?? initialWorkspaceExpanded(depth, collapse))
    output.push({
      key,
      kind: 'workspace',
      id: node.workspaceId,
      title: node.title,
      depth,
      ...(node.state === undefined ? {} : { state: node.state }),
      counts: node.counts,
      hasChildren,
      expanded: hasChildren && expanded,
    })
    if (!expanded) return
    for (const session of node.sessions) visitSession(session, depth + 1)
    for (const child of node.children) visitWorkspace(child, depth + 1)
  }

  visitWorkspace(tree, rootDepth)
  return output
}

/** Count every Session the tree still shows, pruned or not. */
export function countTreeSessions(tree: StatusTreeNode): number {
  return tree.sessions.length + tree.children.reduce((sum, child) => sum + countTreeSessions(child), 0)
}

function collectUnreadSubagents(
  nodes: readonly StatusSubagentNode[],
  statuses: ReadonlyMap<string, StatusRecord>,
  archived: ReadonlySet<string>,
  output: string[],
): void {
  for (const node of nodes) {
    if (!archived.has(node.id) && statuses.get(node.id)?.completionUnread === true) output.push(node.id)
    collectUnreadSubagents(node.children, statuses, archived, output)
  }
}

/** Unread Session ids represented by a details tree, including subagents; archived Sessions are never marked. */
export function collectUnreadSessionIds(
  tree: StatusTreeNode,
  statuses: ReadonlyMap<string, StatusRecord>,
  archived: ReadonlySet<string>,
): string[] {
  const output: string[] = []
  const visit = (node: StatusTreeNode): void => {
    for (const session of node.sessions) {
      if (!archived.has(session.id) && statuses.get(session.id)?.completionUnread === true) output.push(session.id)
      collectUnreadSubagents(session.subagents, statuses, archived, output)
    }
    for (const child of node.children) visit(child)
  }
  visit(tree)
  return output
}
