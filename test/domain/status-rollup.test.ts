import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildGraph } from '../../src/client/domain/graph.ts'
import { projectStatus, sessionState } from '../../src/client/domain/status-rollup.ts'
import { viewPolicy } from '../../src/client/domain/view-policy.ts'
import type { SessionRecord, StatusRecord, TreeSnapshot, WorkspaceRecord } from '../../src/shared/types.ts'

const workspace = (id: string, path: string, sessions: string[]): WorkspaceRecord => ({
  workspaceId: id, title: id, path, sessionIds: sessions,
})

test('session state precedence', () => {
  assert.equal(sessionState({ pendingInteraction: { kind: 'approval' } }), 'warning')
  assert.equal(sessionState({ completionUnread: true, completionFailed: true }), 'error')
  assert.equal(sessionState({ completionUnread: true }), 'done')
  assert.equal(sessionState({ running: true }), 'ongoing')
  assert.equal(sessionState({}), undefined)
})

function snapshot(): TreeSnapshot {
  const sessions = new Map<string, SessionRecord>([
    ['s1', { id: 's1', title: 'One' }],
    ['s2', { id: 's2', title: 'Two' }],
  ])
  const statuses = new Map<string, StatusRecord>([
    ['s1', { running: true }],
    ['s2', { completionUnread: true }],
  ])
  return {
    workspaces: [workspace('root', '/a', []), workspace('child', '/a/b', ['s1', 's2'])],
    sessions, statuses, projectionsBySession: new Map(), archivedSessionIds: new Set(), view: { groupBy: 'workspace-tree', archivedFilter: 'default' },
  }
}

test('tree mode rolls child counts into the parent', () => {
  const data = snapshot()
  const entries = projectStatus(data, buildGraph(data.workspaces), viewPolicy(data.view.groupBy), true)
  const root = entries.get('root')
  assert.equal(root?.counts.ongoing, 1)
  assert.equal(root?.counts.done, 1)
  assert.equal(root?.children.length, 1)
  assert.equal(root?.sessions.length, 2)
})

test('flat mode keeps own counts only', () => {
  const base = snapshot()
  const data = { ...base, view: { ...base.view, groupBy: 'workspace' as const } }
  const entries = projectStatus(data, buildGraph(data.workspaces), viewPolicy(data.view.groupBy), true)
  assert.equal(entries.get('root')?.counts.ongoing, 0)
  assert.equal(entries.get('child')?.counts.ongoing, 1)
})

function subagentSnapshot(includeProjection: boolean): TreeSnapshot {
  const sessions = new Map<string, SessionRecord>([
    ['parent', { id: 'parent', title: 'Parent' }],
    ['child', { id: 'child', title: 'Child', origin: 'subagent', running: true }],
  ])
  return {
    workspaces: [workspace('root', '/a', ['parent'])],
    sessions,
    statuses: new Map(),
    projectionsBySession: includeProjection ? new Map([['parent', { subagentIds: ['child'] }]]) : new Map(),
    archivedSessionIds: new Set(),
    view: { groupBy: 'workspace-tree', archivedFilter: 'default' },
  }
}

test('an idle parent with a running subagent becomes ongoing and carries the count', () => {
  const data = subagentSnapshot(true)
  const root = projectStatus(data, buildGraph(data.workspaces), viewPolicy('workspace-tree'), true).get('root')
  assert.equal(root?.counts.ongoing, 1)
  assert.equal(root?.subagentCount, 1)
  assert.equal(root?.sessions[0]?.state, 'ongoing')
  assert.equal(root?.sessions[0]?.subagentCount, 1)
})

test('subagent activity can be switched off without losing running-parent state', () => {
  const data = subagentSnapshot(true)
  const off = projectStatus(data, buildGraph(data.workspaces), viewPolicy('workspace-tree'), false).get('root')
  assert.equal(off?.counts.ongoing, 0)
  assert.equal(off?.subagentCount, 0)

  const running = { ...subagentSnapshot(false), statuses: new Map([['parent', { running: true }]]) }
  const entry = projectStatus(running, buildGraph(running.workspaces), viewPolicy('workspace-tree'), false).get('root')
  assert.equal(entry?.counts.ongoing, 1)
})
