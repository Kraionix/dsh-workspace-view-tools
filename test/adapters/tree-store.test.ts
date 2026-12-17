import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { StoreTreePort } from '../../src/client/adapters/tree-store.ts'
import { ViewStateWatcher } from '../../src/client/adapters/view-state.ts'
import type { TreeSnapshot } from '../../src/shared/types.ts'

test('normalizes native subagent projections and session running fallback', () => {
  const listeners = new Set<() => void>()
  const store = (snapshot: unknown) => ({
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  })
  const ctx = {
    workspaces: { list: store({ phase: 'ready', items: [{ workspaceId: 'root', title: 'Root', path: '/root', sessionIds: ['p'] }], archivedSessionIds: [] }) },
    sessions: {
      list: store({
        phase: 'ready',
        byId: { p: { id: 'p' }, child: { id: 'child', origin: 'subagent', running: true } },
        projectionsBySession: { p: { values: { subagentCatalog: [{ id: 'child' }] } } },
      }),
    },
    uiSession: { sessionStatus: store(new Map()) },
  }
  localStorage.clear()
  const port = new StoreTreePort(ctx as never)
  const snapshot = port.getSnapshot() as TreeSnapshot
  assert.deepEqual(snapshot.projectionsBySession.get('p')?.subagentIds, ['child'])
  assert.equal(snapshot.sessions.get('child')?.running, true)
  assert.equal(snapshot.workspaces[0]?.workspaceId, 'root')
  port.dispose()
})

test('view watcher emits only when the same-tab view key actually changes', () => {
  localStorage.clear()
  localStorage.setItem('dsh.workspace.view.v5', JSON.stringify({ groupBy: 'workspace-tree', archivedFilter: 'default' }))
  let emits = 0
  const watcher = new ViewStateWatcher(() => { emits += 1 })
  watcher.start()
  watcher.tick()
  assert.equal(emits, 0)
  localStorage.setItem('dsh.workspace.view.v5', JSON.stringify({ groupBy: 'flat', archivedFilter: 'default' }))
  watcher.tick()
  assert.equal(emits, 1)
  watcher.tick()
  assert.equal(emits, 1)
  watcher.dispose()
})
