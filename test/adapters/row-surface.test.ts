import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import React from 'react'
import { DomRowSurface } from '../../src/client/adapters/dom/row-surface.tsx'
import { probeSurfaceContract } from '../../src/client/adapters/dom/selectors.ts'
import { projectRows } from '../../src/client/domain/row-model.ts'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import type { Preferences, RowModel, RowProjection, TreeSnapshot } from '../../src/shared/types.ts'

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 60))

function fixture(): void {
  document.body.innerHTML = `
    <div role="tree" id="tree">
      <div class="groupSection_x" id="sec-root">
        <div data-row-key="workspace:root" role="treeitem" id="row-root">
          <span class="folder_x"></span><span class="projectText_x"><span class="title_x"></span></span>
          <span class="rowActions_x"><button type="button" class="native-menu">…</button></span>
        </div>
      </div>
      <div class="groupSection_x" id="sec-child">
        <div data-row-key="workspace:child" role="treeitem" id="row-child">
          <span class="folder_x"></span><span class="projectText_x"><span class="title_x"></span></span>
          <span class="rowActions_x"><button type="button" class="native-menu">…</button></span>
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

function surfaceWithContent(calls: string[] = []): DomRowSurface {
  return new DomRowSurface({
    getResting: row => React.createElement('span', { 'data-test': 'resting' }, row.title),
    getActions: row => React.createElement('button', { 'data-test': 'action', type: 'button' }, 'pin:' + row.title),
    onContract: () => { calls.push('contract') },
  })
}

test('DOM surface injects widgets, applies colour, archive hide/dim, and order, then cleans up', async () => {
  fixture()
  const calls: string[] = []
  const projection = projectRows({ tree, preferences, settings: DEFAULT_SETTINGS, active: true })
  const surface = surfaceWithContent(calls)
  surface.mount()
  surface.apply(projection)
  await wait()
  surface.apply(projection)
  await wait()
  const treeEl = document.getElementById('tree')!
  const rootRow = document.getElementById('row-root')!
  const childRow = document.getElementById('row-child')!
  const rootSection = document.getElementById('sec-root')!
  const rootActions = rootRow.querySelector<HTMLElement>(':scope > .rowActions_x')!
  const rootResting = rootRow.querySelector<HTMLElement>(':scope > [data-wvt-resting]')!
  const rootActionSlot = rootActions.querySelector<HTMLElement>(':scope > [data-wvt-actions]')!

  assert.equal(calls.includes('contract'), true)
  assert.equal(rootRow.querySelectorAll(':scope > [data-wvt-resting]').length, 1)
  assert.equal(rootActions.querySelectorAll(':scope > [data-wvt-actions]').length, 1)
  assert.equal(rootResting.nextElementSibling, rootActions, 'resting widgets sit before the native action strip')
  assert.equal(rootActionSlot, rootActions.lastElementChild, 'hover actions follow the native controls')
  assert.equal(rootResting.querySelector('[data-test="resting"]')?.textContent, 'Root')
  assert.equal(rootActionSlot.querySelector('[data-test="action"]')?.textContent, 'pin:Root')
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
  assert.ok(document.querySelector('[data-wvt-root]') !== null)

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
  assert.equal(document.querySelectorAll('[data-wvt-resting], [data-wvt-actions], [data-wvt-root]').length, 0)
})

test('DOM surface clears stale decorations and can be mounted again', async () => {
  fixture()
  const projection = projectRows({ tree, preferences, settings: DEFAULT_SETTINGS, active: true })
  const surface = surfaceWithContent()
  surface.mount()
  surface.apply(projection)
  await wait()
  surface.clear()
  await wait()
  assert.equal(document.querySelectorAll('[data-wvt-row]').length, 0)
  assert.equal(document.querySelectorAll('.wvt-hidden').length, 0)
  assert.equal(document.querySelectorAll('.wvt-dim').length, 0)
  assert.equal(document.querySelectorAll('.wvt-order').length, 0)
  assert.equal(document.querySelectorAll('[data-wvt-resting], [data-wvt-actions], [data-wvt-root]').length, 0)

  surface.mount()
  surface.apply(projection)
  await wait()
  assert.equal(document.querySelectorAll('[data-wvt-row]').length, 2)
  assert.equal(document.querySelectorAll('[data-wvt-resting]').length, 2)
  surface.dispose()
})

test('DOM surface removes a row whose projection entry disappears', async () => {
  fixture()
  const projection = projectRows({ tree, preferences, settings: DEFAULT_SETTINGS, active: true })
  const surface = surfaceWithContent()
  surface.mount()
  surface.apply(projection)
  await wait()
  const trimmed: RowProjection = {
    rows: new Map<string, RowModel>([['child', projection.rows.get('child')!]]),
    order: new Map(),
    hidden: new Set(),
    dim: new Set(),
  }
  surface.apply(trimmed)
  await wait()
  assert.equal(document.querySelectorAll('[data-wvt-row]').length, 1)
  const rootRow = document.getElementById('row-root')!
  assert.equal(rootRow.querySelector('[data-wvt-resting]'), null)
  assert.equal(rootRow.querySelector('[data-wvt-actions]'), null)
  assert.equal(document.getElementById('sec-root')!.classList.contains('wvt-hidden'), false)
  surface.dispose()
})

test('the contract probe fails closed when rowActions is missing', () => {
  document.body.innerHTML = '<div role="tree"><div class="groupSection_x"><div data-row-key="workspace:a" role="treeitem"></div></div></div>'
  const probe = probeSurfaceContract(document)
  assert.equal(probe.ok, false)
  assert.equal(probe.ok ? false : probe.ready, true)
})
