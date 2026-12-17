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
  assert.equal(host.querySelectorAll('.wvt-preview-frame img').length, 0)
  for (const preview of host.querySelectorAll('[data-wvt-preview]')) {
    if ((preview.getAttribute('data-wvt-preview') ?? '').startsWith('status-')) {
      assert.ok(preview.querySelector('.wvt-status-preview') !== null, 'status preview uses the canonical status tree')
      const statusSessions = preview.querySelectorAll('.wvt-tree-row.session').length
      assert.ok(statusSessions >= 1 && statusSessions <= 3, `${preview.getAttribute('data-wvt-preview')} has ${statusSessions} status sessions`)
      continue
    }
    const sessions = preview.querySelectorAll('[data-wvt-session]').length
    assert.ok(sessions >= 1 && sessions <= 3, `${preview.getAttribute('data-wvt-preview')} has ${sessions} preview sessions`)
    assert.ok(preview.querySelector('.wvt-wp') !== null, 'preview uses the canonical Workspace view')
    assert.ok(preview.querySelector('[data-wvt-row][data-row-key^="workspace:"]') !== null)
    assert.ok(preview.querySelector('[data-wvt-resting]') !== null)
    assert.ok(preview.querySelector('.wvt-wp-header') !== null)
  }
  const pinsPreview = host.querySelector<HTMLElement>('[data-wvt-preview="pins"] .wvt-wp')
  assert.equal(pinsPreview?.style.getPropertyValue('--wvt-wp-row-height'), '32px')
  assert.equal(host.querySelectorAll('.wvt-preview-panel').length, 0)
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
  assert.ok(commentPanel.querySelector('[data-wvt-preview="comment-display"]') !== null)
  assert.ok(commentPanel.querySelector('[data-wvt-preview="comment-display"] .wvt-comment-card.is-dialog') !== null)
  const displaySelect = commentPanel.querySelector<HTMLButtonElement>('[aria-label="settings.commentDisplay"]')
  assert.ok(displaySelect !== null)
  assert.equal(displaySelect.getAttribute('aria-haspopup'), 'menu')
  assert.equal(displaySelect.getAttribute('aria-expanded'), 'false')
  assert.match(displaySelect.textContent ?? '', /settings.commentDisplayDialog/)
  displaySelect.click()
  await wait()
  const displayMenu = document.querySelector<HTMLElement>('.wvt-popover-select[role="menu"]')
  assert.ok(displayMenu !== null)
  const popoverOption = [...displayMenu.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')]
    .find(option => option.textContent?.includes('settings.commentDisplayPopover'))
  assert.ok(popoverOption !== undefined)
  popoverOption.click()
  await wait()
  assert.equal(displaySelect.getAttribute('aria-expanded'), 'false')
  assert.match(displaySelect.textContent ?? '', /settings.commentDisplayPopover/)
  assert.ok(commentPanel.querySelector('[data-wvt-preview="comment-display"] .wvt-comment-card.is-popover') !== null)
  for (const preview of host.querySelectorAll('[data-wvt-preview]')) {
    if ((preview.getAttribute('data-wvt-preview') ?? '').startsWith('status-')) {
      assert.ok(preview.querySelector('.wvt-tree-row.session') !== null)
      continue
    }
    const sessions = preview.querySelectorAll('[data-wvt-session]').length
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
  assert.equal(writes[0]?.settings.commentDisplay, 'popover')
  assert.equal(writes[0]?.settings.palette[0]?.light, '#d97706')
  assert.equal(writes[0]?.revision, 1)
  assert.equal(host.querySelector('.wvt-notice')?.textContent, 'settings.saved')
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
  const statusDisplay = panel?.querySelector<HTMLButtonElement>('[aria-label="settings.statusDisplay"]')
  const statusCollapse = panel?.querySelector<HTMLButtonElement>('[aria-label="settings.statusCollapse"]')
  assert.ok(statusDisplay !== null)
  assert.ok(statusCollapse !== null)
  assert.ok(panel?.querySelector('[data-wvt-preview="status-display"] .wvt-status-preview') !== null)
  assert.ok(panel?.querySelector('[data-wvt-preview="status-collapse"] .wvt-status-preview') !== null)
  assert.equal(document.querySelector('.wvt-status-card'), null, 'Status details no longer has a separate card')

  const featureSwitch = document.querySelectorAll<HTMLElement>('[role="switch"]')[1]!
  featureSwitch.click()
  await wait()
  const rootAfter = document.querySelector('#wvt-sub-indicators [role="switch"]')
  assert.equal(rootAfter?.hasAttribute('disabled'), true)
  assert.equal(document.querySelector('#wvt-sub-indicators [aria-label="settings.statusDisplay"]')?.hasAttribute('disabled'), true)
  assert.equal(document.querySelector('#wvt-sub-indicators [aria-label="settings.statusCollapse"]')?.hasAttribute('disabled'), true)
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
  const paletteControls = [...(paletteBody?.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input') ?? [])]
    .filter(control => control.closest('[data-wvt-preview]') === null)
  assert.ok(paletteControls.length > 0)
  for (const control of paletteControls) {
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

test('interactive preview shares the canonical Workspace view and exercises features locally', async () => {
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
  assert.equal(document.querySelector('[data-wvt-interactive-preview]'), null)
  previewTab.click()
  await wait()
  assert.equal(previewTab.getAttribute('aria-selected'), 'true')
  assert.equal(settingsTab.getAttribute('aria-selected'), 'false')

  const preview = document.querySelector<HTMLElement>('[data-wvt-interactive-preview]')
  assert.ok(preview !== null)
  assert.ok(preview.querySelector('.wvt-preview-frame.is-full .wvt-wp') !== null)
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 8)
  assert.equal(preview.querySelectorAll('[data-wvt-session]').length, 11)
  assert.equal(preview.querySelector('[data-wvt-session="s-review"]')?.getAttribute('data-state'), 'ongoing')
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-row]')?.getAttribute('data-wvt-color'), 'indigo')
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-color-title]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-slot="status"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-slot="tag"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-slot="comment"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-research"] [data-wvt-slot="pinIndicator"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-anchor="pin"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace-menu="ws-design"]') !== null)

  const viewOption = (mode: string): HTMLButtonElement | null =>
    preview.querySelector<HTMLButtonElement>('[data-wvt-preview-view-option="' + mode + '"]')
  viewOption('flat')?.click()
  await wait()
  assert.equal(preview.querySelector('.wvt-wp')?.getAttribute('data-wvt-preview-view'), 'flat')
  assert.equal(viewOption('flat')?.getAttribute('aria-pressed'), 'true')
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 0)
  assert.equal(preview.querySelectorAll('[data-wvt-slot], [data-wvt-workspace-menu], [data-wvt-row]').length, 0)
  assert.ok(preview.querySelectorAll('[data-wvt-session]').length >= 11)
  viewOption('list')?.click()
  await wait()
  assert.equal(preview.querySelector('.wvt-wp')?.getAttribute('data-wvt-preview-view'), 'list')
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 8)
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-projects"] [data-wvt-workspace="ws-design"]'), null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"]') !== null)
  viewOption('tree')?.click()
  await wait()
  assert.equal(preview.querySelector('.wvt-wp')?.getAttribute('data-wvt-preview-view'), 'tree')
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-projects"] [data-wvt-workspace="ws-design"]') !== null)

  const collapseResearch = preview.querySelector<HTMLButtonElement>('[data-wvt-collapse="ws-research"]')
  assert.ok(collapseResearch !== null)
  assert.equal(collapseResearch.getAttribute('aria-expanded'), 'true')
  assert.equal(preview.querySelectorAll('[data-wvt-workspace="ws-research"] [data-wvt-session]').length, 2)
  collapseResearch.click()
  await wait()
  assert.equal(collapseResearch.getAttribute('aria-expanded'), 'false')
  assert.equal(preview.querySelectorAll('[data-wvt-workspace="ws-research"] [data-wvt-session]').length, 0)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-research"] [data-wvt-row]') !== null)
  collapseResearch.click()
  await wait()
  assert.equal(preview.querySelectorAll('[data-wvt-workspace="ws-research"] [data-wvt-session]').length, 2)
  preview.querySelector<HTMLButtonElement>('[data-wvt-collapse="ws-projects"]')?.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-research"]'), null)
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 3)
  preview.querySelector<HTMLButtonElement>('[data-wvt-collapse="ws-projects"]')?.click()
  await wait()
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 8)
  assert.equal(preview.querySelectorAll('[data-wvt-session]').length, 11)

  const disable = preview.querySelector<HTMLButtonElement>('[data-wvt-preview-disable]')
  assert.ok(disable !== null)
  disable.click()
  await wait()
  assert.equal(preview.getAttribute('data-disabled'), 'true')
  assert.equal(disable.getAttribute('aria-pressed'), 'true')
  assert.equal(preview.querySelectorAll('[data-wvt-slot], [data-wvt-workspace-menu], [data-wvt-color], [data-wvt-color-title]').length, 0)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-row]') !== null)
  disable.click()
  await wait()
  assert.equal(preview.getAttribute('data-disabled'), 'false')
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-slot="tag"]') !== null)

  const pin = preview.querySelector<HTMLButtonElement>('[data-wvt-workspace="ws-design"] [data-wvt-anchor="pin"]')
  assert.ok(pin !== null)
  assert.equal(pin.getAttribute('aria-pressed'), 'false')
  pin.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-anchor="pin"]')?.getAttribute('aria-pressed'), 'true')
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-slot="pinIndicator"]') !== null)

  const menuButton = preview.querySelector<HTMLButtonElement>('[data-wvt-workspace-menu="ws-design"]')
  assert.ok(menuButton !== null)
  menuButton.click()
  await wait()
  const menu = document.querySelector<HTMLElement>('.wvt-popover[role="menu"][aria-label="preview.actions"]')
  assert.ok(menu !== null)
  assert.ok([...menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]
    .some(button => button.textContent === 'menu.commentOpen'))
  const colorItem = [...menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find(button => button.textContent === 'menu.color')
  assert.ok(colorItem !== undefined)
  colorItem.click()
  await wait()
  const colorMenu = document.querySelector<HTMLElement>('.wvt-popover[role="menu"][aria-label="menu.color"]')
  assert.ok(colorMenu !== null)
  const teal = [...colorMenu.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')].find(button => button.textContent?.includes('Teal'))
  assert.ok(teal !== undefined)
  teal.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-row]')?.getAttribute('data-wvt-color'), 'teal')

  const comment = preview.querySelector<HTMLButtonElement>('[data-wvt-workspace="ws-design"] [data-wvt-slot="comment"]')
  assert.ok(comment !== null)
  comment.click()
  await wait()
  assert.ok(document.querySelector('.wvt-comment-dialog') !== null)
  assert.equal(document.querySelector('.wvt-comment-dialog')?.classList.contains('is-editing'), false)
  const closeDialog = [...document.querySelectorAll<HTMLButtonElement>('.wvt-comment-dialog button')].find(button => button.textContent === 'common.close')
  assert.ok(closeDialog !== undefined)
  closeDialog.click()
  await wait()
  assert.equal(document.querySelector('.wvt-comment-dialog'), null)

  preview.querySelector<HTMLButtonElement>('[data-wvt-workspace-menu="ws-design"]')?.click()
  await wait()
  const statusItem = [...document.querySelectorAll<HTMLButtonElement>('.wvt-popover[role="menu"] [role="menuitem"]')]
    .find(button => button.textContent === 'menu.status')
  assert.ok(statusItem !== undefined)
  statusItem.click()
  await wait()
  const statusPopover = document.querySelector<HTMLElement>('.wvt-popover-status')
  assert.ok(statusPopover !== null)
  const reviewRow = [...statusPopover.querySelectorAll<HTMLElement>('.wvt-tree-row.session')]
    .find(row => row.textContent?.includes('preview.session.review'))
  assert.ok(reviewRow !== undefined)
  reviewRow.querySelector<HTMLButtonElement>('.wvt-tree-chevron')?.click()
  await wait()
  assert.ok(statusPopover.querySelectorAll('.wvt-tree-row.subagent').length >= 2, 'preview status details shows subagent sessions')
  const markAll = [...statusPopover.querySelectorAll<HTMLButtonElement>('button')]
    .find(button => button.textContent?.includes('status.markAllReadWithCount'))
  assert.ok(markAll !== undefined && !markAll.disabled)
  markAll.click()
  await wait()
  assert.ok(document.querySelector('.wvt-popover-status') !== null)
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await wait()
  assert.equal(document.querySelector('.wvt-popover-status'), null)

  const sessionRow = preview.querySelector<HTMLElement>('[data-wvt-session="s-polish"]')
  assert.ok(sessionRow !== null)
  sessionRow.click()
  await wait()
  const cycle = preview.querySelector<HTMLButtonElement>('[data-wvt-preview-cycle-status]')
  assert.ok(cycle !== null)
  cycle.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-session="s-polish"]')?.getAttribute('data-state'), 'warning')
  const archive = preview.querySelector<HTMLButtonElement>('[data-wvt-preview-toggle-archive]')
  assert.ok(archive !== null)
  archive.click()
  await wait()
  assert.ok(preview.querySelector('[data-wvt-session="s-polish"]')?.classList.contains('is-archived'))
  const showArchived = preview.querySelector<HTMLButtonElement>('[data-wvt-preview-show-archived]')
  assert.ok(showArchived !== null)
  showArchived.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-session="s-polish"]'), null)
  reactRoot.unmount()
})

test('comments display dropdown drives the interactive preview popover flow', async () => {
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

  const commentsToggle = [...document.querySelectorAll<HTMLElement>('.wvt-settings-disclosure')]
    .find(button => button.getAttribute('aria-controls') === 'wvt-sub-comments')
  assert.ok(commentsToggle !== undefined)
  commentsToggle.click()
  await wait()
  const select = document.querySelector<HTMLButtonElement>('[aria-label="settings.commentDisplay"]')
  assert.ok(select !== null)
  select.click()
  await wait()
  const popoverOption = [...document.querySelectorAll<HTMLButtonElement>('.wvt-popover-select [role="menuitemradio"]')]
    .find(option => option.textContent?.includes('settings.commentDisplayPopover'))
  assert.ok(popoverOption !== undefined)
  popoverOption.click()
  await wait()
  document.querySelector<HTMLButtonElement>('#wvt-tab-preview')?.click()
  await wait()

  const preview = document.querySelector<HTMLElement>('[data-wvt-interactive-preview]')
  assert.ok(preview !== null)
  const comment = preview.querySelector<HTMLButtonElement>('[data-wvt-workspace="ws-design"] [data-wvt-slot="comment"]')
  assert.ok(comment !== null)
  comment.click()
  await wait()
  const popover = document.querySelector<HTMLElement>('.wvt-popover-comment .wvt-comment-card.is-popover')
  assert.ok(popover !== null)
  assert.match(popover.querySelector('.wvt-comment-card-body')?.textContent ?? '', /preview\.note\.raw/)
  const edit = [...document.querySelectorAll<HTMLButtonElement>('.wvt-popover-comment button')]
    .find(button => button.textContent === 'note.edit')
  assert.ok(edit !== undefined)
  edit.click()
  await wait()
  assert.ok(document.querySelector('.wvt-comment-dialog') !== null)
  assert.ok(document.querySelector('.wvt-comment-dialog.is-editing') !== null, 'Edit mode marks the resizable dialog body as fillable')
  assert.ok(document.querySelector('.wvt-comment-dialog textarea') !== null, 'Edit opens the editor directly')
  const cancel = [...document.querySelectorAll<HTMLButtonElement>('.wvt-comment-dialog button')]
    .find(button => button.textContent === 'note.cancel')
  assert.ok(cancel !== undefined)
  cancel.click()
  await wait()
  assert.equal(document.querySelector('.wvt-comment-dialog'), null)

  preview.querySelector<HTMLButtonElement>('[data-wvt-workspace="ws-design"] [data-wvt-slot="comment"]')?.click()
  await wait()
  const remove = [...document.querySelectorAll<HTMLButtonElement>('.wvt-popover-comment button')]
    .find(button => button.textContent === 'note.delete')
  assert.ok(remove !== undefined)
  remove.click()
  await wait()
  assert.ok(document.querySelector('.wvt-popover-comment') !== null, 'Delete asks for confirmation first')
  assert.ok(document.querySelector('.wvt-confirm-delete')?.textContent?.includes('note.deleteConfirm'))
  const confirm = [...document.querySelectorAll<HTMLButtonElement>('.wvt-confirm-delete button')]
    .find(button => button.textContent === 'note.delete')
  assert.ok(confirm !== undefined)
  confirm.click()
  await wait()
  assert.equal(document.querySelector('.wvt-popover-comment'), null)
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-slot="comment"]'), null)
  reactRoot.unmount()
})
