import assert from 'node:assert/strict'
import { test } from 'node:test'
import { moveItem } from '../../src/client/application/reorder.ts'
import { jsonTokensText, tokenizeJson } from '../../src/client/domain/json-highlight.ts'
import {
  diffSettings, formatSettingsJson, parseSettingsJson, parseStateImport, predictPrunedReferences,
} from '../../src/client/application/settings-json.ts'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import { BASE_CSS, paletteCss } from '../../src/client/ui/styles.ts'
import { createInitialState } from '../../src/shared/state.ts'
import type { PluginSettings } from '../../src/shared/types.ts'

const clone = (): PluginSettings => JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) as PluginSettings

test('moveItem reorders without mutating the source array', () => {
  const source = ['a', 'b', 'c']
  assert.deepEqual(moveItem(source, 0, 1), ['b', 'a', 'c'])
  assert.deepEqual(moveItem(source, 2, 0), ['c', 'a', 'b'])
  assert.deepEqual(source, ['a', 'b', 'c'])
  assert.equal(moveItem(source, 0, 9), source)
  assert.equal(moveItem(source, -1, 0), source)
  assert.equal(moveItem(source, 1, 1), source)
})


test('palette CSS keys the dark palette off the resolved DSH body theme attribute', () => {
  const css = paletteCss(DEFAULT_SETTINGS.palette)
  assert.ok(css.includes('--wvt-color-rose: #871459;'))
  assert.ok(css.includes('--wvt-color-rose: #e57db1;'))
  assert.ok(css.includes('body[data-ds-dark-theme] {'), 'dark tokens follow the resolved DSH theme attribute')
  assert.equal(css.includes('data-ds-theme-source'), false, 'the preference attribute must not gate folder colours')
  assert.equal(css.includes('prefers-color-scheme'), false, 'no media-query fallback shadows system theme resolution')
  assert.equal(paletteCss([]), '')
})

test('settings preview opts out of native scroll anchoring while its height is compensated', () => {
  const pageRule = BASE_CSS.match(/\.wvt-settings-page \{[^}]*\}/)?.[0] ?? ''
  const dockRule = BASE_CSS.match(/\.wvt-preview-dock \{[^}]*\}/)?.[0] ?? ''
  assert.match(pageRule, /overflow-anchor:\s*none/, 'browser scroll anchoring must not double-adjust the settings scroll position')
  assert.match(dockRule, /overflow-anchor:\s*none/)
})

test('json highlight tokenizer is lossless and classifies keys, values, and punctuation', () => {
  const sample = '{\n  "key": "value",\n  "n": -12.5e2,\n  "ok": true,\n  "none": null\n}\n'
  const tokens = tokenizeJson(sample)
  assert.equal(jsonTokensText(tokens), sample)
  assert.ok(tokens.some(token => token.kind === 'key' && token.text === '"key"'))
  assert.ok(tokens.some(token => token.kind === 'string' && token.text === '"value"'))
  assert.ok(tokens.some(token => token.kind === 'number' && token.text === '-12.5e2'))
  assert.ok(tokens.some(token => token.kind === 'literal' && token.text === 'true'))
  assert.ok(tokens.some(token => token.kind === 'plain' && token.text.includes('{')))
  assert.equal(jsonTokensText(tokenizeJson('broken "text')), 'broken "text')
  const spaced = tokenizeJson('  "key"  :  "value" , "other": [1, 2.5, -3e4] ')
  assert.equal(jsonTokensText(spaced), '  "key"  :  "value" , "other": [1, 2.5, -3e4] ')
  assert.ok(spaced.some(token => token.kind === 'key' && token.text === '"key"'))
  assert.ok(spaced.some(token => token.kind === 'key' && token.text === '"other"'))
  assert.ok(spaced.filter(token => token.kind === 'plain').every(token => token.text.length > 1))
  const long = '{\n' + Array.from({ length: 400 }, (_, index) => '  "key' + index + '": "value ' + index + '"').join(',\n') + '\n}'
  const longTokens = tokenizeJson(long)
  assert.equal(jsonTokensText(longTokens), long)
  assert.ok(longTokens.length < 3000, 'tokenizer merges plain runs instead of emitting one token per character')
})

test('settings JSON parsing validates schema, formats losslessly, and diffs fields', () => {
  const settings = clone()
  const formatted = formatSettingsJson(settings)
  const parsed = parseSettingsJson(formatted)
  assert.equal(parsed.ok, true)
  if (parsed.ok) assert.deepEqual(parsed.settings, settings)
  const invalid = parseSettingsJson('{ bad json')
  assert.equal(invalid.ok, false)
  if (!invalid.ok) {
    assert.equal(invalid.parseError, true)
    assert.ok((invalid.line ?? 0) >= 1)
  }
  const wrongSchema = parseSettingsJson(JSON.stringify({ ...settings, featurePins: 'yes' }))
  assert.equal(wrongSchema.ok, false)
  if (!wrongSchema.ok) {
    assert.equal(wrongSchema.parseError, false)
    assert.ok(wrongSchema.issues.some(issue => issue.path === 'featurePins'))
  }
  const changed = { ...settings, featurePins: false, palette: settings.palette.slice(1) }
  const diff = diffSettings(settings, changed)
  assert.deepEqual([...diff.changedKeys].sort(), ['featurePins', 'palette'])
  assert.ok(diff.summary.some(line => line.startsWith('palette: 14 -> 13')))
  assert.equal(diffSettings(settings, clone()).changedKeys.length, 0)
})

test('prune prediction counts dangling workspace library references', () => {
  const settings = clone()
  const workspaces = {
    one: { colorId: settings.palette[0]!.id, tagId: 'missing-tag', iconId: settings.iconPalette[0]!.id },
    two: { colorId: 'missing-color' },
  }
  const warning = predictPrunedReferences(workspaces, settings)
  assert.deepEqual(warning, { colors: 1, tags: 1, icons: 0, total: 2 })
  assert.deepEqual(predictPrunedReferences(undefined, settings), { colors: 0, tags: 0, icons: 0, total: 0 })
})

test('state import parsing accepts a complete valid document and rejects invalid shapes', () => {
  const state = createInitialState(clone())
  const parsed = parseStateImport(JSON.stringify(state))
  assert.equal(parsed.ok, true)
  if (parsed.ok) assert.equal(parsed.state.schemaVersion, 2)
  assert.equal(parseStateImport('not json').ok, false)
  const invalid = parseStateImport(JSON.stringify({ ...state, schemaVersion: 1 }))
  assert.equal(invalid.ok, false)
  if (!invalid.ok) assert.ok(invalid.issues.some(issue => issue.path === 'schemaVersion'))
})
