import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildStatusTree, flattenStatusTree } from '../../src/client/domain/status-tree.ts'
import type { RowModel, StatusEntry, StatusSession, StatusState } from '../../src/shared/types.ts'

const counts = (state: StatusState): Record<StatusState, number> => ({
  warning: state === 'warning' ? 1 : 0,
  error: state === 'error' ? 1 : 0,
  done: state === 'done' ? 1 : 0,
  ongoing: state === 'ongoing' ? 1 : 0,
})

const session = (id: string, title: string, state: StatusState, workspaceId: string): StatusSession => ({
  id, title, state, workspaceId, workspaceTitle: workspaceId, subagentCount: 0,
})

const entry = (workspaceId: string, own: StatusSession[], nested: StatusEntry[] = []): StatusEntry => {
  const merged = { ...counts('warning') }
  for (const state of ['warning', 'error', 'done', 'ongoing'] as const) merged[state] = 0
  for (const item of own) merged[item.state] += 1
  for (const child of nested) for (const state of ['warning', 'error', 'done', 'ongoing'] as const) merged[state] += child.counts[state]
  return {
    workspaceId,
    counts: merged,
    ownCounts: { ...merged },
    sessions: [...own, ...nested.flatMap(child => child.sessions)],
    ownSessions: own,
    children: nested.map(child => ({ workspaceId: child.workspaceId, title: child.workspaceId, counts: child.counts })),
    subagentCount: 0,
  }
}

const row = (id: string, parentId: string | undefined, status?: StatusEntry): RowModel => ({
  id, title: id, path: '/' + id, depth: parentId === undefined ? 0 : 1,
  ...(parentId === undefined ? {} : { parentId }), isRoot: parentId === undefined, pinned: false,
  ...(status === undefined ? {} : { status }), hidden: false, dim: false,
})

test('builds a pruned tree and shows every Session exactly once', () => {
  const grandchild = row('grandchild', 'child', entry('grandchild', [session('s3', 'Three', 'done', 'grandchild')]))
  const child = row('child', 'root', entry('child', [session('s2', 'Two', 'ongoing', 'child')], [grandchild.status as StatusEntry]))
  const root = row('root', undefined, entry('root', [session('s1', 'One', 'warning', 'root')], [child.status as StatusEntry]))
  const tree = buildStatusTree('root', new Map([['root', root], ['child', child], ['grandchild', grandchild]]))
  assert.ok(tree !== undefined)
  assert.equal(tree?.sessions.length, 1)
  assert.equal(tree?.children.length, 1)
  assert.equal(tree?.children[0]?.children[0]?.sessions[0]?.id, 's3')
  const visible = flattenStatusTree(tree!, new Map([['grandchild', true]]))
  assert.deepEqual(visible.map(item => item.key), [
    'workspace:root', 'session:s1', 'workspace:child', 'session:s2', 'workspace:grandchild', 'session:s3',
  ])
  const sessionIds = visible.filter(item => item.kind === 'session').map(item => item.id)
  assert.equal(new Set(sessionIds).size, 3)
})

test('default expansion opens the root and its immediate children only', () => {
  const grandchild = row('grandchild', 'child', entry('grandchild', [session('s3', 'Three', 'done', 'grandchild')]))
  const child = row('child', 'root', entry('child', [session('s2', 'Two', 'ongoing', 'child')], [grandchild.status as StatusEntry]))
  const root = row('root', undefined, entry('root', [session('s1', 'One', 'warning', 'root')], [child.status as StatusEntry]))
  const tree = buildStatusTree('root', new Map([['root', root], ['child', child], ['grandchild', grandchild]]))!
  const collapsed = flattenStatusTree(tree).map(item => item.key)
  assert.ok(collapsed.includes('workspace:grandchild'))
  assert.ok(!collapsed.includes('session:s3'))
  const closed = flattenStatusTree(tree, new Map([['child', false]])).map(item => item.key)
  assert.ok(!closed.includes('workspace:grandchild'))
  assert.ok(!closed.includes('session:s2'))
  const expanded = flattenStatusTree(tree, new Map([['grandchild', true]])).map(item => item.key)
  assert.ok(expanded.includes('session:s3'))
})

test('a workspace-list entry without children yields a flat status tree', () => {
  const root = row('root', undefined, entry('root', [session('s1', 'One', 'warning', 'root')]))
  const tree = buildStatusTree('root', new Map([['root', root]]))
  assert.ok(tree !== undefined)
  assert.equal(tree?.children.length, 0)
  assert.equal(flattenStatusTree(tree!, new Map()).filter(item => item.kind === 'session').length, 1)
})
