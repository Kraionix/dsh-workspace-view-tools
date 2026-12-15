import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import { SUB_SETTINGS, subSettingEnabled, subSettingsOf } from '../../src/client/application/sub-settings.ts'

test('sub-settings map to their features', () => {
  assert.deepEqual(subSettingsOf('indicators').map(entry => entry.toggle), ['featureRootIndicator', 'featureSubagentActivity'])
  assert.deepEqual(subSettingsOf('folder-colors').map(entry => entry.toggle), ['folderColorGlyph', 'folderColorTitle'])
  assert.deepEqual(subSettingsOf('comments').map(entry => entry.toggle), ['commentMarkdown'])
  assert.deepEqual(subSettingsOf('pins'), [])
  assert.equal(SUB_SETTINGS.length, 5)
})

test('a sub-setting requiring its parent is disabled while the parent is off', () => {
  const root = subSettingsOf('indicators')[0]!
  assert.equal(subSettingEnabled(root, DEFAULT_SETTINGS, 'featureIndicators'), true)
  assert.equal(subSettingEnabled(root, { ...DEFAULT_SETTINGS, featureIndicators: false }, 'featureIndicators'), false)
  assert.equal(subSettingEnabled(root, { ...DEFAULT_SETTINGS, featureIndicators: false }, 'featureTags'), true)
})
