import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DomRowSurface } from '../../src/client/adapters/dom/row-surface.tsx'
import { projectRows } from '../../src/client/domain/row-model.ts'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import type { Preferences, TreeSnapshot } from '../../src/shared/types.ts'

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 60))

function fixture(withFolder = true): void {
  const folder = withFolder ? '<span class="slot_x folder_x"></span>' : ''
  document.body.innerHTML = `
    <div role="tree" id="tree">
      <div class="groupSection_x" id="sec-root">
        <div data-row-key="workspace:root" role="treeitem" id="row-root">
          ${folder}<span class="projectText_x"><span class="title_x"></span></span>
        </div>
      </div>
      <div class="groupSection_x" id="sec-child">
        <div data-row-key="workspace:child" role="treeitem" id="row-child">
          ${folder}<span class="projectText_x"><span class="title_x"></span></span>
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

test('narrow enhancer applies colour, archive hide/dim, and order then cleans up', async () => {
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
  assert.equal(document.querySelectorAll('[data-wvt-resting], [data-wvt-actions], [data-wvt-leading]').length, 0, 'no slot containers or icons are injected here')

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

test('narrow enhancer removes stale decorations when the projection clears', async () => {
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

test('narrow enhancer renders built-in folder icons through the folder slot and cleans up', async () => {
  fixture()
  const diagnostics: string[] = []
  const surface = new DomRowSurface({
    requireFolderSlot: () => true,
    onDiagnostic: message => diagnostics.push(message),
  })
  const withIcon = projectRows({
    tree,
    preferences: { ...preferences, icons: { root: 'star' } },
    settings: DEFAULT_SETTINGS,
    active: true,
  })
  surface.apply(withIcon)
  await wait()
  const rootRow = document.getElementById('row-root')!
  const folder = rootRow.querySelector<HTMLElement>(':scope > .folder_x')!
  const leading = folder.querySelector<HTMLElement>(':scope > [data-wvt-leading]')
  assert.ok(leading !== null)
  assert.equal(leading.querySelector('svg[data-wvt-icon-glyph="star"]') !== null, true)
  assert.equal(rootRow.hasAttribute('data-wvt-icon'), true)
  assert.equal(document.getElementById('row-child')!.hasAttribute('data-wvt-icon'), false)
  assert.deepEqual(diagnostics, [])

  const withoutIcon = projectRows({
    tree,
    preferences: { ...preferences, icons: {} },
    settings: DEFAULT_SETTINGS,
    active: true,
  })
  surface.apply(withoutIcon)
  await wait()
  assert.equal(rootRow.hasAttribute('data-wvt-icon'), false)
  assert.equal(rootRow.querySelector('[data-wvt-leading]'), null)
  surface.dispose()
  assert.equal(document.querySelectorAll('[data-wvt-leading]').length, 0)
})

test('narrow enhancer reports a diagnostic when the folder slot is required but missing', async () => {
  fixture(false)
  const diagnostics: string[] = []
  const surface = new DomRowSurface({
    requireFolderSlot: () => true,
    onDiagnostic: message => diagnostics.push(message),
  })
  const projection = projectRows({
    tree,
    preferences: { ...preferences, icons: { root: 'star' } },
    settings: DEFAULT_SETTINGS,
    active: true,
  })
  surface.apply(projection)
  await wait()
  assert.ok(diagnostics.includes('workspace row has no folder slot'))
  assert.equal(document.getElementById('row-root')!.hasAttribute('data-wvt-icon'), false)
  surface.dispose()
})

test('narrow enhancer keeps folder icon colour independent of folder icons and leaves preview hooks alone', async () => {
  fixture()
  const preview = document.createElement('div')
  preview.id = 'preview'
  preview.innerHTML = '<div data-wvt-row="" data-wvt-color="indigo"><span data-wvt-resting><button data-wvt-anchor="comment">note</button></span></div>'
  document.body.append(preview)
  const surface = new DomRowSurface()
  const iconsOff = projectRows({
    tree,
    preferences,
    settings: { ...DEFAULT_SETTINGS, featureFolderIcons: false },
    active: true,
  })
  surface.apply(iconsOff)
  await wait()
  const rootRow = document.getElementById('row-root')!
  assert.equal(rootRow.hasAttribute('data-wvt-row'), true)
  assert.equal(rootRow.hasAttribute('data-wvt-color-glyph'), true)
  assert.equal(rootRow.hasAttribute('data-wvt-icon'), false)
  assert.ok(preview.querySelector('[data-wvt-row][data-wvt-color="indigo"]') !== null, 'enhancer keeps preview attributes')
  assert.ok(preview.querySelector('[data-wvt-resting] [data-wvt-anchor="comment"]') !== null, 'enhancer keeps preview widgets')
  surface.apply(projectRows({ tree, preferences, settings: { ...DEFAULT_SETTINGS, folderIconColor: false }, active: true }))
  await wait()
  assert.equal(rootRow.hasAttribute('data-wvt-color-glyph'), false)
  assert.ok(preview.querySelector('[data-wvt-row][data-wvt-color="indigo"]') !== null)
  surface.clear()
  await wait()
  assert.equal(rootRow.hasAttribute('data-wvt-row'), false)
  assert.ok(preview.querySelector('[data-wvt-row][data-wvt-color="indigo"]') !== null, 'clear keeps preview attributes')
  assert.ok(preview.querySelector('[data-wvt-resting] [data-wvt-anchor="comment"]') !== null, 'clear keeps preview widgets')
  surface.dispose()
  assert.ok(preview.querySelector('[data-wvt-row][data-wvt-color="indigo"]') !== null)
  preview.remove()
})
