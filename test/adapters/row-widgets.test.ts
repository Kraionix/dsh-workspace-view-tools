import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { buildPreviewModel, createPreviewFixture } from '../../src/client/application/preview-model.ts'
import type { FeatureActions } from '../../src/client/application/actions.ts'
import { PinIndicatorWidget, RowActionWidgets, RowRestingWidgets } from '../../src/client/ui/workspace/row-widgets.tsx'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import type { PluginSettings, RowModel } from '../../src/shared/types.ts'

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 30))

function actionSpy(calls: string[]): FeatureActions {
  return {
    togglePin: id => { calls.push('pin:' + id) },
    setColor: id => { calls.push('color:' + id) },
    setTag: id => { calls.push('tag:' + id) },
    setIcon: id => { calls.push('icon:' + id) },
    openTag: id => { calls.push('openTag:' + id) },
    openIcon: id => { calls.push('openIcon:' + id) },
    openStatus: id => { calls.push('openStatus:' + id) },
    openNote: id => { calls.push('openNote:' + id) },
    editNote: id => { calls.push('editNote:' + id) },
    focusWorkspace: id => { calls.push('focus:' + id) },
    openSession: id => { calls.push('session:' + id) },
  }
}

function modelRows(settings: PluginSettings, calls: string[]): { design: RowModel; research: RowModel; actions: FeatureActions } {
  const fixture = createPreviewFixture(key => key)
  const projection = buildPreviewModel(fixture, settings, 'show').projection
  const design = projection.rows.get('ws-design')
  const research = projection.rows.get('ws-research')
  assert.ok(design !== undefined && research !== undefined)
  return { design, research, actions: actionSpy(calls) }
}

test('shared row widgets speak the production slot contract and call feature actions', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const calls: string[] = []
  const { design, research, actions } = modelRows(DEFAULT_SETTINGS, calls)
  const t = (key: string): string => key
  const host = document.getElementById('host')!
  const reactRoot = createRoot(host)
  reactRoot.render(
    React.createElement('div', null,
      React.createElement('div', { id: 'resting' }, React.createElement(RowRestingWidgets, { row: design, settings: DEFAULT_SETTINGS, t, actions })),
      React.createElement('div', { id: 'research' }, React.createElement(RowRestingWidgets, { row: research, settings: DEFAULT_SETTINGS, t, actions })),
      React.createElement('div', { id: 'actions' }, React.createElement(RowActionWidgets, { row: research, settings: DEFAULT_SETTINGS, t, actions })),
    ),
  )
  await wait()

  const resting = host.querySelector('#resting')!
  const slots = [...resting.querySelectorAll('[data-wvt-slot]')].map(node => node.getAttribute('data-wvt-slot'))
  assert.deepEqual(slots, ['status', 'tag', 'comment'])
  assert.equal(resting.querySelector('[data-wvt-slot="status"]')?.className, 'wvt-status')
  assert.equal(resting.querySelector('[data-wvt-slot="status"]')?.getAttribute('data-wvt-anchor'), 'status')
  assert.ok(resting.querySelector('[data-wvt-slot="tag"]')?.classList.contains('wvt-tag-action'))
  assert.ok(resting.querySelector('[data-wvt-slot="comment"]')?.classList.contains('wvt-comment-action'))
  ;(resting.querySelector('[data-wvt-slot="status"]') as HTMLButtonElement).click()
  ;(resting.querySelector('[data-wvt-slot="tag"]') as HTMLButtonElement).click()
  ;(resting.querySelector('[data-wvt-slot="comment"]') as HTMLButtonElement).click()
  assert.deepEqual(calls, ['openStatus:ws-design', 'openTag:ws-design', 'openNote:ws-design'])

  const researchResting = host.querySelector('#research')!
  assert.equal(researchResting.querySelector('[data-wvt-slot="pinIndicator"]')?.className, 'wvt-pin-indicator')
  const pin = host.querySelector('#actions [data-wvt-anchor="pin"]') as HTMLButtonElement
  assert.ok(pin.classList.contains('wvt-pin-action'))
  assert.equal(pin.getAttribute('aria-pressed'), 'true')
  pin.click()
  assert.deepEqual(calls.slice(-1), ['pin:ws-research'])
  reactRoot.unmount()
})

test('shared row widgets hide disabled features and a missing pin indicator', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const calls: string[] = []
  const settings: PluginSettings = { ...DEFAULT_SETTINGS, featureTags: false, featureComments: false, featureIndicators: false }
  const { design, actions } = modelRows(settings, calls)
  const t = (key: string): string => key
  const host = document.getElementById('host')!
  const reactRoot = createRoot(host)
  reactRoot.render(
    React.createElement('div', null,
      React.createElement('div', { id: 'resting' }, React.createElement(RowRestingWidgets, { row: design, settings, t, actions })),
      React.createElement('div', { id: 'pin' }, React.createElement(PinIndicatorWidget, { row: design, settings, t, actions })),
    ),
  )
  await wait()
  assert.equal(host.querySelector('#resting [data-wvt-slot]'), null)
  assert.equal(host.querySelector('#pin [data-wvt-slot]'), null)
  reactRoot.unmount()
})

test('comment widget right-click opens edit mode only while the setting is on', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const calls: string[] = []
  const t = (key: string): string => key
  const host = document.getElementById('host')!
  const reactRoot = createRoot(host)
  const render = async (settings: PluginSettings): Promise<HTMLButtonElement> => {
    const { design, actions } = modelRows(settings, calls)
    reactRoot.render(
      React.createElement('div', { id: 'resting' }, React.createElement(RowRestingWidgets, { row: design, settings, t, actions })),
    )
    await wait()
    const button = host.querySelector<HTMLButtonElement>('[data-wvt-slot="comment"]')
    assert.ok(button !== null)
    return button
  }
  const enabled = await render(DEFAULT_SETTINGS)
  const event = new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true })
  enabled.dispatchEvent(event)
  assert.equal(event.defaultPrevented, true)
  assert.deepEqual(calls, ['editNote:ws-design'])

  calls.length = 0
  const disabled = await render({ ...DEFAULT_SETTINGS, commentRightClickEdit: false })
  const second = new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true })
  disabled.dispatchEvent(second)
  assert.equal(second.defaultPrevented, false)
  assert.deepEqual(calls, [])
  reactRoot.unmount()
})

test('status widget right-click never opens the comment editor', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const calls: string[] = []
  const t = (key: string): string => key
  const host = document.getElementById('host')!
  const reactRoot = createRoot(host)
  const { design, actions } = modelRows(DEFAULT_SETTINGS, calls)
  reactRoot.render(
    React.createElement('div', { id: 'resting' }, React.createElement(RowRestingWidgets, { row: design, settings: DEFAULT_SETTINGS, t, actions })),
  )
  await wait()
  const button = host.querySelector<HTMLButtonElement>('[data-wvt-slot="status"]')
  assert.ok(button !== null)
  const event = new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true })
  button.dispatchEvent(event)
  assert.equal(event.defaultPrevented, false)
  assert.deepEqual(calls, [])
  reactRoot.unmount()
})
