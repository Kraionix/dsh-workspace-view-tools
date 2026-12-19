import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { DEFAULT_PALETTE, DEFAULT_TAGS } from '../../src/shared/defaults.ts'
import { normalizeSettings } from '../../src/client/domain/settings-model.ts'
import { isValidCommentMaxChars } from '../../src/client/domain/settings-model.ts'
import { NOTE_LIMITS } from '../../src/shared/defaults.ts'
import { PLUGIN_VERSION } from '../../src/shared/identity.ts'

test('empty input yields defaults', () => {
  const settings = normalizeSettings(undefined)
  assert.equal(settings.featurePins, true)
  assert.equal(settings.commentMarkdown, true)
  assert.equal(settings.commentDisplay, 'dialog')
  assert.equal(settings.commentMaxChars, 8192)
  assert.equal(settings.statusDisplay, 'popover')
  assert.equal(settings.statusCollapse, 'subagents')
  assert.equal(settings.popoverMovement, 'free')
  assert.equal(settings.previewMode, 'hover')
  assert.deepEqual(settings.palette, DEFAULT_PALETTE)
  assert.deepEqual(settings.tagPalette, DEFAULT_TAGS)
})

test('invalid entries are dropped and duplicates collapse', () => {
  const settings = normalizeSettings({
    palette: [
      { id: 'ok', label: 'Ok', light: '#112233', dark: '#445566' },
      { id: 'bad id', label: 'Bad', light: '#112233', dark: '#445566' },
      { id: 'ok', label: 'Duplicate', light: '#112233', dark: '#445566' },
      { id: 'hex', label: 'Hex', light: 'red', dark: '#445566' },
    ],
    tagPalette: [{ id: 'tag', label: 'Tag', emoji: '🎯' }, { id: 'no-emoji', label: 'Empty', emoji: ' ' }],
  })
  assert.deepEqual(settings.palette.map(entry => entry.id), ['ok'])
  assert.deepEqual(settings.tagPalette.map(entry => entry.id), ['tag'])
})

test('non-booleans fall back and lists are capped', () => {
  const palette = Array.from({ length: 30 }, (_, index) => ({
    id: 'c' + index, label: 'C' + index, light: '#112233', dark: '#445566',
  }))
  const settings = normalizeSettings({ featurePins: 'yes', palette, tagPalette: [] })
  assert.equal(settings.featurePins, true)
  assert.equal(settings.palette.length, 24)
  assert.deepEqual(settings.tagPalette, [])
})

test('fully invalid non-empty palette falls back to defaults', () => {
  const settings = normalizeSettings({ palette: [{ id: 'X', label: '', light: 'nope', dark: 'nope' }] })
  assert.deepEqual(settings.palette, DEFAULT_PALETTE)
})

test('commentMarkdown is normalized with the other booleans', () => {
  assert.equal(normalizeSettings({ commentMarkdown: false }).commentMarkdown, false)
  assert.equal(normalizeSettings({ commentMarkdown: 'no' }).commentMarkdown, true)
})

test('commentDisplay accepts only dialog or popover', () => {
  assert.equal(normalizeSettings({ commentDisplay: 'popover' }).commentDisplay, 'popover')
  assert.equal(normalizeSettings({ commentDisplay: 'dialog' }).commentDisplay, 'dialog')
  assert.equal(normalizeSettings({ commentDisplay: 'inline' }).commentDisplay, 'dialog')
})

test('the subagent and colour booleans default true and normalize independently', () => {
  const defaults = normalizeSettings({})
  assert.equal(defaults.featureSubagentActivity, true)
  assert.equal(defaults.featureArchiveHiding, true)
  assert.equal(defaults.folderIconColor, true)
  assert.equal(defaults.folderColorTitle, true)
  const off = normalizeSettings({ featureSubagentActivity: false, folderIconColor: false, folderColorTitle: 'no', folderColorGlyph: false })
  assert.equal(off.featureSubagentActivity, false)
  assert.equal(off.folderIconColor, false)
  assert.equal(off.folderColorTitle, true)
  assert.equal(Object.hasOwn(off, 'folderColorGlyph'), false)
})

test('status and comment-limit settings normalize independently', () => {
  const settings = normalizeSettings({
    statusDisplay: 'dialog', statusCollapse: 'top-folders', commentMaxChars: 4096,
  })
  assert.equal(settings.statusDisplay, 'dialog')
  assert.equal(settings.statusCollapse, 'top-folders')
  assert.equal(settings.commentMaxChars, 4096)
  const invalid = normalizeSettings({ statusDisplay: 'inline', statusCollapse: 'none', commentMaxChars: 10 })
  assert.equal(invalid.statusDisplay, 'popover')
  assert.equal(invalid.statusCollapse, 'subagents')
  assert.equal(invalid.commentMaxChars, 8192)
  assert.equal(isValidCommentMaxChars(NOTE_LIMITS.min), true)
  assert.equal(isValidCommentMaxChars(NOTE_LIMITS.max), true)
  assert.equal(isValidCommentMaxChars(NOTE_LIMITS.min - 1), false)
  assert.equal(isValidCommentMaxChars(NOTE_LIMITS.max + 1), false)
  assert.equal(isValidCommentMaxChars(1000.5), false)
})

test('popoverMovement accepts only free or fixed and falls back to free', () => {
  assert.equal(normalizeSettings({ popoverMovement: 'fixed' }).popoverMovement, 'fixed')
  assert.equal(normalizeSettings({ popoverMovement: 'free' }).popoverMovement, 'free')
  assert.equal(normalizeSettings({ popoverMovement: 'floating' }).popoverMovement, 'free')
})

test('previewMode accepts only always or hover and falls back to hover', () => {
  assert.equal(normalizeSettings({ previewMode: 'always' }).previewMode, 'always')
  assert.equal(normalizeSettings({ previewMode: 'hover' }).previewMode, 'hover')
  assert.equal(normalizeSettings({ previewMode: 'click' }).previewMode, 'hover')
})

test('plugin version constant matches package metadata', () => {
  const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string }
  assert.equal(PLUGIN_VERSION, pkg.version)
})
