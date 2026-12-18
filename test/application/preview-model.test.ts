import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import type { Translate } from '../../src/shared/i18n.ts'
import {
  allPreviewFeaturesOff, buildPreviewModel, createPreviewFixture, cyclePreviewSessionState,
  filterPreviewFixture, findPreviewSession, markPreviewSessionRead, togglePreviewPin,
  togglePreviewSessionArchive, updatePreviewWorkspace,
} from '../../src/client/application/preview-model.ts'
import { buildScenarioModel, PREVIEW_SCENARIOS, type FeaturePreviewId } from '../../src/client/application/preview-scenarios.ts'

const t: Translate = key => key

test('one fixture catalog feeds every preview surface', () => {
  const fixture = createPreviewFixture(t)
  assert.equal(fixture.workspaces.length, 8)
  assert.equal(fixture.workspaces.reduce((total, workspace) => total + workspace.sessions.length, 0), 11)
  assert.equal(fixture.workspaces.find(workspace => workspace.id === 'ws-design')?.note?.text, 'preview.note.raw')
  assert.equal(fixture.workspaces.find(workspace => workspace.id === 'ws-research')?.pinned, true)
  assert.equal(fixture.workspaces.find(workspace => workspace.id === 'ws-old')?.sessions[0]?.archived, true)
})

test('preview projection uses production settings, pins, backgrounds, and archive state', () => {
  const fixture = createPreviewFixture(t)
  const treeModel = buildPreviewModel(fixture, DEFAULT_SETTINGS, 'show')
  assert.equal(treeModel.projection.rows.get('ws-design')?.colorId, 'indigo')
  assert.equal(treeModel.projection.rows.get('ws-design')?.tagId, 'focus')
  assert.equal(treeModel.projection.rows.get('ws-old')?.dim, true)
  assert.equal(treeModel.projection.order.get('ws-projects')?.[0], 'ws-research')
  assert.equal(treeModel.projection.rows.get('ws-design')?.status?.subagentCount, 2)
  const disabled = buildPreviewModel(fixture, allPreviewFeaturesOff(DEFAULT_SETTINGS), 'show')
  assert.equal(disabled.projection.rows.get('ws-design')?.colorId, undefined)
  assert.equal(disabled.projection.rows.get('ws-design')?.tagId, undefined)
  assert.equal(disabled.projection.rows.get('ws-design')?.note, undefined)
  assert.equal(disabled.projection.rows.get('ws-design')?.status, undefined)
  assert.equal(disabled.projection.rows.get('ws-research')?.pinned, false)
  assert.equal(disabled.projection.rows.get('ws-old')?.dim, false)
})

test('preview fixture carries explicit nested subagents with varied states', () => {
  const fixture = createPreviewFixture(t)
  const model = buildPreviewModel(fixture, DEFAULT_SETTINGS, 'show')
  const review = fixture.workspaces.find(workspace => workspace.id === 'ws-design')?.sessions.find(session => session.id === 's-review')
  assert.equal(review?.subagents.length, 3)
  assert.equal(review?.subagents[0]?.state, 'ongoing')
  assert.equal(review?.subagents[1]?.children[0]?.state, 'error')
  assert.equal(review?.subagents[2]?.state, 'done')
  assert.equal(model.tree.statuses.get('s-review:sub:3')?.completionUnread, true)
  assert.equal(model.tree.sessions.get('s-review:sub:2:1')?.origin, 'subagent')
  assert.equal(model.projection.rows.get('ws-design')?.status?.subagentCount, 2)
  const unread = markPreviewSessionRead(fixture, 's-review:sub:3')
  assert.equal(unread.workspaces.find(workspace => workspace.id === 'ws-design')?.sessions[1]?.subagents[2]?.state, 'idle')
  assert.equal(fixture.workspaces.find(workspace => workspace.id === 'ws-design')?.sessions[1]?.subagents[2]?.state, 'done')
  const ongoing = markPreviewSessionRead(fixture, 's-review:sub:1')
  assert.equal(ongoing, fixture, 'marking a running subagent read is a no-op')
})

test('preview model maps tree/list/flat view modes and recursive node actions work', () => {
  const fixture = createPreviewFixture(t)
  const list = buildPreviewModel(fixture, DEFAULT_SETTINGS, 'show', 'list')
  assert.equal(list.viewMode, 'list')
  assert.equal(list.tree.view.groupBy, 'workspace')
  assert.equal(list.projection.rows.get('ws-design')?.depth, 0)
  const flat = buildPreviewModel(fixture, DEFAULT_SETTINGS, 'show', 'flat')
  assert.equal(flat.tree.view.groupBy, 'flat')
  assert.equal(flat.projection.rows.get('ws-design')?.status, undefined)
  assert.equal(flat.projection.rows.get('ws-design')?.colorId, undefined)
  const located = findPreviewSession(fixture, 's-review:sub:2:1')
  assert.equal(located?.subagent, true)
  assert.equal(located?.workspaceId, 'ws-design')
  const cycled = cyclePreviewSessionState(fixture, located!.workspaceId, 's-review:sub:2:1')
  assert.equal(findPreviewSession(cycled, 's-review:sub:2:1')?.node.state, 'idle')
  const archived = togglePreviewSessionArchive(fixture, located!.workspaceId, 's-review:sub:2:1')
  assert.equal(findPreviewSession(archived, 's-review:sub:2:1')?.node.archived, true)
})

test('preview controller helpers mutate only the local fixture', () => {
  const fixture = createPreviewFixture(t)
  const pinned = togglePreviewPin(fixture, 'ws-design')
  assert.equal(pinned.workspaces.find(workspace => workspace.id === 'ws-design')?.pinned, true)
  assert.equal(fixture.workspaces.find(workspace => workspace.id === 'ws-design')?.pinned, false)
  const colored = updatePreviewWorkspace(fixture, 'ws-design', { colorId: 'teal', tagId: undefined })
  assert.equal(colored.workspaces.find(workspace => workspace.id === 'ws-design')?.colorId, 'teal')
  assert.equal(buildPreviewModel(colored, DEFAULT_SETTINGS, 'show').projection.rows.get('ws-design')?.tagId, undefined)
  const cycled = cyclePreviewSessionState(fixture, 'ws-design', 's-polish')
  assert.equal(cycled.workspaces.find(workspace => workspace.id === 'ws-design')?.sessions[0]?.state, 'warning')
  const archived = togglePreviewSessionArchive(fixture, 'ws-design', 's-polish')
  assert.equal(archived.workspaces.find(workspace => workspace.id === 'ws-design')?.sessions[0]?.archived, true)
  const filtered = filterPreviewFixture(fixture, ['ws-design'], ['s-polish'])
  assert.equal(filtered.workspaces.length, 1)
  assert.deepEqual(filtered.workspaces[0]?.sessions.map(session => session.id), ['s-polish'])
})

test('every settings preview scenario renders one to three sessions from the current draft', () => {
  const draft = {
    ...DEFAULT_SETTINGS,
    palette: DEFAULT_SETTINGS.palette.map(entry => ({ ...entry })),
    tagPalette: DEFAULT_SETTINGS.tagPalette.map(entry => ({ ...entry })),
    iconPalette: DEFAULT_SETTINGS.iconPalette.map(entry => ({ ...entry })),
  }
  const ids = Object.keys(PREVIEW_SCENARIOS) as FeaturePreviewId[]
  assert.equal(ids.length, 21)
  for (const id of ids) {
    const { model, settings } = buildScenarioModel(id, draft, t)
    assert.equal(settings, draft)
    const sessions = model.fixture.workspaces.reduce((total, workspace) => total + workspace.sessions.length, 0)
    assert.ok(sessions >= 1 && sessions <= 3, `${id} has ${sessions} sessions`)
    assert.ok(model.fixture.workspaces.length >= 1, `${id} has workspaces`)
  }
  const pins = buildScenarioModel('pins', draft, t)
  assert.equal(pins.model.projection.rows.get('ws-research')?.pinned, true)
  assert.equal(pins.model.projection.order.get('__workspace_roots__')?.[0], 'ws-research')
  const pinsOff = buildScenarioModel('pins', { ...draft, featurePins: false }, t)
  assert.equal(pinsOff.model.projection.rows.get('ws-research')?.pinned, false)
  const subagents = buildScenarioModel('subagent-activity', draft, t)
  assert.deepEqual(subagents.scenario.sessionIds, ['s-polish', 's-review'])
  assert.equal(subagents.model.projection.rows.get('ws-design')?.status?.subagentCount, 2)
  assert.equal(subagents.model.projection.rows.get('ws-design')?.status?.counts.ongoing, 2)
  const subagentsOff = buildScenarioModel('subagent-activity', { ...draft, featureSubagentActivity: false }, t)
  assert.equal(subagentsOff.model.projection.rows.get('ws-design')?.status?.subagentCount, 0)
  assert.equal(subagentsOff.model.projection.rows.get('ws-design')?.status?.counts.ongoing, 1)
  const archive = buildScenarioModel('archive-hiding', draft, t)
  assert.equal(archive.model.projection.rows.get('ws-old')?.dim, true)
  assert.equal(archive.model.tree.archivedSessionIds.has('s-review'), true)
  assert.equal(archive.model.fixture.workspaces.find(workspace => workspace.id === 'ws-design')?.sessions.find(session => session.id === 's-review')?.archived, true)
  const archiveOff = buildScenarioModel('archive-hiding', { ...draft, featureArchiveHiding: false }, t)
  assert.equal(archiveOff.model.projection.rows.get('ws-old')?.dim, false)
  const palette = buildScenarioModel('palette-editor', draft, t)
  assert.deepEqual(
    palette.model.fixture.workspaces.map(workspace => workspace.colorId),
    draft.palette.slice(0, 3).map(entry => entry.id),
  )
  const tags = buildScenarioModel('tags-editor', draft, t)
  assert.deepEqual(
    tags.model.fixture.workspaces.map(workspace => workspace.tagId),
    draft.tagPalette.slice(0, 2).map(entry => entry.id),
  )
  const selectedPalette = buildScenarioModel('palette-editor', draft, t, 5)
  assert.deepEqual(
    selectedPalette.model.fixture.workspaces.map(workspace => workspace.colorId),
    [draft.palette[6]!.id, draft.palette[5]!.id, draft.palette[7]!.id],
  )
  const selectedTags = buildScenarioModel('tags-editor', draft, t, 4)
  assert.deepEqual(
    selectedTags.model.fixture.workspaces.map(workspace => workspace.tagId),
    [draft.tagPalette[5]!.id, draft.tagPalette[4]!.id],
  )
  const selectedIcons = buildScenarioModel('icons-editor', draft, t, 6)
  assert.deepEqual(
    selectedIcons.model.fixture.workspaces.map(workspace => workspace.iconId),
    [draft.iconPalette[7]!.id, draft.iconPalette[6]!.id, draft.iconPalette[8]!.id],
  )
  const lastPalette = buildScenarioModel('palette-editor', draft, t, draft.palette.length - 1)
  assert.deepEqual(
    lastPalette.model.fixture.workspaces.map(workspace => workspace.colorId),
    [draft.palette[0]!.id, draft.palette[draft.palette.length - 1]!.id, draft.palette[1]!.id],
  )
  const lastTag = buildScenarioModel('tags-editor', draft, t, draft.tagPalette.length - 1)
  assert.deepEqual(
    lastTag.model.fixture.workspaces.map(workspace => workspace.tagId),
    [draft.tagPalette[0]!.id, draft.tagPalette[draft.tagPalette.length - 1]!.id],
  )
  const lastIcon = buildScenarioModel('icons-editor', draft, t, draft.iconPalette.length - 1)
  assert.deepEqual(
    lastIcon.model.fixture.workspaces.map(workspace => workspace.iconId),
    [draft.iconPalette[0]!.id, draft.iconPalette[draft.iconPalette.length - 1]!.id, draft.iconPalette[1]!.id],
  )
  const commentDisplay = buildScenarioModel('comment-display', { ...draft, commentDisplay: 'popover' }, t)
  assert.equal(commentDisplay.settings.commentDisplay, 'popover')
  assert.equal(commentDisplay.scenario.commentPreview, true)
})
