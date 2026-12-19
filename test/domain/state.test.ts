import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_PALETTE, DEFAULT_TAGS, DEFAULT_ICONS, DEFAULT_SETTINGS, LIMITS, NOTE_LIMITS } from '../../src/shared/defaults.ts'
import { parseSettingsStrict, normalizeSettings, validatePaletteDraft, validateTagDraft, validateIconDraft } from '../../src/shared/settings.ts'
import { applyStateMutation, createInitialState, preferencesOfState, readBoundedComment, validateStateDocument } from '../../src/shared/state.ts'
import { countGraphemes, isSingleEmojiGrapheme, truncateGraphemes, validateCommentText, commentByteLimit } from '../../src/shared/text.ts'
import { LEGACY_DEFAULT_PALETTE, LEGACY_DEFAULT_TAGS, applyCompatSettings, isLegacyDefaultPalette, isLegacyDefaultTags, upgradeLegacyDefaults } from '../../src/shared/migration.ts'
import type { PluginStateDocument, WorkspaceMetadata } from '../../src/shared/types.ts'

test('default libraries expose Color Science palette, 16 tags, built-in icons, and preserved ids', () => {
  assert.equal(DEFAULT_PALETTE.length, 14)
  assert.equal(DEFAULT_TAGS.length, 16)
  assert.equal(DEFAULT_ICONS.length, 10)
  for (const id of ['indigo', 'violet', 'teal', 'cyan', 'rose', 'copper', 'slate']) {
    assert.ok(DEFAULT_PALETTE.some(entry => entry.id === id), 'preserved palette id ' + id)
  }
  for (const id of ['focus', 'experiment', 'research', 'idea', 'build', 'design', 'integration', 'urgent', 'progress', 'longterm']) {
    assert.ok(DEFAULT_TAGS.some(entry => entry.id === id), 'preserved tag id ' + id)
  }
  assert.equal(DEFAULT_SETTINGS.commentMaxChars, 8192)
  assert.equal(DEFAULT_SETTINGS.commentSyntaxHighlight, true)
  assert.equal(DEFAULT_SETTINGS.settingsPreviews, true)
  assert.equal(DEFAULT_SETTINGS.featureFolderIcons, true)
  assert.equal(DEFAULT_SETTINGS.popoverMovement, 'free')
  assert.equal(DEFAULT_SETTINGS.previewMode, 'hover')
})

test('grapheme counting, truncation, comments, and single-emoji validation', () => {
  const family = '👨‍👩‍👧‍👦'
  const flag = '🇷🇺'
  const skin = '👍🏽'
  const keycap = '1️⃣'
  for (const glyph of [family, flag, skin, keycap]) {
    assert.equal(countGraphemes(glyph), 1)
    assert.equal(isSingleEmojiGrapheme(glyph), true)
  }
  assert.equal(isSingleEmojiGrapheme('ab'), false)
  assert.equal(isSingleEmojiGrapheme(''), false)
  assert.equal(isSingleEmojiGrapheme('👨‍👩‍👧'), true)
  assert.equal(truncateGraphemes('a' + family + 'b', 2), 'a' + family)
  assert.equal(validateCommentText('  hello  ', 10).value, 'hello')
  assert.equal(validateCommentText('   ', 10).issues.includes('empty'), true)
  const many = '😀'.repeat(300)
  assert.equal(validateCommentText(many, 256).issues.includes('overLimit'), true)
  assert.equal(validateCommentText('a'.repeat(256), 256).ok, true)
  assert.equal(validateCommentText('a'.repeat(257), 256).ok, false)
  assert.equal(validateCommentText('bad\u0000text', 10).issues.includes('control'), true)
  assert.ok(commentByteLimit(8192) >= 8192 * 4)
  assert.equal(countGraphemes('e\u0301'), 1)
})

test('strict settings validation reports paths and accepts a complete valid object', () => {
  const valid = parseSettingsStrict(DEFAULT_SETTINGS)
  assert.equal(valid.ok, true)
  assert.equal(parseSettingsStrict({}).ok, false)
  const missing = parseSettingsStrict({ ...DEFAULT_SETTINGS, featurePins: undefined })
  assert.equal(missing.ok, false)
  if (!missing.ok) assert.ok(missing.issues.some(issue => issue.path === 'featurePins'))
  const unknown = parseSettingsStrict({ ...DEFAULT_SETTINGS, extra: true })
  assert.equal(unknown.ok, false)
  if (!unknown.ok) assert.ok(unknown.issues.some(issue => issue.path === 'extra'))
  const duplicate = parseSettingsStrict({
    ...DEFAULT_SETTINGS,
    palette: [DEFAULT_PALETTE[0], DEFAULT_PALETTE[0]],
  })
  assert.equal(duplicate.ok, false)
  if (!duplicate.ok) assert.ok(duplicate.issues.some(issue => issue.path.startsWith('palette[1].id')))
  const badTag = parseSettingsStrict({ ...DEFAULT_SETTINGS, tagPalette: [{ id: 'x', label: 'X', emoji: 'ab' }] })
  assert.equal(badTag.ok, false)
  const badIcon = parseSettingsStrict({ ...DEFAULT_SETTINGS, iconPalette: [{ id: 'x', label: 'X', icon: 'missing' }] })
  assert.equal(badIcon.ok, false)
  const badMovement = parseSettingsStrict({ ...DEFAULT_SETTINGS, popoverMovement: 'floating' })
  assert.equal(badMovement.ok, false)
  if (!badMovement.ok) assert.ok(badMovement.issues.some(issue => issue.path === 'popoverMovement'))
  const fixed = parseSettingsStrict({ ...DEFAULT_SETTINGS, popoverMovement: 'fixed' })
  assert.equal(fixed.ok, true)
  if (fixed.ok) assert.equal(fixed.settings.popoverMovement, 'fixed')
  const badPreviewMode = parseSettingsStrict({ ...DEFAULT_SETTINGS, previewMode: 'click' })
  assert.equal(badPreviewMode.ok, false)
  if (!badPreviewMode.ok) assert.ok(badPreviewMode.issues.some(issue => issue.path === 'previewMode'))
  const alwaysPreview = parseSettingsStrict({ ...DEFAULT_SETTINGS, previewMode: 'always' })
  assert.equal(alwaysPreview.ok, true)
  if (alwaysPreview.ok) assert.equal(alwaysPreview.settings.previewMode, 'always')
  const tooMany = parseSettingsStrict({
    ...DEFAULT_SETTINGS,
    tagPalette: Array.from({ length: LIMITS.tagEntries + 1 }, (_, i) => ({ id: 't' + i, label: 'T', emoji: '🎯' })),
  })
  assert.equal(tooMany.ok, false)
})

test('permissive normalization fills new fields and draft validators enforce grapheme emoji', () => {
  const settings = normalizeSettings({ featurePins: false })
  assert.equal(settings.featurePins, false)
  assert.equal(settings.featureFolderIcons, true)
  assert.equal(settings.iconPalette.length, DEFAULT_ICONS.length)
  assert.deepEqual(validatePaletteDraft({ id: 'x', label: 'X', light: '#123456', dark: '#000' }, []).dark, 'hex')
  assert.equal(validatePaletteDraft({ id: 'x', label: 'X', light: '#123456', dark: '#abcdef' }, []).dark, undefined)
  assert.equal(validateTagDraft({ id: 'x', label: 'X', emoji: '🎯' }, []).emoji, undefined)
  assert.equal(validateTagDraft({ id: 'x', label: 'X', emoji: 'ab' }, []).emoji, 'emoji')
  assert.equal(validateIconDraft({ id: 'x', label: 'X', icon: 'star' }, []).id, undefined)
})

test('state mutations validate, prune references, patch metadata, and fence notes', () => {
  const initial = createInitialState()
  assert.equal(initial.revision, 0)
  assert.equal(initial.meta.legacyLocalStorageMigrated, false)
  assert.equal(validateStateDocument(initial).ok, true)

  const added = applyStateMutation(initial, { kind: 'workspace.patch', workspaceId: 'ws-1', patch: {
    colorId: 'indigo', tagId: 'focus', iconId: 'star', note: { text: '  hello  ' },
  } }, 1000)
  assert.equal(added.ok, true)
  if (!added.ok) return
  assert.equal(added.state.revision, 1)
  assert.equal(added.state.workspaces['ws-1']?.note?.text, 'hello')
  assert.equal(added.state.workspaces['ws-1']?.note?.updatedAt, 1000)
  assert.equal(preferencesOfState(added.state).icons?.['ws-1'], 'star')

  const invalidRef = applyStateMutation(added.state, { kind: 'workspace.patch', workspaceId: 'ws-1', patch: { colorId: 'ghost' } }, 2000)
  assert.equal(invalidRef.ok, false)
  const overLimit = applyStateMutation(added.state, { kind: 'workspace.patch', workspaceId: 'ws-1', patch: { note: { text: 'x'.repeat(DEFAULT_SETTINGS.commentMaxChars + 1) } } }, 2000)
  assert.equal(overLimit.ok, false)

  const shrunk = applyStateMutation(added.state, { kind: 'settings.replace', settings: {
    ...DEFAULT_SETTINGS,
    palette: DEFAULT_PALETTE.filter(entry => entry.id !== 'indigo'),
    iconPalette: [],
  } }, 3000)
  assert.equal(shrunk.ok, true)
  if (!shrunk.ok) return
  assert.equal(shrunk.pruned?.colors, 1)
  assert.equal(shrunk.pruned?.icons, 1)
  assert.equal(shrunk.state.workspaces['ws-1']?.colorId, undefined)
  assert.equal(shrunk.state.workspaces['ws-1']?.iconId, undefined)
  assert.equal(shrunk.state.workspaces['ws-1']?.tagId, 'focus')

  const clearedNote = applyStateMutation(shrunk.state, { kind: 'workspace.patch', workspaceId: 'ws-1', patch: { note: null, tagId: null } }, 4000)
  assert.equal(clearedNote.ok, true)
  if (clearedNote.ok) {
    assert.equal(clearedNote.state.workspaces['ws-1']?.note, undefined)
    assert.equal(clearedNote.state.workspaces['ws-1'], undefined)
  }

  const legacy = applyStateMutation(createdWithPack((state) => {
    const workspaces: Record<string, WorkspaceMetadata> = { 'ws-2': { note: { text: 'legacy', updatedAt: 5 } } }
    return { ...state, workspaces }
  }), { kind: 'legacy.import', legacy: {
    pins: ['ws-1', 'ws-1'], colors: { 'ws-1': 'teal', 'ws-2': 'ghost' }, tags: { 'ws-1': 'focus' },
    notes: { 'ws-1': { text: 'old note', updatedAt: 7 }, 'ws-2': { text: 'ignored newer', updatedAt: 8 } },
    settingsCompat: { commentDisplay: 'popover', commentMaxChars: 400 },
  } }, 5000)
  assert.equal(legacy.ok, true)
  if (legacy.ok) {
    assert.equal(legacy.state.meta.legacyLocalStorageMigrated, true)
    assert.deepEqual(legacy.state.pins, ['ws-1'])
    assert.equal(legacy.state.workspaces['ws-1']?.colorId, 'teal')
    assert.equal(legacy.state.workspaces['ws-2']?.colorId, undefined)
    assert.equal(legacy.state.workspaces['ws-1']?.note?.text, 'old note')
    assert.equal(legacy.state.workspaces['ws-2']?.note?.text, 'legacy')
    assert.equal(legacy.state.settings.commentDisplay, 'popover')
    assert.equal(legacy.state.settings.commentMaxChars, 400)
    const repeat = applyStateMutation(legacy.state, { kind: 'legacy.import', legacy: { pins: ['ws-3'], colors: {}, tags: {}, notes: {} } }, 6000)
    assert.equal(repeat.ok, true)
    if (repeat.ok) assert.equal(repeat.changed, false)
  }
})

function createdWithPack(mutate: (state: PluginStateDocument) => PluginStateDocument): PluginStateDocument {
  return mutate(createInitialState())
}

test('state import validates the full document and bounded read truncates over-limit notes', () => {
  const imported = applyStateMutation(createInitialState(), { kind: 'state.import', state: {
    ...createInitialState(DEFAULT_SETTINGS),
    revision: 99,
    pins: ['ws-1'],
    workspaces: { 'ws-1': { note: { text: 'state note', updatedAt: 123 } } },
  } }, 1000)
  assert.equal(imported.ok, true)
  if (!imported.ok) return
  assert.equal(imported.state.revision, 1)
  assert.equal(imported.state.meta.legacyLocalStorageMigrated, true)
  assert.equal(imported.state.workspaces['ws-1']?.note?.text, 'state note')
  const bad = applyStateMutation(createInitialState(), { kind: 'state.import', state: {
    ...createInitialState(DEFAULT_SETTINGS), workspaces: { 'ws-1': { colorId: 'ghost' } },
  } }, 1000)
  assert.equal(bad.ok, false)

  const longText = 'x'.repeat(500)
  const bounded = {
    ...imported.state,
    settings: { ...imported.state.settings, commentMaxChars: 256 },
    workspaces: { 'ws-1': { note: { text: longText, updatedAt: 50 } } },
  }
  const read = readBoundedComment(bounded, 'ws-1', 'Title')
  assert.equal(read.limit, 256)
  assert.equal(read.comment?.truncated, true)
  assert.equal(read.comment?.overLimit, true)
  assert.equal(read.comment?.originalGraphemes, 500)
  assert.equal(read.comment?.text.length, 256)
  assert.equal(readBoundedComment(imported.state, 'missing', 'Title').comment, null)
})

test('migration upgrades untouched defaults and applies compat values', () => {
  const old = normalizeSettings({
    ...DEFAULT_SETTINGS,
    palette: LEGACY_DEFAULT_PALETTE,
    tagPalette: LEGACY_DEFAULT_TAGS,
    iconPalette: DEFAULT_ICONS,
  })
  assert.equal(isLegacyDefaultPalette(LEGACY_DEFAULT_PALETTE), true)
  assert.equal(isLegacyDefaultTags(LEGACY_DEFAULT_TAGS), true)
  const upgraded = upgradeLegacyDefaults(old, { palette: LEGACY_DEFAULT_PALETTE, tagPalette: LEGACY_DEFAULT_TAGS })
  assert.deepEqual(upgraded.palette, DEFAULT_PALETTE)
  assert.deepEqual(upgraded.tagPalette, DEFAULT_TAGS)
  const custom = [{ id: 'custom', label: 'Custom', light: '#123456', dark: '#abcdef' }]
  const withCustom = normalizeSettings({ ...DEFAULT_SETTINGS, palette: custom, tagPalette: LEGACY_DEFAULT_TAGS, iconPalette: DEFAULT_ICONS })
  const preserved = upgradeLegacyDefaults(withCustom, { palette: custom, tagPalette: LEGACY_DEFAULT_TAGS })
  assert.deepEqual(preserved.palette, custom)
  assert.deepEqual(preserved.tagPalette, DEFAULT_TAGS)
  const compat = applyCompatSettings(old, { commentDisplay: 'popover', statusDisplay: 'dialog', statusCollapse: 'all', commentMaxChars: 512, bogus: 1 })
  assert.equal(compat.commentDisplay, 'popover')
  assert.equal(compat.statusDisplay, 'dialog')
  assert.equal(compat.statusCollapse, 'all')
  assert.equal(compat.commentMaxChars, 512)
  const invalid = applyCompatSettings(old, { commentMaxChars: 99 })
  assert.equal(invalid.commentMaxChars, NOTE_LIMITS.default)
})
