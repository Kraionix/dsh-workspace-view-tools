import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clampOverlayPosition, computeOverlayPosition, fallbackAnchorRect, pointRect } from '../../src/client/domain/overlay-position.ts'

const viewport = { width: 1000, height: 700 }
const size = { width: 200, height: 100 }

test('dragged overlay positions clamp to the viewport margin', () => {
  assert.deepEqual(clampOverlayPosition(-40, 900, size, viewport), { left: 8, top: 592 })
  assert.deepEqual(clampOverlayPosition(500, 300, size, viewport), { left: 500, top: 300 })
})

test('side placement clamps inside viewport and flips left', () => {
  const anchor = { left: 880, top: 40, right: 920, bottom: 64, width: 40, height: 24 }
  const pos = computeOverlayPosition(anchor, size, 'side', 6, viewport)
  assert.ok(pos.left >= 8 && pos.left + size.width <= viewport.width - 8)
  assert.equal(pos.top, 40)
  assert.ok(pos.left < anchor.left)
})

test('below-end flips above when the anchor is near the bottom', () => {
  const anchor = { left: 900, top: 640, right: 970, bottom: 670, width: 70, height: 30 }
  const pos = computeOverlayPosition(anchor, size, 'below-end', 6, viewport)
  assert.ok(pos.top + size.height <= viewport.height - 8)
  assert.ok(pos.left + size.width <= viewport.width - 8)
  assert.ok(pos.left >= 8)
})

test('center placement and point fallback are deterministic and never at the origin', () => {
  const centered = computeOverlayPosition(pointRect(0, 0), size, 'center', 6, viewport)
  assert.deepEqual(centered, { left: 400, top: 96 })
  const fallback = fallbackAnchorRect(viewport)
  assert.equal(fallback.width, 0)
  assert.ok(fallback.left >= 8 && fallback.top >= 8)
  const zero = computeOverlayPosition(pointRect(0, 0), size, 'side', 6, viewport)
  assert.ok(zero.left >= 8 && zero.top >= 8)
})
