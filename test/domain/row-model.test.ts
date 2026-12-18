import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import { projectRows } from '../../src/client/domain/row-model.ts'
import type { Preferences, TreeSnapshot } from '../../src/shared/types.ts'

const tree: TreeSnapshot = {
  workspaces: [{ workspaceId: 'root', title: 'Root', path: '/a', sessionIds: [] }],
  sessions: new Map(), statuses: new Map(), projectionsBySession: new Map(), archivedSessionIds: new Set(),
  view: { groupBy: 'workspace', archivedFilter: 'default' },
}
const preferences: Preferences = { pins: ['root'], colors: { root: 'indigo' }, tags: { root: 'focus' }, notes: { root: { text: 'note', updatedAt: 1 } } }

test('features gate row decorations', () => {
  const all = projectRows({ tree, preferences, settings: DEFAULT_SETTINGS, active: true })
  const row = all.rows.get('root')
  assert.equal(row?.pinned, true)
  assert.equal(row?.colorId, 'indigo')
  assert.equal(row?.colorTitle, true)
  assert.equal(row?.iconColor, true)
  assert.equal(row?.tagId, 'focus')
  assert.equal(row?.note?.text, 'note')
})

test('disabled features and the inactive gate hide data', () => {
  const settings = { ...DEFAULT_SETTINGS, featurePins: false, featureArchiveHiding: false, featureFolderColors: false, featureTags: false, featureComments: false }
  const projection = projectRows({ tree, preferences, settings, active: true })
  const row = projection.rows.get('root')
  assert.equal(row?.pinned, false)
  assert.equal(row?.colorId, undefined)
  assert.equal(row?.tagId, undefined)
  assert.equal(row?.note, undefined)
  assert.equal(projection.order.size, 0)

  const suspended = projectRows({ tree, preferences, settings: DEFAULT_SETTINGS, active: false })
  assert.equal(suspended.rows.get('root')?.pinned, false)
})

test('folder icon colour follows Folder colours independently of custom folder icons', () => {
  const iconsOff = projectRows({
    tree, preferences, settings: { ...DEFAULT_SETTINGS, featureFolderIcons: false }, active: true,
  })
  assert.equal(iconsOff.rows.get('root')?.iconId, undefined)
  assert.equal(iconsOff.rows.get('root')?.iconColor, true)
  const colorOff = projectRows({
    tree, preferences, settings: { ...DEFAULT_SETTINGS, folderIconColor: false }, active: true,
  })
  assert.equal(colorOff.rows.get('root')?.iconColor, false)
  const colorsOff = projectRows({
    tree, preferences, settings: { ...DEFAULT_SETTINGS, featureFolderColors: false }, active: true,
  })
  assert.equal(colorsOff.rows.get('root')?.iconColor, undefined)
})

test('unknown stored ids degrade to no value', () => {
  const projection = projectRows({
    tree, preferences: { ...preferences, colors: { root: 'missing' }, tags: { root: 'missing' } },
    settings: DEFAULT_SETTINGS, active: true,
  })
  assert.equal(projection.rows.get('root')?.colorId, undefined)
  assert.equal(projection.rows.get('root')?.tagId, undefined)
})

test('a pinned History-only Workspace stays visible, dimmed, and without status', () => {
  const archivedTree: TreeSnapshot = {
    ...tree,
    workspaces: [{ workspaceId: 'root', title: 'Root', path: '/a', sessionIds: ['s1'] }],
    sessions: new Map([['s1', { id: 's1' }]]),
    archivedSessionIds: new Set(['s1']),
  }
  const projection = projectRows({ tree: archivedTree, preferences, settings: DEFAULT_SETTINGS, active: true })
  const row = projection.rows.get('root')
  assert.ok(row !== undefined)
  assert.equal(row.status?.ownSessions.length, 0)
  assert.equal(row.status?.counts.ongoing, 0)
  assert.equal(row.pinned, true)
  assert.equal(row.hidden, false)
  assert.equal(row.dim, true)
})
