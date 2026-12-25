/** Display-only projection of native archived Session ids into hide/dim sets. */

import type { TreeSnapshot, WorkspaceId } from '../../shared/types.ts'
import type { WorkspaceGraph } from './graph.ts'
import type { ViewPolicy } from './view-policy.ts'

export interface ArchiveProjection {
  readonly hidden: ReadonlySet<WorkspaceId>
  readonly dim: ReadonlySet<WorkspaceId>
}

function visibleCount(total: number, archived: number, filter: TreeSnapshot['view']['archivedFilter']): number {
  if (filter === 'show') return total
  if (filter === 'only') return archived
  return total - archived
}

/** Compute hide/dim sets; never mutates archive state. */
export function projectArchive(tree: TreeSnapshot, graph: WorkspaceGraph, policy: ViewPolicy): ArchiveProjection {
  const archivedIds = tree.archivedSessionIds
  const filter = tree.view.archivedFilter
  const own = new Map<WorkspaceId, { total: number; archived: number }>()
  for (const workspace of graph.items) {
    const total = workspace.sessionIds.length
    const archived = workspace.sessionIds.filter(id => archivedIds.has(id)).length
    own.set(workspace.workspaceId, { total, archived })
  }
  const hidden = new Set<WorkspaceId>()
  const dim = new Set<WorkspaceId>()
  for (const workspace of graph.items) {
    const id = workspace.workspaceId
    const ownCounts = own.get(id) ?? { total: 0, archived: 0 }
    const active = ownCounts.total - ownCounts.archived
    const visible = visibleCount(ownCounts.total, ownCounts.archived, filter)
    if (filter === 'only') {
      // Archived-only lists archives, not the Workspace inventory: a Workspace with no archived Sessions contributes nothing.
      if (ownCounts.archived === 0) hidden.add(id)
    } else if (visible === 0 && ownCounts.archived > 0) hidden.add(id)
    if (ownCounts.total > 0) {
      if (filter === 'only' ? ownCounts.archived > 0 : active === 0) dim.add(id)
    }
  }

  if (policy.archiveAncestors) {
    const hasVisibleDescendant = (workspaceId: WorkspaceId): boolean => {
      for (const child of graph.children.get(workspaceId) ?? []) {
        const base = own.get(child.workspaceId) ?? { total: 0, archived: 0 }
        const visible = visibleCount(base.total, base.archived, filter)
        if (visible > 0 || hasVisibleDescendant(child.workspaceId)) return true
      }
      return false
    }
    for (const id of [...hidden]) {
      if (hasVisibleDescendant(id)) hidden.delete(id)
    }
  }
  return { hidden, dim }
}
