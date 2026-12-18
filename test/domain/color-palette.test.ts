import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_PALETTE, DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import { contrastRatio, deltaEOk, hexToOklch, oklchToHex, simulateColorVision } from '../../src/client/domain/color.ts'

test('default palette colors meet text contrast on both sidebar surfaces', () => {
  for (const entry of DEFAULT_PALETTE) {
    assert.ok(contrastRatio(entry.light, '#f9fafb') >= 4.7, entry.id + ' light contrast')
    assert.ok(contrastRatio(entry.dark, '#1b1b1c') >= 4.7, entry.id + ' dark contrast')
  }
})

test('default palette hue families are perceptually spaced and survive CVD simulation', () => {
  const hues = DEFAULT_PALETTE.slice(0, 12)
  let min = Infinity
  for (let i = 0; i < hues.length; i += 1) {
    for (let j = i + 1; j < hues.length; j += 1) {
      min = Math.min(min, deltaEOk(hues[i]!.light, hues[j]!.light))
    }
  }
  assert.ok(min >= 0.03, 'min deltaE ' + min)
  for (const entry of DEFAULT_PALETTE) {
    for (const type of ['protanopia', 'deuteranopia', 'tritanopia'] as const) {
      assert.ok(contrastRatio(simulateColorVision(entry.light, type), '#f9fafb') >= 4.5, entry.id + ' ' + type)
      assert.ok(contrastRatio(simulateColorVision(entry.dark, type), '#1b1b1c') >= 4.5, entry.id + ' ' + type)
    }
  }
})

test('OKLCH round trips and preserves lightness', () => {
  for (const color of [{ l: 0.55, c: 0.12, h: 30 }, { l: 0.5, c: 0.1, h: 200 }, { l: 0.8, c: 0.08, h: 330 }]) {
    const hex = oklchToHex(color)
    const back = hexToOklch(hex)
    assert.ok(Math.abs(back.l - color.l) < 0.02)
    assert.ok(Math.abs(back.h - color.h) < 4 || back.c < 0.02)
  }
  assert.equal(DEFAULT_SETTINGS.commentMaxChars, 8192)
})
