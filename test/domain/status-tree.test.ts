import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildGraph } from '../../src/client/domain/graph.ts'
import { buildStatusTree, collectUnreadSessionIds, flattenStatusTree } from '../../src/client/domain/status-tree.ts'
import { projectStatus } from '../../src/client/domain/status-rollup.ts'
import { viewPolicy } from '../../src/client/domain/view-policy.ts'
import type { RowModel, SessionRecord, StatusEntry, StatusRecord, StatusSession, StatusState, TreeSnapshot, WorkspaceRecord } from '../../src/shared/types.ts'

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

test('the default mode keeps Workspace folders open and respects manual overrides', () => {
  const grandchild = row('grandchild', 'child', entry('grandchild', [session('s3', 'Three', 'done', 'grandchild')]))
  const child = row('child', 'root', entry('child', [session('s2', 'Two', 'ongoing', 'child')], [grandchild.status as StatusEntry]))
  const root = row('root', undefined, entry('root', [session('s1', 'One', 'warning', 'root')], [child.status as StatusEntry]))
  const tree = buildStatusTree('root', new Map([['root', root], ['child', child], ['grandchild', grandchild]]))!
  const open = flattenStatusTree(tree).map(item => item.key)
  assert.ok(open.includes('workspace:grandchild'))
  assert.ok(open.includes('session:s3'))
  const closed = flattenStatusTree(tree, new Map([['workspace:child', false]])).map(item => item.key)
  assert.ok(!closed.includes('workspace:grandchild'))
  assert.ok(!closed.includes('session:s2'))
  const nestedClosed = flattenStatusTree(tree, new Map([['workspace:grandchild', false]])).map(item => item.key)
  assert.ok(!nestedClosed.includes('session:s3'))
})

test('a workspace-list entry without children yields a flat status tree', () => {
  const root = row('root', undefined, entry('root', [session('s1', 'One', 'warning', 'root')]))
  const tree = buildStatusTree('root', new Map([['root', root]]))
  assert.ok(tree !== undefined)
  assert.equal(tree?.children.length, 0)
  assert.equal(flattenStatusTree(tree!, new Map()).filter(item => item.kind === 'session').length, 1)
})

function subagentTree(): TreeSnapshot {
  const workspace: WorkspaceRecord = { workspaceId: 'root', title: 'root', path: '/root', sessionIds: ['parent'] }
  const sessions = new Map<string, SessionRecord>([
    ['parent', { id: 'parent', title: 'Parent' }],
    ['child', { id: 'child', title: 'Child', origin: 'subagent', running: true }],
    ['unread', { id: 'unread', title: 'Unread', origin: 'subagent' }],
    ['grandchild', { id: 'grandchild', title: 'Grandchild', origin: 'subagent', running: true }],
    ['archived', { id: 'archived', title: 'Archived', origin: 'subagent' }],
  ])
  const statuses = new Map<string, StatusRecord>([
    ['unread', { completionUnread: true }],
    ['archived', { completionUnread: true }],
  ])
  return {
    workspaces: [workspace], sessions, statuses,
    projectionsBySession: new Map([
      ['parent', { subagentIds: ['child', 'unread', 'archived'] }],
      ['child', { subagentIds: ['grandchild'] }],
    ]),
    archivedSessionIds: new Set(['archived']),
    view: { groupBy: 'workspace-tree', archivedFilter: 'default' },
  }
}

test('subagent sessions form a collapsible tree and unread collection skips archived nodes', () => {
  const data = subagentTree()
  const entries = projectStatus(data, buildGraph(data.workspaces), viewPolicy('workspace-tree'), true)
  const root = row('root', undefined, entries.get('root'))
  const tree = buildStatusTree('root', new Map([['root', root]]), { tree: data, includeSubagents: true })!
  const parent = tree.sessions[0]!
  assert.equal(parent.subagents.length, 2)
  assert.equal(parent.subagents[0]?.id, 'child')
  assert.equal(parent.subagents[0]?.state, 'ongoing')
  assert.equal(parent.subagents[0]?.children[0]?.id, 'grandchild')
  assert.equal(parent.subagents[1]?.id, 'unread')
  assert.equal(parent.subagents[1]?.state, 'done')
  const collapsed = flattenStatusTree(tree).map(item => item.key)
  assert.deepEqual(collapsed, ['workspace:root', 'session:parent'])
  const open = flattenStatusTree(tree, new Map([['session:parent', true]])).map(item => item.key)
  assert.ok(open.includes('subagent:child'))
  assert.ok(open.includes('subagent:unread'))
  assert.ok(!open.includes('subagent:grandchild'), 'nested subagent groups start collapsed')
  const nested = flattenStatusTree(tree, new Map([['session:parent', true], ['subagent:child', true]])).map(item => item.key)
  assert.ok(nested.includes('subagent:grandchild'))
  assert.deepEqual(collectUnreadSessionIds(tree, data.statuses, data.archivedSessionIds), ['unread'])
})

test('collapse modes change which Workspace branches start open', () => {
  const grandchild = row('grandchild', 'child', entry('grandchild', [session('s3', 'Three', 'done', 'grandchild')]))
  const child = row('child', 'root', entry('child', [session('s2', 'Two', 'ongoing', 'child')], [grandchild.status as StatusEntry]))
  const root = row('root', undefined, entry('root', [session('s1', 'One', 'warning', 'root')], [child.status as StatusEntry]))
  const tree = buildStatusTree('root', new Map([['root', root], ['child', child], ['grandchild', grandchild]]))!
  const all = flattenStatusTree(tree, new Map([['workspace:child', true]]), 0, 'all').map(item => item.key)
  assert.deepEqual(all, ['workspace:root', 'session:s1', 'workspace:child', 'session:s2', 'workspace:grandchild'])
  const top = flattenStatusTree(tree, new Map([['workspace:child', true]]), 0, 'top-folders').map(item => item.key)
  assert.deepEqual(top, ['workspace:root', 'session:s1', 'workspace:child', 'session:s2', 'workspace:grandchild', 'session:s3'])
  const subagents = flattenStatusTree(tree, new Map(), 0, 'subagents').map(item => item.key)
  assert.ok(subagents.includes('workspace:child'))
  assert.ok(subagents.includes('session:s2'))
  assert.ok(subagents.includes('workspace:grandchild'))
  assert.ok(subagents.includes('session:s3'))
  const topCollapsed = flattenStatusTree(tree, new Map(), 0, 'top-folders').map(item => item.key)
  assert.deepEqual(topCollapsed, ['workspace:root', 'session:s1', 'workspace:child'])
  const allCollapsed = flattenStatusTree(tree, new Map(), 0, 'all').map(item => item.key)
  assert.deepEqual(allCollapsed, ['workspace:root', 'session:s1', 'workspace:child'])
})

test('subagent groups follow the collapse-mode defaults independently of folders', () => {
  const data = subagentTree()
  const entries = projectStatus(data, buildGraph(data.workspaces), viewPolicy('workspace-tree'), true)
  const root = row('root', undefined, entries.get('root'))
  const tree = buildStatusTree('root', new Map([['root', root]]), { tree: data, includeSubagents: true })!
  const defaultKeys = flattenStatusTree(tree, new Map(), 0, 'subagents').map(item => item.key)
  assert.deepEqual(defaultKeys, ['workspace:root', 'session:parent'])
  const topKeys = flattenStatusTree(tree, new Map(), 0, 'top-folders').map(item => item.key)
  assert.ok(topKeys.includes('subagent:child'))
  assert.ok(topKeys.includes('subagent:unread'))
  assert.ok(topKeys.includes('subagent:grandchild'), 'subagent groups start open in top-folders mode')
  const allKeys = flattenStatusTree(tree, new Map([['session:parent', true]]), 0, 'all').map(item => item.key)
  assert.ok(allKeys.includes('subagent:child'))
  assert.ok(!allKeys.includes('subagent:grandchild'))
})
