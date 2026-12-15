import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildGraph } from '../../src/client/domain/graph.ts'
import { LIST_ORDER_KEY, ROOT_ORDER_KEY, projectOrder } from '../../src/client/domain/pin-order.ts'
import { viewPolicy } from '../../src/client/domain/view-policy.ts'
import type { WorkspaceRecord } from '../../src/shared/types.ts'

const items: WorkspaceRecord[] = [
  { workspaceId: 'root', title: 'Root', path: '/a', sessionIds: [] },
  { workspaceId: 'a', title: 'A', path: '/a/a', sessionIds: [] },
  { workspaceId: 'b', title: 'B', path: '/a/b', sessionIds: [] },
]
const graph = buildGraph(items)

test('tree pins lead their sibling group and keep Host order for the rest', () => {
  const order = projectOrder(graph, ['b'], true, viewPolicy('workspace-tree'))
  assert.deepEqual(order.get(ROOT_ORDER_KEY), ['root'])
  assert.deepEqual(order.get('root'), ['b', 'a'])
})

test('Workspace-list pins lead globally and unpinned rows keep Host order', () => {
  const order = projectOrder(graph, ['b'], true, viewPolicy('workspace'))
  assert.deepEqual(order.get(LIST_ORDER_KEY), ['b', 'root', 'a'])
})

test('disabled pins and flat view clear the order map', () => {
  assert.equal(projectOrder(graph, ['b'], false, viewPolicy('workspace-tree')).size, 0)
  assert.equal(projectOrder(graph, [], true, viewPolicy('workspace-tree')).size, 0)
  assert.equal(projectOrder(graph, ['b'], true, viewPolicy('flat')).size, 0)
})
