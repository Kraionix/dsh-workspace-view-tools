import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { SettingsSection } from '../../src/client/ui/settings/SettingsSection.tsx'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import type { PluginSettings } from '../../src/shared/types.ts'

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 40))

test('settings section renders native controls, edits palette, and saves one fence', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const listeners = new Set<() => void>()
  const writes: { settings: PluginSettings; revision: number | undefined }[] = []
  let snapshot: { status: 'ready'; settings: PluginSettings; revision: number; writable: boolean } = {
    status: 'ready',
    settings: { ...DEFAULT_SETTINGS, palette: DEFAULT_SETTINGS.palette.map(entry => ({ ...entry })) },
    revision: 1,
    writable: true,
  }
  const service = {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
    write: async (settings: PluginSettings, revision?: number) => {
      writes.push({ settings, revision })
      snapshot = { ...snapshot, settings, revision: 2 }
      for (const listener of listeners) listener()
      return true
    },
  }
  const page = { getSnapshot: () => ({ version: '0.3.0-rc.2', contract: 'ok' as const, viewMode: 'tree' as const }), subscribe: () => () => {} }
  const host = document.getElementById('host')!
  const reactRoot = createRoot(host)
  reactRoot.render(React.createElement(SettingsSection, { t: (key: string) => key, service: service as never, page }))
  await wait()

  assert.ok(host.querySelector('.wvt-settings-title') !== null)
  assert.equal(host.querySelectorAll('[role="switch"]').length, 6)
  assert.equal(host.querySelectorAll('[data-wvt-preview]').length, 8)
  assert.equal(host.querySelectorAll('.wvt-preview img').length, 0)
  for (const preview of host.querySelectorAll('[data-wvt-preview]')) {
    const sessions = preview.querySelectorAll('.wvt-preview-session-row').length
    assert.ok(sessions >= 1 && sessions <= 3, `${preview.getAttribute('data-wvt-preview')} has ${sessions} preview sessions`)
  }
  assert.equal(host.querySelector('[data-wvt-preview="pins"]')?.getAttribute('aria-label'), 'settings.previewAria')
  const disclosures = [...host.querySelectorAll<HTMLElement>('.wvt-settings-disclosure')]
  assert.equal(disclosures.length, 6)
  const commentsToggle = disclosures.find(button => button.getAttribute('aria-controls') === 'wvt-sub-comments')
  assert.ok(commentsToggle !== undefined)
  commentsToggle.click()
  await wait()
  const commentPanel = host.querySelector('#wvt-sub-comments')
  assert.ok(commentPanel !== null)
  assert.ok(commentPanel.querySelector('[data-wvt-preview="comment-markdown"]') !== null)
  for (const preview of host.querySelectorAll('[data-wvt-preview]')) {
    const sessions = preview.querySelectorAll('.wvt-preview-session-row').length
    assert.ok(sessions >= 1 && sessions <= 3, `${preview.getAttribute('data-wvt-preview')} has ${sessions} preview sessions`)
  }
  const markdownSwitch = commentPanel?.querySelector<HTMLElement>('[role="switch"]')
  assert.ok(markdownSwitch !== null)
  markdownSwitch.click()
  await wait()
  assert.equal(markdownSwitch.getAttribute('aria-checked'), 'false')
  const pins = host.querySelectorAll<HTMLElement>('[role="switch"]')[0]!
  pins.click()
  await wait()
  assert.equal(pins.getAttribute('aria-checked'), 'false')
  assert.ok(host.querySelector('[data-wvt-preview="pins"]')?.classList.contains('is-muted'))

  const chips = [...host.querySelectorAll<HTMLElement>('.wvt-chip')]
  assert.ok(chips.length >= 2)
  chips[0]!.click()
  await wait()
  const preset = host.querySelector<HTMLElement>('.wvt-picker-preset[aria-label="#d97706"]')
  assert.ok(preset !== null)
  preset.click()
  await wait()
  const save = [...host.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'settings.save')
  assert.ok(save !== undefined)
  save.click()
  await wait()
  assert.equal(writes.length, 1)
  assert.equal(writes[0]?.settings.featurePins, false)
  assert.equal(writes[0]?.settings.commentMarkdown, false)
  assert.equal(writes[0]?.settings.palette[0]?.light, '#d97706')
  assert.equal(writes[0]?.revision, 1)
  reactRoot.unmount()
})

test('nested disclosure controls aria-expanded and disables sub-controls with the parent off', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const service = {
    getSnapshot: () => ({ status: 'ready' as const, settings: { ...DEFAULT_SETTINGS }, revision: 1, writable: true }),
    subscribe: () => () => {},
    write: async () => true,
  }
  const page = { getSnapshot: () => ({ version: '0.3.0-rc.2', contract: 'ok' as const, viewMode: 'tree' as const }), subscribe: () => () => {} }
  const reactRoot = createRoot(document.getElementById('host')!)
  reactRoot.render(React.createElement(SettingsSection, { t: (key: string) => key, service: service as never, page }))
  await wait()

  const disclosure = [...document.querySelectorAll<HTMLElement>('.wvt-settings-disclosure')]
    .find(button => button.getAttribute('aria-controls') === 'wvt-sub-indicators')
  assert.ok(disclosure !== undefined)
  assert.equal(disclosure.getAttribute('aria-expanded'), 'false')
  disclosure.click()
  await wait()
  assert.equal(disclosure.getAttribute('aria-expanded'), 'true')
  const panel = document.querySelector('#wvt-sub-indicators')
  assert.equal(panel?.getAttribute('role'), 'group')
  const rootSwitch = panel?.querySelector<HTMLButtonElement>('[role="switch"]')
  assert.ok(rootSwitch !== null)
  assert.equal(rootSwitch.disabled, false)

  const featureSwitch = document.querySelectorAll<HTMLElement>('[role="switch"]')[1]!
  featureSwitch.click()
  await wait()
  const rootAfter = document.querySelector('#wvt-sub-indicators [role="switch"]')
  assert.equal(rootAfter?.hasAttribute('disabled'), true)
  assert.ok(document.querySelector('#wvt-sub-indicators .wvt-settings-hint') !== null)
  reactRoot.unmount()
})

test('palette and tags are separate collapsible cards and grey out with their feature', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const service = {
    getSnapshot: () => ({
      status: 'ready' as const,
      settings: { ...DEFAULT_SETTINGS, featureFolderColors: false, featureTags: true },
      revision: 1,
      writable: true,
    }),
    subscribe: () => () => {},
    write: async () => true,
  }
  const page = { getSnapshot: () => ({ version: '0.3.0-rc.2', contract: 'ok' as const, viewMode: 'tree' as const }), subscribe: () => () => {} }
  const reactRoot = createRoot(document.getElementById('host')!)
  reactRoot.render(React.createElement(SettingsSection, { t: (key: string) => key, service: service as never, page }))
  await wait()

  const cards = document.querySelectorAll<HTMLElement>('.wvt-editor-card')
  assert.equal(cards.length, 2)
  const palette = document.querySelector<HTMLElement>('[aria-labelledby="wvt-palette-title"]')
  const tags = document.querySelector<HTMLElement>('[aria-labelledby="wvt-tags-title"]')
  assert.ok(palette !== null)
  assert.ok(tags !== null)
  assert.equal(palette.classList.contains('is-disabled'), true)
  assert.equal(tags.classList.contains('is-disabled'), false)
  const paletteBody = palette.querySelector<HTMLElement>('.wvt-card-body')
  assert.equal(paletteBody?.getAttribute('aria-disabled'), 'true')
  for (const control of paletteBody?.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input') ?? []) {
    assert.equal(control.disabled, true, 'disabled palette control')
  }
  assert.ok(paletteBody?.querySelector('.wvt-settings-hint')?.textContent?.includes('settings.colorsDisabled'))

  const disclosure = palette.querySelector<HTMLElement>('[aria-controls="wvt-palette-body"]')
  assert.ok(disclosure !== null)
  assert.equal(disclosure.getAttribute('aria-expanded'), 'true')
  disclosure.click()
  await wait()
  assert.equal(disclosure.getAttribute('aria-expanded'), 'false')
  assert.equal(palette.querySelector('#wvt-palette-body'), null)
  disclosure.click()
  await wait()
  assert.ok(palette.querySelector('#wvt-palette-body') !== null)

  const colorsSwitch = document.querySelector<HTMLElement>('[role="switch"][aria-label="settings.colors"]')
  assert.ok(colorsSwitch !== null)
  colorsSwitch.click()
  await wait()
  assert.equal(palette.classList.contains('is-disabled'), false)
  const paletteInput = palette.querySelector<HTMLInputElement>('.wvt-color-name')
  assert.equal(paletteInput?.disabled, false)
  reactRoot.unmount()
})

test('the Features card collapses and the new nested switches are present', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const service = {
    getSnapshot: () => ({ status: 'ready' as const, settings: { ...DEFAULT_SETTINGS }, revision: 1, writable: true }),
    subscribe: () => () => {},
    write: async () => true,
  }
  const page = { getSnapshot: () => ({ version: '0.3.0-rc.2', contract: 'ok' as const, viewMode: 'tree' as const }), subscribe: () => () => {} }
  const reactRoot = createRoot(document.getElementById('host')!)
  reactRoot.render(React.createElement(SettingsSection, { t: (key: string) => key, service: service as never, page }))
  await wait()

  const featureCard = document.querySelector('[aria-labelledby="wvt-features-title"]') as HTMLElement
  const featureDisclosure = featureCard.querySelector<HTMLElement>('[aria-controls="wvt-features-body"]')
  assert.ok(featureDisclosure !== null)
  assert.equal(featureDisclosure.getAttribute('aria-expanded'), 'true')
  featureDisclosure.click()
  await wait()
  assert.equal(featureDisclosure.getAttribute('aria-expanded'), 'false')
  assert.equal(featureCard.querySelector('#wvt-features-body'), null)
  assert.equal(document.querySelector('#wvt-danger-title'), null, 'no danger zone')

  featureDisclosure.click()
  await wait()
  const indicatorsDisclosure = [...featureCard.querySelectorAll<HTMLElement>('.wvt-settings-disclosure')]
    .find(button => button.getAttribute('aria-controls') === 'wvt-sub-indicators')
  assert.ok(indicatorsDisclosure !== undefined)
  indicatorsDisclosure.click()
  await wait()
  const subagent = document.querySelector<HTMLElement>('[aria-label="settings.subagentActivity"]')
  assert.ok(subagent !== null)
  assert.equal(subagent.getAttribute('aria-checked'), 'true')
  const root = document.querySelector<HTMLElement>('[aria-label="settings.rootIndicator"]')
  assert.equal(root?.getAttribute('aria-checked'), 'true')

  const colorsDisclosure = [...featureCard.querySelectorAll<HTMLElement>('.wvt-settings-disclosure')]
    .find(button => button.getAttribute('aria-controls') === 'wvt-sub-folder-colors')
  assert.ok(colorsDisclosure !== undefined)
  colorsDisclosure.click()
  await wait()
  assert.ok(document.querySelector('[aria-label="settings.colorGlyph"]') !== null)
  assert.ok(document.querySelector('[aria-label="settings.colorTitle"]') !== null)

  const indicatorsSwitch = document.querySelector<HTMLElement>('[role="switch"][aria-label="settings.indicators"]')
  assert.ok(indicatorsSwitch !== null)
  indicatorsSwitch.click()
  await wait()
  assert.equal(subagent.hasAttribute('disabled'), true)
  assert.ok(document.querySelector('#wvt-sub-indicators .wvt-settings-hint') !== null)
  reactRoot.unmount()
})

test('the root indicator is disabled with a tree-only hint in workspace-list view', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const service = {
    getSnapshot: () => ({ status: 'ready' as const, settings: { ...DEFAULT_SETTINGS }, revision: 1, writable: true }),
    subscribe: () => () => {},
    write: async () => true,
  }
  const page = { getSnapshot: () => ({ version: '0.3.0-rc.2', contract: 'ok' as const, viewMode: 'list' as const }), subscribe: () => () => {} }
  const reactRoot = createRoot(document.getElementById('host')!)
  reactRoot.render(React.createElement(SettingsSection, { t: (key: string) => key, service: service as never, page }))
  await wait()
  const indicatorsDisclosure = [...document.querySelectorAll<HTMLElement>('.wvt-settings-disclosure')]
    .find(button => button.getAttribute('aria-controls') === 'wvt-sub-indicators')
  assert.ok(indicatorsDisclosure !== undefined)
  indicatorsDisclosure.click()
  await wait()
  const root = document.querySelector<HTMLElement>('[aria-label="settings.rootIndicator"]')
  assert.equal(root?.hasAttribute('disabled'), true)
  assert.ok(document.querySelector('#wvt-sub-indicators .wvt-settings-hint')?.textContent?.includes('settings.rootIndicatorTreeOnly'))
  reactRoot.unmount()
})

test('interactive preview turns every feature off locally and restores them', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const service = {
    getSnapshot: () => ({ status: 'ready' as const, settings: { ...DEFAULT_SETTINGS }, revision: 1, writable: true }),
    subscribe: () => () => {},
    write: async () => true,
  }
  const page = { getSnapshot: () => ({ version: '0.3.0-rc.2', contract: 'ok' as const, viewMode: 'tree' as const }), subscribe: () => () => {} }
  const reactRoot = createRoot(document.getElementById('host')!)
  reactRoot.render(React.createElement(SettingsSection, { t: (key: string) => key, service: service as never, page }))
  await wait()

  const settingsTab = document.querySelector<HTMLButtonElement>('#wvt-tab-settings')
  const previewTab = document.querySelector<HTMLButtonElement>('#wvt-tab-preview')
  assert.ok(settingsTab !== null)
  assert.ok(previewTab !== null)
  assert.equal(settingsTab.getAttribute('aria-selected'), 'true')
  assert.equal(document.querySelector('[data-wvt-sandbox]'), null)
  previewTab.click()
  await wait()
  assert.equal(previewTab.getAttribute('aria-selected'), 'true')
  assert.equal(settingsTab.getAttribute('aria-selected'), 'false')

  const sandbox = document.querySelector<HTMLElement>('[data-wvt-sandbox]')
  assert.ok(sandbox !== null)
  assert.equal(sandbox.querySelectorAll('[data-wvt-sandbox-workspace]').length, 8)
  assert.equal(sandbox.querySelectorAll('[data-wvt-sandbox-session]').length, 11)
  assert.ok(sandbox.querySelector('[data-wvt-sandbox-pin]') !== null)
  assert.ok(sandbox.querySelector('[data-wvt-sandbox-color]') !== null)
  assert.ok(sandbox.querySelector('[data-wvt-sandbox-tag]') !== null)
  assert.ok(sandbox.querySelector('[data-wvt-sandbox-comment]') !== null)
  assert.ok(sandbox.querySelector('[data-wvt-sandbox-status]') !== null)
  assert.ok(sandbox.querySelector('[data-wvt-sandbox-archive]') !== null)
  assert.ok(sandbox.querySelector('.wvt-sandbox-accent-title') !== null)
  assert.ok(sandbox.querySelector('[data-wvt-sandbox-note]') !== null)
  assert.equal(sandbox.querySelector('[data-wvt-sandbox-session="s-review"]')?.getAttribute('data-state'), 'ongoing')
  const disable = sandbox.querySelector<HTMLButtonElement>('[data-wvt-sandbox-disable]')
  assert.ok(disable !== null)
  disable.click()
  await wait()
  assert.equal(sandbox.getAttribute('data-disabled'), 'true')
  assert.equal(disable.getAttribute('aria-pressed'), 'true')
  assert.equal(sandbox.querySelectorAll('[data-wvt-sandbox-pin], [data-wvt-sandbox-color], [data-wvt-sandbox-tag], [data-wvt-sandbox-comment], [data-wvt-sandbox-status], [data-wvt-sandbox-session-status], [data-wvt-sandbox-archive]').length, 0)
  assert.equal(sandbox.querySelectorAll('.wvt-sandbox-accent-title, [data-wvt-sandbox-note], .wvt-sandbox-pill').length, 0)
  disable.click()
  await wait()
  assert.equal(sandbox.getAttribute('data-disabled'), 'false')
  assert.ok(sandbox.querySelector('[data-wvt-sandbox-pin]') !== null)

  const design = sandbox.querySelector<HTMLElement>('[data-wvt-sandbox-workspace="ws-design"]')
  assert.ok(design !== null)
  const pin = design.querySelector<HTMLButtonElement>('[data-wvt-sandbox-pin]')
  assert.ok(pin !== null)
  assert.equal(pin.getAttribute('aria-pressed'), 'false')
  pin.click()
  await wait()
  assert.equal(sandbox.querySelector('[data-wvt-sandbox-workspace="ws-design"] [data-wvt-sandbox-pin]')?.getAttribute('aria-pressed'), 'true')

  const cycle = sandbox.querySelector<HTMLButtonElement>('[data-wvt-sandbox-session="s-polish"] [data-wvt-sandbox-session-status]')
  assert.ok(cycle !== null)
  cycle.click()
  await wait()
  assert.equal(sandbox.querySelector('[data-wvt-sandbox-session="s-polish"]')?.getAttribute('data-state'), 'warning')
  reactRoot.unmount()
})
