/** CSS-order projection: pinned rows lead, then Host order. */

import type { WorkspaceId, WorkspaceRecord } from '../../shared/types.ts'
import type { WorkspaceGraph } from './graph.ts'
import type { ViewPolicy } from './view-policy.ts'

export const ROOT_ORDER_KEY = '__workspace_roots__'
export const LIST_ORDER_KEY = 'workspace-list'

export function projectOrder(
  graph: WorkspaceGraph,
  pins: readonly WorkspaceId[],
  enabled: boolean,
  policy: ViewPolicy,
): ReadonlyMap<string, readonly WorkspaceId[]> {
  const order = new Map<string, readonly WorkspaceId[]>()
  if (!enabled || pins.length === 0 || policy.pinScope === 'none') return order
  const rank = new Map(pins.map((id, index) => [id, index]))
  const orderGroup = (items: readonly WorkspaceRecord[]): WorkspaceId[] => {
    const pinned: WorkspaceId[] = []
    const rest: WorkspaceId[] = []
    for (const item of items) {
      if (rank.has(item.workspaceId)) pinned.push(item.workspaceId)
      else rest.push(item.workspaceId)
    }
    pinned.sort((left, right) => (rank.get(left) ?? 0) - (rank.get(right) ?? 0))
    return [...pinned, ...rest]
  }
  if (policy.pinScope === 'global') {
    order.set(LIST_ORDER_KEY, orderGroup(graph.items))
    return order
  }
  for (const [parent, items] of graph.children) {
    order.set(parent ?? ROOT_ORDER_KEY, orderGroup(items))
  }
  return order
}
