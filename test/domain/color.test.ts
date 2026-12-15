import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contrastRatio, hexToHsv, hsvToHex, normalizeHex, relativeLuminance } from '../../src/client/domain/color.ts'
import { DEFAULT_PALETTE } from '../../src/shared/defaults.ts'

test('hex to HSV for the primaries', () => {
  assert.deepEqual(hexToHsv('#ff0000'), { h: 0, s: 1, v: 1 })
  assert.equal(Math.round(hexToHsv('#00ff00').h), 120)
  assert.equal(Math.round(hexToHsv('#0000ff').h), 240)
  assert.deepEqual(hexToHsv('#808080'), { h: 0, s: 0, v: 0.5019607843137255 })
})

test('HSV to hex and back is stable for the shipped palette', () => {
  for (const entry of DEFAULT_PALETTE) {
    for (const value of [entry.light, entry.dark]) {
      assert.equal(hsvToHex(hexToHsv(value)), value)
    }
  }
})

test('normalizeHex rejects malformed input', () => {
  assert.equal(normalizeHex(' #ABCDEF '), '#abcdef')
  assert.equal(normalizeHex('#abc'), undefined)
  assert.equal(normalizeHex('red'), undefined)
  assert.equal(normalizeHex('#12345g'), undefined)
})

test('contrast follows WCAG endpoints and thresholds', () => {
  assert.equal(contrastRatio('#000000', '#ffffff'), 21)
  assert.equal(contrastRatio('#ffffff', '#ffffff'), 1)
  assert.equal(relativeLuminance('#ffffff'), 1)
  for (const entry of DEFAULT_PALETTE) {
    assert.ok(contrastRatio(entry.dark, '#1b1b1c') >= 4.5, entry.id + ' dark title')
    assert.ok(contrastRatio(entry.light, '#ffffff') >= 4.5, entry.id + ' light title')
  }
})
