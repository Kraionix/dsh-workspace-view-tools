import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import { SUB_SETTINGS, subSettingEnabled, subSettingsOf } from '../../src/client/application/sub-settings.ts'

test('sub-settings map to their features', () => {
  assert.deepEqual(subSettingsOf('indicators').map(entry => entry.id), [
    'root-indicator', 'subagent-activity', 'status-display', 'status-collapse',
  ])
  assert.deepEqual(subSettingsOf('folder-colors').map(entry => entry.id), ['color-glyph', 'color-title'])
  assert.deepEqual(subSettingsOf('comments').map(entry => entry.id), ['comment-display', 'comment-limit', 'comment-markdown'])
  assert.deepEqual(subSettingsOf('pins'), [])
  const comments = subSettingsOf('comments')
  assert.equal(comments[0]?.kind, 'select')
  assert.equal(comments[1]?.kind, 'number')
  assert.equal(comments[2]?.kind, 'toggle')
  assert.equal(SUB_SETTINGS.length, 9)
  const indicators = subSettingsOf('indicators')
  const display = indicators[2]
  const collapse = indicators[3]
  assert.equal(display?.kind, 'select')
  assert.equal(collapse?.kind, 'select')
  if (display?.kind === 'select' && collapse?.kind === 'select') {
    assert.deepEqual(display.options.map(option => option.value), ['popover', 'dialog'])
    assert.deepEqual(collapse.options.map(option => option.value), ['subagents', 'top-folders', 'all'])
  }
})

test('a sub-setting requiring its parent is disabled while the parent is off', () => {
  const root = subSettingsOf('indicators')[0]!
  assert.equal(subSettingEnabled(root, DEFAULT_SETTINGS, 'featureIndicators'), true)
  assert.equal(subSettingEnabled(root, { ...DEFAULT_SETTINGS, featureIndicators: false }, 'featureIndicators'), false)
  assert.equal(subSettingEnabled(root, { ...DEFAULT_SETTINGS, featureIndicators: false }, 'featureTags'), true)
})
