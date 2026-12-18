import assert from 'node:assert/strict'
import { test } from 'node:test'
import { moveItem } from '../../src/client/application/reorder.ts'
import { jsonTokensText, tokenizeJson } from '../../src/client/domain/json-highlight.ts'
import {
  diffSettings, formatSettingsJson, parseSettingsJson, parseStateImport, predictPrunedReferences,
} from '../../src/client/application/settings-json.ts'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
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
