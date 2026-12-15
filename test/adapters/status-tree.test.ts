import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { StatusTree } from '../../src/client/ui/popovers/StatusTree.tsx'
import type { RowModel, StatusEntry, StatusState } from '../../src/shared/types.ts'

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 40))

const counts = (state: StatusState): Record<StatusState, number> => ({
  warning: state === 'warning' ? 1 : 0, error: state === 'error' ? 1 : 0,
  done: state === 'done' ? 1 : 0, ongoing: state === 'ongoing' ? 1 : 0,
})

const entry = (workspaceId: string, sessions: StatusEntry['ownSessions']): StatusEntry => ({
  workspaceId, counts: sessions.reduce((sum, session) => {
    sum[session.state] += 1
    return sum
  }, { ...counts('warning') }), ownCounts: { ...counts('warning') },
  sessions, ownSessions: sessions, children: [],
  subagentCount: 0,
})

test('status tree renders ARIA rows and routes folder and session clicks', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const session = { id: 's1', title: 'One', state: 'ongoing' as const, workspaceId: 'root', workspaceTitle: 'Root', subagentCount: 0 }
  const root: RowModel = {
    id: 'root', title: 'Root', path: '/root', depth: 0, isRoot: true, pinned: false,
    status: entry('root', [session]), hidden: false, dim: false,
  }
  const rows = new Map([['root', root]])
  const focused: string[] = []
  const opened: string[] = []
  const host = document.getElementById('host')!
  const reactRoot = createRoot(host)
  reactRoot.render(React.createElement(StatusTree, {
    root, rows, t: (key: string) => key,
    focusWorkspace: id => focused.push(id),
    openSession: id => opened.push(id),
  }))
  await wait()
  const tree = host.querySelector('[role="tree"]')
  assert.ok(tree !== null)
  const items = host.querySelectorAll('[role="treeitem"]')
  assert.equal(items.length, 2)
  assert.equal(items[0]?.getAttribute('aria-level'), '1')
  assert.equal(items[1]?.getAttribute('aria-level'), '2')
  ;(items[0] as HTMLElement).click()
  ;(items[1] as HTMLElement).click()
  assert.deepEqual(focused, ['root'])
  assert.deepEqual(opened, ['s1'])
  reactRoot.unmount()
})
