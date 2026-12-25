import assert from 'node:assert/strict'
import { test } from 'node:test'
import { projectArchive } from '../../src/client/domain/archive-view.ts'
import { buildGraph } from '../../src/client/domain/graph.ts'
import { viewPolicy } from '../../src/client/domain/view-policy.ts'
import type { TreeSnapshot } from '../../src/shared/types.ts'

function snapshot(archived: string[], filter: TreeSnapshot['view']['archivedFilter'] = 'default'): TreeSnapshot {
  return {
    workspaces: [
      { workspaceId: 'root', title: 'Root', path: '/a', sessionIds: ['s0'] },
      { workspaceId: 'child', title: 'Child', path: '/a/b', sessionIds: ['s1'] },
    ],
    sessions: new Map([['s0', { id: 's0' }], ['s1', { id: 's1' }]]),
    statuses: new Map(),
    projectionsBySession: new Map(),
    archivedSessionIds: new Set(archived),
    view: { groupBy: 'workspace-tree', archivedFilter: filter },
  }
}

test('archive ancestors stay visible while a child has active Sessions', () => {
  const tree = snapshot(['s0'])
  const projected = projectArchive(tree, buildGraph(tree.workspaces), viewPolicy(tree.view.groupBy))
  assert.equal(projected.hidden.has('root'), false, 'active child keeps the ancestor visible')
  assert.equal(projected.hidden.has('child'), false)
})

test('default filter hides a fully archived subtree and dims it', () => {
  const tree = snapshot(['s0', 's1'])
  const projected = projectArchive(tree, buildGraph(tree.workspaces), viewPolicy(tree.view.groupBy))
  assert.equal(projected.hidden.has('root'), true)
  assert.equal(projected.hidden.has('child'), true)
  assert.equal(projected.dim.has('root'), true)
  assert.equal(projected.dim.has('child'), true)
})

test('show and only filters keep rows visible with their own dimming sets', () => {
  for (const filter of ['show', 'only'] as const) {
    const tree = snapshot(['s0', 's1'], filter)
    const projected = projectArchive(tree, buildGraph(tree.workspaces), viewPolicy(tree.view.groupBy))
    assert.equal(projected.hidden.size, 0)
    assert.equal(projected.dim.has('root'), true)
  }
})

test('archived-only hides Workspaces without archived Sessions while keeping archived descendants', () => {
  const tree = snapshot(['s1'], 'only')
  const projected = projectArchive(tree, buildGraph(tree.workspaces), viewPolicy(tree.view.groupBy))
  assert.equal(projected.hidden.has('root'), false, 'an ancestor with a visible archived descendant stays visible')
  assert.equal(projected.hidden.has('child'), false)
  assert.equal(projected.dim.has('child'), true)

  const flat = {
    ...tree,
    workspaces: [
      { workspaceId: 'active', title: 'Active', path: '/active', sessionIds: ['s0'] },
      { workspaceId: 'old', title: 'Old', path: '/old', sessionIds: ['s1'] },
    ],
    view: { groupBy: 'workspace' as const, archivedFilter: 'only' as const },
  }
  const projectedFlat = projectArchive(flat, buildGraph(flat.workspaces), viewPolicy(flat.view.groupBy))
  assert.equal(projectedFlat.hidden.has('active'), true, 'Workspaces without archived Sessions are omitted in archived-only mode')
  assert.equal(projectedFlat.hidden.has('old'), false)
})
