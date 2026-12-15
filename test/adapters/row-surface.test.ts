import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DomRowSurface } from '../../src/client/adapters/dom/row-surface.tsx'
import { projectRows } from '../../src/client/domain/row-model.ts'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import type { Preferences, TreeSnapshot } from '../../src/shared/types.ts'

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 60))

function fixture(): void {
  document.body.innerHTML = `
    <div role="tree" id="tree">
      <div class="groupSection_x" id="sec-root">
        <div data-row-key="workspace:root" role="treeitem" id="row-root">
          <span class="folder_x"></span><span class="projectText_x"><span class="title_x"></span></span>
        </div>
      </div>
      <div class="groupSection_x" id="sec-child">
        <div data-row-key="workspace:child" role="treeitem" id="row-child">
          <span class="folder_x"></span><span class="projectText_x"><span class="title_x"></span></span>
        </div>
      </div>
    </div>`
}

const tree: TreeSnapshot = {
  workspaces: [
    { workspaceId: 'root', title: 'Root', path: '/a', sessionIds: ['s0'] },
    { workspaceId: 'child', title: 'Child', path: '/a/b', sessionIds: ['s1'] },
  ],
  sessions: new Map([['s0', { id: 's0' }], ['s1', { id: 's1' }]]),
  statuses: new Map(),
  projectionsBySession: new Map(),
  archivedSessionIds: new Set(['s0']),
  view: { groupBy: 'workspace', archivedFilter: 'default' },
}
const preferences: Preferences = { pins: ['child'], colors: { root: 'indigo' }, tags: {}, notes: {} }

test('DOM surface applies colour, archive hide/dim, and order then cleans up', async () => {
  fixture()
  const projection = projectRows({ tree, preferences, settings: DEFAULT_SETTINGS, active: true })
  const surface = new DomRowSurface()
  surface.apply(projection)
  await wait()
  const treeEl = document.getElementById('tree')!
  const rootRow = document.getElementById('row-root')!
  const childRow = document.getElementById('row-child')!
  const rootSection = document.getElementById('sec-root')!

  assert.equal(treeEl.classList.contains('wvt-order'), true)
  assert.equal(rootRow.getAttribute('data-wvt-row'), '')
  assert.equal(rootRow.getAttribute('data-wvt-color'), 'indigo')
  assert.equal(rootRow.hasAttribute('data-wvt-color-glyph'), true)
  assert.equal(rootRow.hasAttribute('data-wvt-color-title'), true)
  assert.equal(rootRow.classList.contains('wvt-dim'), true)
  assert.equal(rootSection.classList.contains('wvt-hidden'), true)
  assert.equal(rootSection.style.order, '1')
  assert.equal(document.getElementById('sec-child')!.style.order, '0')
  assert.equal(childRow.hasAttribute('data-wvt-color'), false)
  assert.equal(childRow.classList.contains('wvt-dim'), false)

  surface.dispose()
  assert.equal(treeEl.classList.contains('wvt-order'), false)
  assert.equal(rootRow.hasAttribute('data-wvt-row'), false)
  assert.equal(rootRow.hasAttribute('data-wvt-color'), false)
  assert.equal(rootRow.hasAttribute('data-wvt-color-glyph'), false)
  assert.equal(rootRow.hasAttribute('data-wvt-color-title'), false)
  assert.equal(rootRow.classList.contains('wvt-dim'), false)
  assert.equal(rootSection.classList.contains('wvt-hidden'), false)
  assert.equal(rootSection.style.order, '')
  assert.equal(document.getElementById('sec-child')!.style.order, '')
})

test('DOM surface removes stale decorations when the projection clears', async () => {
  fixture()
  const projection = projectRows({ tree, preferences, settings: DEFAULT_SETTINGS, active: true })
  const surface = new DomRowSurface()
  surface.apply(projection)
  await wait()
  surface.clear()
  await wait()
  assert.equal(document.querySelectorAll('[data-wvt-row]').length, 0)
  assert.equal(document.querySelectorAll('.wvt-hidden').length, 0)
  assert.equal(document.querySelectorAll('.wvt-dim').length, 0)
  assert.equal(document.querySelectorAll('.wvt-order').length, 0)
  surface.dispose()
})
