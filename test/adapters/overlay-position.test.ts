import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { captureAnchor } from '../../src/client/ui/overlay/anchor.ts'
import { MenuCard } from '../../src/client/ui/popovers/MenuCard.tsx'

const rect = (left: number, top: number, width: number, height: number): DOMRect => ({
  left, top, right: left + width, bottom: top + height, width, height, x: left, y: top,
  toJSON: () => ({}),
}) as DOMRect

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 40))

test('anchor capture falls back for detached, zero-size, and click-point triggers', () => {
  document.body.innerHTML = '<div data-row-key="workspace:x" id="row"><button id="trigger"></button></div>'
  const row = document.getElementById('row') as HTMLElement
  const trigger = document.getElementById('trigger') as HTMLElement
  row.getBoundingClientRect = () => rect(100, 200, 300, 32)
  trigger.getBoundingClientRect = () => rect(0, 0, 0, 0)
  const zero = captureAnchor(trigger)
  assert.equal(zero?.fallback, true)
  assert.equal(zero?.rect.top, 200)
  const detached = captureAnchor(document.createElement('button'))
  assert.equal(detached?.fallback, true)
  assert.ok((detached?.rect.left ?? 0) > 0)
  const point = captureAnchor({ x: 50, y: 60 })
  assert.equal(point?.rect.left, 50)
  assert.equal(point?.fallback, false)
})

test('MenuCard positions a snapshot inside the viewport and survives detach', async () => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 800 })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 600 })
  document.body.innerHTML = '<button id="trigger"></button>'
  const trigger = document.getElementById('trigger') as HTMLElement
  trigger.getBoundingClientRect = () => rect(760, 560, 30, 30)
  const snapshot = captureAnchor(trigger)!
  const host = document.createElement('div')
  document.body.append(host)
  const reactRoot = createRoot(host)
  reactRoot.render(React.createElement(MenuCard, {
    anchor: snapshot, width: 200, role: 'dialog', ariaLabel: 'Test', onClose: () => {},
    children: React.createElement('div', null, 'content'),
  }))
  await wait()
  trigger.remove()
  const card = document.querySelector<HTMLElement>('.wvt-popover')!
  assert.ok(card !== null)
  const left = Number.parseFloat(card.style.left)
  const top = Number.parseFloat(card.style.top)
  assert.ok(left >= 8 && left <= 592)
  assert.ok(top >= 8 && top <= 492)
  reactRoot.unmount()
})
