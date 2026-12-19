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

test('MenuCard can be dragged from a handle and clamped to the viewport', async () => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 800 })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 600 })
  document.body.innerHTML = '<button id="trigger"></button>'
  const trigger = document.getElementById('trigger') as HTMLElement
  trigger.getBoundingClientRect = () => rect(100, 100, 30, 30)
  const snapshot = captureAnchor(trigger)!
  const host = document.createElement('div')
  document.body.append(host)
  const reactRoot = createRoot(host)
  reactRoot.render(React.createElement(MenuCard, {
    anchor: snapshot, width: 200, role: 'dialog', ariaLabel: 'Drag test', onClose: () => {},
    children: React.createElement(React.Fragment, null,
      React.createElement('div', { 'data-wvt-drag-handle': '', id: 'handle' }, 'Title'),
      React.createElement('button', { id: 'action', type: 'button' }, 'Action')),
  }))
  await wait()
  const card = document.querySelector<HTMLElement>('.wvt-popover')!
  const handle = document.getElementById('handle')!
  const action = document.getElementById('action')!
  card.getBoundingClientRect = () => rect(Number.parseFloat(card.style.left), Number.parseFloat(card.style.top), 200, 120)
  const pointer = (type: string, props: { clientX: number; clientY: number; button?: number; pointerId?: number }): void => {
    const event = new window.Event(type, { bubbles: true, cancelable: true })
    Object.defineProperties(event, {
      clientX: { value: props.clientX },
      clientY: { value: props.clientY },
      button: { value: props.button ?? 0 },
      pointerId: { value: props.pointerId ?? 1 },
    })
    ;(type === 'pointerdown' ? handle : window).dispatchEvent(event)
  }
  const initialLeft = Number.parseFloat(card.style.left)
  const initialTop = Number.parseFloat(card.style.top)
  pointer('pointerdown', { clientX: 120, clientY: 110 })
  await wait()
  assert.equal(card.classList.contains('is-dragging'), true)
  assert.equal(document.body.classList.contains('wvt-overlay-dragging'), true)
  pointer('pointermove', { clientX: 170, clientY: 160 })
  await wait()
  assert.equal(Number.parseFloat(card.style.left), initialLeft + 50)
  assert.equal(Number.parseFloat(card.style.top), initialTop + 50)
  pointer('pointermove', { clientX: 5000, clientY: 5000 })
  await wait()
  assert.equal(Number.parseFloat(card.style.left), 592)
  assert.equal(Number.parseFloat(card.style.top), 472)
  const up = new window.Event('pointerup', { bubbles: true })
  Object.defineProperty(up, 'pointerId', { value: 1 })
  window.dispatchEvent(up)
  await wait()
  assert.equal(card.classList.contains('is-dragging'), false)
  assert.equal(document.body.classList.contains('wvt-overlay-dragging'), false)
  // Interactive controls do not start a drag.
  const settledLeft = Number.parseFloat(card.style.left)
  action.dispatchEvent(new window.Event('pointerdown', { bubbles: true, cancelable: true }))
  pointer('pointermove', { clientX: 10, clientY: 10 })
  await wait()
  assert.equal(Number.parseFloat(card.style.left), settledLeft)
  reactRoot.unmount()
})

test('MenuCard stays fixed when draggable is false', async () => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 800 })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 600 })
  document.body.innerHTML = '<button id="trigger"></button>'
  const trigger = document.getElementById('trigger') as HTMLElement
  trigger.getBoundingClientRect = () => rect(100, 100, 30, 30)
  const snapshot = captureAnchor(trigger)!
  const host = document.createElement('div')
  document.body.append(host)
  const reactRoot = createRoot(host)
  reactRoot.render(React.createElement(MenuCard, {
    anchor: snapshot, width: 200, role: 'dialog', ariaLabel: 'Fixed test', draggable: false, onClose: () => {},
    children: React.createElement(React.Fragment, null,
      React.createElement('div', { 'data-wvt-drag-handle': '', id: 'handle' }, 'Title'),
      React.createElement('button', { id: 'action', type: 'button' }, 'Action')),
  }))
  await wait()
  const card = document.querySelector<HTMLElement>('.wvt-popover')!
  const handle = document.getElementById('handle')!
  card.getBoundingClientRect = () => rect(Number.parseFloat(card.style.left), Number.parseFloat(card.style.top), 200, 120)
  const initialLeft = Number.parseFloat(card.style.left)
  const initialTop = Number.parseFloat(card.style.top)
  const down = new window.Event('pointerdown', { bubbles: true, cancelable: true })
  Object.defineProperties(down, {
    clientX: { value: 120 }, clientY: { value: 110 }, button: { value: 0 }, pointerId: { value: 1 },
  })
  handle.dispatchEvent(down)
  const move = new window.Event('pointermove', { bubbles: true, cancelable: true })
  Object.defineProperties(move, {
    clientX: { value: 170 }, clientY: { value: 160 }, button: { value: 0 }, pointerId: { value: 1 },
  })
  window.dispatchEvent(move)
  await wait()
  assert.equal(card.classList.contains('is-dragging'), false)
  assert.equal(document.body.classList.contains('wvt-overlay-dragging'), false)
  assert.equal(Number.parseFloat(card.style.left), initialLeft)
  assert.equal(Number.parseFloat(card.style.top), initialTop)
  reactRoot.unmount()
})
