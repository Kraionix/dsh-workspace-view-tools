import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { WorkspaceHoverStatus, type HoverStatusLine } from '../../src/client/adapters/dom/hover-status.ts'

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 60))

const anchor = (name: string, rowKey: string): string => `
  <span style="anchor-name: ${name}"><div data-row-key="${rowKey}" role="treeitem"></div></span>`

const card = (anchorName: string, title: string): string => `
  <span class="portal_x"><div class="card_x" style="position-anchor: ${anchorName}">
    <div class="hoverContent_x">${title}</div>
  </div></span>`

test('decorates an open Workspace card and follows state changes', () => {
  document.body.innerHTML = anchor('--card-root', 'workspace:root') + card('--card-root', 'Root')
  let lines: readonly HoverStatusLine[] = [
    { state: 'ongoing', label: '2 running' },
    { state: 'done', label: '1 unread' },
  ]
  const hover = new WorkspaceHoverStatus({ getLines: () => lines })
  hover.start()

  const block = document.querySelector<HTMLElement>('.hoverContent_x .wvt-hover-status')
  assert.ok(block !== null)
  assert.equal(block.querySelectorAll('.wvt-hover-status-line').length, 2)
  assert.ok(block.querySelector('.wvt-spinner') !== null, 'ongoing uses the stock loader')
  assert.deepEqual([...block.querySelectorAll('.wvt-hover-status-label')].map(node => node.textContent), ['2 running', '1 unread'])

  lines = [{ state: 'warning', label: '1 waiting' }]
  hover.sync()
  assert.deepEqual([...block.querySelectorAll('.wvt-hover-status-label')].map(node => node.textContent), ['1 waiting'])

  hover.stop()
  assert.equal(document.querySelector('.wvt-hover-status'), null)
})

test('keeps multiple Workspace cards separate and ignores Session cards', () => {
  document.body.innerHTML = [
    anchor('--card-a', 'workspace:a'),
    anchor('--card-b', 'workspace:b'),
    anchor('--card-s', 'session:s'),
    card('--card-a', 'A'),
    card('--card-b', 'B'),
    card('--card-s', 'S'),
  ].join('')
  const labels: Record<string, readonly HoverStatusLine[]> = {
    a: [{ state: 'warning', label: '1 waiting' }],
    b: [{ state: 'ongoing', label: '3 running' }],
  }
  const hover = new WorkspaceHoverStatus({ getLines: id => labels[id] ?? [] })
  hover.start()

  const blocks = [...document.querySelectorAll<HTMLElement>('.wvt-hover-status')]
  assert.equal(blocks.length, 2)
  assert.deepEqual(blocks.map(block => block.querySelector('.wvt-hover-status-label')?.textContent), ['1 waiting', '3 running'])
  const sessionContent = [...document.querySelectorAll<HTMLElement>('.hoverContent_x')].find(element => element.textContent?.trim() === 'S')
  assert.ok(sessionContent !== undefined)
  assert.equal(sessionContent.querySelector('.wvt-hover-status'), null)
  hover.stop()
})

test('discovers a card opened after start and removes it when the card closes', async () => {
  document.body.innerHTML = anchor('--card-late', 'workspace:late')
  const hover = new WorkspaceHoverStatus({ getLines: () => [{ state: 'done', label: '1 unread' }] })
  hover.start()
  assert.equal(document.querySelector('.wvt-hover-status'), null)
  const portal = document.createElement('span')
  portal.className = 'portal_x'
  portal.innerHTML = '<div class="card_x" style="position-anchor: --card-late"><div class="hoverContent_x">Late</div></div>'
  document.body.append(portal)
  await wait()
  const block = document.querySelector('.hoverContent_x .wvt-hover-status')
  assert.ok(block !== null)
  assert.equal(block.querySelector('.wvt-hover-status-label')?.textContent, '1 unread')
  portal.remove()
  await wait()
  assert.equal(document.querySelector('.wvt-hover-status'), null)
  hover.stop()
})

test('re-decorates a hover card whose content remounts after the copied state', async () => {
  document.body.innerHTML = anchor('--card-copy', 'workspace:root') + card('--card-copy', 'Root')
  const hover = new WorkspaceHoverStatus({ getLines: () => [{ state: 'done', label: '1 unread' }] })
  hover.start()
  const original = document.querySelector<HTMLElement>('.hoverContent_x')!
  assert.ok(original.querySelector('.wvt-hover-status') !== null)

  const copied = document.createElement('span')
  copied.className = 'copied_x'
  copied.textContent = 'Copied'
  original.replaceWith(copied)
  await wait()
  const restored = document.createElement('div')
  restored.className = 'hoverContent_x'
  restored.textContent = 'Root'
  copied.replaceWith(restored)
  await wait()

  assert.equal(original.isConnected, false)
  assert.ok(restored.querySelector('.wvt-hover-status') !== null, 'the status block is restored after the HoverCard content remounts')
  assert.equal(restored.querySelector('.wvt-hover-status-label')?.textContent, '1 unread')
  hover.stop()
})
