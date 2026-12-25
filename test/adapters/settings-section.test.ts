import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { SettingsSection } from '../../src/client/ui/settings/SettingsSection.tsx'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import { normalizeSettings } from '../../src/client/domain/settings-model.ts'
import type { PluginSettings, PluginStateDocument } from '../../src/shared/types.ts'
import { PLUGIN_VERSION } from '../../src/shared/identity.ts'

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 40))
const waitHover = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 120))
const waitLeave = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 180))
const mouseOver = (element: Element): void => { element.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true, relatedTarget: document.body })) }
const mouseOut = (element: Element, relatedTarget: EventTarget | null = document.body): void => { element.dispatchEvent(new window.MouseEvent('mouseout', { bubbles: true, relatedTarget })) }
const pointerDown = (): void => { document.body.dispatchEvent(new window.Event('pointerdown', { bubbles: true })) }
const keyboardMode = (): void => { document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true })) }
const t = (key: string, params?: Record<string, string | number>): string => params === undefined
  ? key
  : key + ':' + Object.entries(params).map(([name, value]) => name + '=' + String(value)).join(',')

function cloneSettings(settings: PluginSettings = DEFAULT_SETTINGS): PluginSettings {
  return normalizeSettings(JSON.parse(JSON.stringify(settings)))
}

function makeService(settings: PluginSettings = DEFAULT_SETTINGS): {
  service: Record<string, unknown>
  calls: { kind: string; settings?: PluginSettings; revision?: number; state?: PluginStateDocument }[]
  current: () => { settings: PluginSettings; revision: number; state: PluginStateDocument }
} {
  const listeners = new Set<() => void>()
  const calls: { kind: string; settings?: PluginSettings; revision?: number; state?: PluginStateDocument }[] = []
  let current = { settings: cloneSettings(settings), revision: 1, state: undefined as unknown as PluginStateDocument }
  current.state = {
    schemaVersion: 2, revision: 1, settings: current.settings, pins: [],
    workspaces: { ws: { colorId: current.settings.palette[0]?.id, tagId: current.settings.tagPalette[0]?.id } },
    meta: { legacyLocalStorageMigrated: true },
  }
  let snapshot = { status: 'ready' as const, settings: current.settings, revision: 1, writable: true, state: current.state }
  const emit = (): void => { for (const listener of listeners) listener() }
  const service = {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
    writeSettings: async (next: PluginSettings, revision?: number) => {
      calls.push({ kind: 'settings', settings: next, ...(revision === undefined ? {} : { revision }) })
      const revisionNext = snapshot.revision + 1
      const state: PluginStateDocument = { ...snapshot.state, revision: revisionNext, settings: next }
      current = { settings: next, revision: revisionNext, state }
      snapshot = { ...snapshot, settings: next, revision: revisionNext, state }
      emit()
      return { ok: true as const, state, changed: true, pruned: { colors: 1, tags: 0, icons: 0 } }
    },
    importState: async (state: PluginStateDocument) => {
      calls.push({ kind: 'import', state })
      const revisionNext = snapshot.revision + 1
      const nextState: PluginStateDocument = { ...state, revision: revisionNext }
      current = { settings: normalizeSettings(nextState.settings), revision: revisionNext, state: nextState }
      snapshot = { ...snapshot, settings: current.settings, revision: revisionNext, state: nextState }
      emit()
      return { ok: true as const, state: nextState, changed: true }
    },
  }
  return { service, calls, current: () => current }
}

const page = { getSnapshot: () => ({ version: '0.3.0-rc.2', locale: 'en', contract: 'ok' as const, viewMode: 'tree' as const }), subscribe: () => () => {} }

function buttons(root: ParentNode, text: string): HTMLButtonElement[] {
  return [...root.querySelectorAll<HTMLButtonElement>('button')].filter(button => button.textContent === text)
}

test('settings page groups features, follows one docked preview without grey out, and saves one revision-fenced settings replace', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service, calls } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  assert.ok(host.querySelector('.wvt-settings-title') !== null)
  assert.equal(host.querySelector('[aria-labelledby="wvt-features-title"]'), null)
  assert.equal(host.querySelectorAll('[data-settings-group]').length, 4)
  assert.equal(host.querySelectorAll('[role="switch"]').length, 15)
  assert.ok(host.querySelector('[role="switch"][aria-label="settings.folderIconColor"]') !== null)
  assert.ok(host.querySelector('[role="switch"][aria-label="settings.commentRightClickEdit"]') !== null)
  for (const feature of host.querySelectorAll('.wvt-feature-block')) {
    const row = feature.querySelector(':scope > .wvt-feature-row')
    assert.ok(row?.querySelector('button.wvt-feature-disclosure, .wvt-settings-disclosure-spacer') !== null)
  }
  assert.ok(host.querySelector('[data-feature="pins"] > .wvt-feature-row > .wvt-settings-disclosure-spacer') !== null)
  assert.equal(host.querySelector('[data-preview-target="pins"] .wvt-settings-disclosure-spacer'), null, 'the disclosure column stays outside the hover target')
  const diagnostics = host.querySelector('[data-wvt-diagnostics]')
  assert.match(diagnostics?.querySelector('[data-wvt-diagnostic="plugin-version"]')?.textContent ?? '', new RegExp(PLUGIN_VERSION.replace(/\./g, '\\.')))
  assert.match(diagnostics?.querySelector('[data-wvt-diagnostic="locale"]')?.textContent ?? '', /English/)
  assert.match(host.querySelector('[data-wvt-editor="palette"]')?.textContent ?? '', /settings\.limitsColors/)
  assert.match(host.querySelector('[data-wvt-editor="icons"]')?.textContent ?? '', /settings\.limitsIcons/)
  assert.match(host.querySelector('[data-wvt-editor="tags"]')?.textContent ?? '', /settings\.limitsTags/)
  assert.equal(host.querySelectorAll('[data-wvt-preview-stage]').length, 1)
  assert.ok(host.querySelector('[data-wvt-preview-dock]') !== null)
  assert.ok(host.querySelector('[data-wvt-preview-stage="settings"][data-preview-idle="true"]') !== null)
  mouseOver(host.querySelector('[data-preview-target="pins"]')!)
  await waitHover()
  assert.equal(host.querySelectorAll('[data-wvt-preview]').length, 1)
  assert.equal(host.querySelectorAll('.wvt-preview-frame img').length, 0)
  assert.equal(host.querySelectorAll('.wvt-preview-frame.is-muted').length, 0)
  for (const preview of host.querySelectorAll('[data-wvt-preview]')) {
    const sessions = preview.querySelectorAll('[data-wvt-session]').length
    assert.ok(sessions >= 1 && sessions <= 3, preview.getAttribute('data-wvt-preview') + ' has ' + sessions + ' preview sessions')
  }
  assert.equal(host.querySelectorAll('.wvt-preview-frame [data-wvt-session-menu], .wvt-preview-frame [data-wvt-session-archive], .wvt-preview-frame [data-wvt-new-session], .wvt-preview-frame [data-wvt-add-workspace]').length, 0, 'compact settings previews never gain interactive workspace controls')
  const sidebarStage = host.querySelector<HTMLElement>('[data-wvt-preview-stage="settings"]')!
  assert.equal(sidebarStage.getAttribute('data-preview-focus'), 'pins')
  assert.ok(sidebarStage.querySelector('[data-wvt-preview="pins"] .wvt-wp') !== null)
  assert.ok(sidebarStage.querySelector('[data-wvt-anchor="pin"]') !== null)

  const archiveSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.archive"]')!
  mouseOver(host.querySelector('[data-preview-target="archive-hiding"]')!)
  await waitHover()
  assert.equal(sidebarStage.getAttribute('data-preview-focus'), 'archive-hiding')
  archiveSwitch.click()
  await wait()
  assert.equal(archiveSwitch.getAttribute('aria-checked'), 'false')
  const pinsSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.pins"]')!
  mouseOver(host.querySelector('[data-preview-target="pins"]')!)
  await waitHover()
  pinsSwitch.click()
  await wait()
  assert.equal(sidebarStage.getAttribute('data-preview-focus'), 'pins')
  assert.equal(sidebarStage.querySelector('.wvt-preview-off'), null)
  assert.equal(sidebarStage.querySelector('[data-wvt-anchor="pin"]'), null)
  assert.equal(sidebarStage.querySelector('.wvt-preview-frame.is-muted'), null, 'off state is not greyed')

  const commentsSelect = host.querySelector<HTMLButtonElement>('[aria-label="settings.commentDisplay"]')!
  commentsSelect.click()
  await wait()
  const popoverOption = [...document.querySelectorAll<HTMLButtonElement>('.wvt-popover-select [role="menuitemradio"]')]
    .find(option => option.textContent?.includes('settings.commentDisplayPopover'))
  assert.ok(popoverOption !== undefined)
  popoverOption.click()
  await wait()
  const limit = host.querySelector<HTMLInputElement>('input[type="number"]')!
  const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!
  inputSetter.call(limit, '4096')
  limit.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  const syntaxSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.commentSyntaxHighlight"]')!
  syntaxSwitch.click()
  await wait()
  const paletteMoveDown = host.querySelector<HTMLButtonElement>('[data-wvt-editor="palette"] .wvt-reorder-btn[aria-label*="settings.moveDown"]')!
  paletteMoveDown.click()
  await wait()

  const chips = [...host.querySelectorAll<HTMLElement>('.wvt-chip')]
  assert.ok(chips.length >= 2)
  chips[0]!.click()
  await wait()
  const preset = host.querySelector<HTMLElement>('.wvt-picker-preset')!
  const originalLight = DEFAULT_SETTINGS.palette[0]!.light
  preset.click()
  await wait()
  const save = buttons(host, 'settings.save')[0]!
  save.click()
  await wait()
  assert.equal(calls.length, 1)
  assert.equal(calls[0]?.kind, 'settings')
  const saved = calls[0]?.settings
  assert.ok(saved !== undefined)
  assert.equal(calls[0]?.revision, 1)
  assert.equal(saved.featureArchiveHiding, false)
  assert.equal(saved.featurePins, false)
  assert.equal(saved.commentDisplay, 'popover')
  assert.equal(saved.commentMaxChars, 4096)
  assert.equal(saved.commentSyntaxHighlight, false)
  assert.notEqual(saved.palette[0]?.light, originalLight)
  assert.deepEqual(saved.palette.map(entry => entry.id).slice(0, 2), [DEFAULT_SETTINGS.palette[1]?.id, DEFAULT_SETTINGS.palette[0]?.id])
  assert.match(host.querySelector('.wvt-notice')?.textContent ?? '', /settings\.savedPruned/)
})

test('parent toggles disable nested controls and root indicator stays tree-only', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  const listPage = { getSnapshot: () => ({ version: '0.3.0-rc.2', contract: 'ok' as const, viewMode: 'list' as const }), subscribe: () => () => {} }
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page: listPage }))
  await wait()
  const host = document.getElementById('host')!
  const rootSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.rootIndicator"]')!
  assert.equal(rootSwitch.disabled, true)
  assert.match(host.textContent ?? '', /settings\.rootIndicatorTreeOnly/)
  const indicatorsSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.indicators"]')!
  mouseOver(host.querySelector('[data-preview-target="indicators"]')!)
  await waitHover()
  indicatorsSwitch.click()
  await wait()
  assert.equal(host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.subagentActivity"]')?.disabled, true)
  assert.equal(host.querySelector<HTMLButtonElement>('[aria-label="settings.statusDisplay"]')?.disabled, true)
  assert.equal(host.querySelector<HTMLButtonElement>('[aria-label="settings.statusCollapse"]')?.disabled, true)
  assert.equal(host.textContent?.includes('settings.requires'), false, 'disabled blocks never show a Requires caption')
  const indicatorBody = host.querySelector<HTMLElement>('[data-feature="indicators"] .wvt-feature-body')
  assert.ok(indicatorBody?.classList.contains('is-disabled'))
  assert.equal(indicatorBody?.getAttribute('aria-disabled'), 'true')
  const stage = host.querySelector<HTMLElement>('[data-wvt-preview-stage="settings"]')!
  assert.equal(stage.getAttribute('data-preview-focus'), 'indicators')
  const disclosure = host.querySelector<HTMLButtonElement>('[data-feature="indicators"] .wvt-feature-disclosure')!
  assert.equal(disclosure.disabled, false, 'disabled feature blocks can still be collapsed')
  assert.equal(disclosure.getAttribute('aria-expanded'), 'true')
  disclosure.click()
  await wait()
  assert.equal(disclosure.getAttribute('aria-expanded'), 'false')
  assert.equal(host.querySelector('[data-feature="indicators"] .wvt-feature-body'), null)
  disclosure.click()
  await wait()
  assert.equal(disclosure.getAttribute('aria-expanded'), 'true')
  assert.ok(host.querySelector('[data-feature="indicators"] .wvt-feature-body') !== null)
  const subagentRow = host.querySelector<HTMLElement>('[data-preview-target="subagent-activity"]')!
  subagentRow.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true }))
  subagentRow.click()
  await wait()
  assert.equal(stage.getAttribute('data-preview-focus'), 'indicators', 'disabled child rows do not take preview focus')
  assert.equal(subagentRow.classList.contains('is-preview-target'), false)
})

test('library editors disable with their feature, reorder with keyboard, and accept free emoji', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service } = makeService({ ...cloneSettings(), featureFolderColors: false, featureTags: true })
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  const paletteControls = [...host.querySelectorAll<HTMLButtonElement | HTMLInputElement>('[data-wvt-editor="palette"] button, [data-wvt-editor="palette"] input')]
    .filter(control => control.closest('[data-wvt-preview]') === null && !control.classList.contains('wvt-library-toggle'))
  assert.ok(paletteControls.length > 0)
  for (const control of paletteControls) assert.equal(control.disabled, true)
  assert.match(host.querySelector('[data-wvt-editor="palette"]')?.textContent ?? '', /settings\.colorsDisabled/)
  assert.equal(host.querySelector('.wvt-preview-off'), null)
  assert.equal(host.querySelectorAll('[data-wvt-preview-stage]').length, 1)
  const stage = host.querySelector<HTMLElement>('[data-wvt-preview-stage="settings"]')!
  host.querySelector<HTMLElement>('[data-preview-target="palette-editor"]')!
    .dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true }))
  await waitHover()
  assert.equal(stage.getAttribute('data-preview-focus'), null, 'disabled library editors do not take preview focus')
  assert.equal(stage.getAttribute('data-preview-idle'), 'true')
  assert.equal(host.querySelector<HTMLButtonElement>('[data-wvt-editor="tags"] .wvt-tag-name')?.disabled, false)
  for (const [editor, listId] of [['palette', 'wvt-palette-list'], ['icons', 'wvt-icons-list'], ['tags', 'wvt-tags-list']] as const) {
    const toggle = host.querySelector<HTMLButtonElement>('[data-wvt-editor="' + editor + '"] .wvt-library-toggle')!
    assert.equal(toggle.getAttribute('aria-expanded'), 'true')
    toggle.click()
    await wait()
    assert.equal(toggle.getAttribute('aria-expanded'), 'false')
    assert.equal(host.querySelector('#' + listId), null)
    assert.ok([...host.querySelectorAll<HTMLButtonElement>('[data-wvt-editor="' + editor + '"] button')].some(button => button.textContent === 'settings.add'))
    toggle.click()
    await wait()
    assert.ok(host.querySelector('#' + listId) !== null)
  }

  const emojiButton = host.querySelector<HTMLButtonElement>('[data-wvt-editor="tags"] .wvt-emoji-button')!
  emojiButton.click()
  await wait()
  const emojiInput = document.querySelector<HTMLInputElement>('.wvt-emoji-input')!
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!
  setter.call(emojiInput, 'ab')
  emojiInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  buttons(document, 'settings.emojiUse')[0]!.click()
  await wait()
  assert.match(document.querySelector('.wvt-emoji-pop [role="alert"]')?.textContent ?? '', /settings\.emojiInvalid/)
  setter.call(emojiInput, '🚀')
  emojiInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  buttons(document, 'settings.emojiUse')[0]!.click()
  await wait()
  assert.equal(host.querySelector<HTMLButtonElement>('[data-wvt-editor="tags"] .wvt-emoji-button')?.textContent, '🚀')

  const firstTagId = cloneSettings().tagPalette[0]?.id
  const firstMoveDown = host.querySelector<HTMLButtonElement>('[data-wvt-editor="tags"] .wvt-reorder-btn[aria-label*="settings.moveDown"]')!
  firstMoveDown.focus()
  assert.equal(document.activeElement, firstMoveDown)
  firstMoveDown.click()
  await wait()
  await wait()
  assert.equal(document.activeElement, firstMoveDown, 'moving a library row keeps keyboard focus on the moved row control')
  const rowLabels = [...host.querySelectorAll<HTMLInputElement>('[data-wvt-editor="tags"] .wvt-tag-name')].map(input => input.value)
  assert.notEqual(rowLabels[0], cloneSettings().tagPalette[0]?.label)
  assert.equal(firstTagId, cloneSettings().tagPalette[0]?.id)
  const add = [...host.querySelectorAll<HTMLButtonElement>('[data-wvt-editor="tags"] button')].find(button => button.textContent === 'settings.add')!
  const before = host.querySelectorAll('[data-wvt-editor="tags"] .wvt-tag-row').length
  add.click()
  await wait()
  assert.equal(host.querySelectorAll('[data-wvt-editor="tags"] .wvt-tag-row').length, before + 1)
})

test('dragging a library row sets a complete-row drag image', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  const row = host.querySelector<HTMLElement>('[data-wvt-editor="palette"] .wvt-reorder-item')!
  const handle = row.querySelector<HTMLElement>('.wvt-reorder-handle')!
  const data = new Map<string, string>()
  let dragImage: Element | undefined
  const dataTransfer = {
    effectAllowed: '',
    dropEffect: '',
    setData: (type: string, value: string) => { data.set(type, value) },
    getData: (type: string) => data.get(type) ?? '',
    setDragImage: (image: Element) => { dragImage = image },
  }
  const start = new window.Event('dragstart', { bubbles: true, cancelable: true })
  Object.defineProperties(start, {
    dataTransfer: { value: dataTransfer },
    clientX: { value: 6 },
    clientY: { value: 6 },
  })
  handle.dispatchEvent(start)
  assert.equal(data.get('application/x-wvt-reorder'), '0')
  assert.ok(dragImage instanceof HTMLElement)
  assert.equal(dragImage.classList.contains('wvt-reorder-drag-ghost'), true)
  assert.ok(dragImage.querySelector('.wvt-color-row') !== null, 'the drag image contains the whole row')
  assert.equal((dragImage.querySelector<HTMLInputElement>('.wvt-color-name'))?.value, DEFAULT_SETTINGS.palette[0]?.label)
  assert.ok(dragImage.style.width.endsWith('px'))
  await wait()
  assert.equal(document.querySelector('.wvt-reorder-drag-ghost'), null)
})

test('JSON settings editor validates live, formats, warns about pruned references, and applies to the draft', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service, calls } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  buttons(host, 'settings.jsonEdit')[0]!.click()
  await wait()
  const textarea = document.querySelector<HTMLTextAreaElement>('[data-wvt-json-textarea]')!
  assert.ok(textarea !== null)
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!
  const original = JSON.parse(textarea.value) as PluginSettings
  const modified: PluginSettings = {
    ...original,
    featurePins: false,
    palette: original.palette.slice(1),
  }
  setter.call(textarea, JSON.stringify(modified, null, 2))
  textarea.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  assert.match(document.querySelector('.wvt-json-summary')?.textContent ?? '', /settings\.jsonChanges/)
  assert.match(document.querySelector('.wvt-json-summary')?.textContent ?? '', /settings\.jsonPruneWarning/)
  setter.call(textarea, '{ bad json')
  textarea.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  assert.match(document.querySelector('.wvt-json-summary [role="alert"], .wvt-json-summary .wvt-settings-error')?.textContent ?? '', /settings\.jsonParseError/)
  assert.equal(buttons(document, 'settings.jsonApply')[0]?.disabled, true)
  setter.call(textarea, JSON.stringify(modified))
  textarea.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  assert.equal(buttons(document, 'settings.jsonApply')[0]?.disabled, false)
  buttons(document, 'settings.jsonFormat').at(-1)!.click()
  await wait()
  assert.match(textarea.value, /\n  "featurePins": false/)
  buttons(document, 'settings.jsonApply')[0]!.click()
  await wait()
  assert.equal(document.querySelector('.wvt-json-dialog'), null)
  assert.equal(host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.pins"]')?.getAttribute('aria-checked'), 'false')
  buttons(host, 'settings.save')[0]!.click()
  await wait()
  assert.equal(calls[0]?.settings?.palette.length, DEFAULT_SETTINGS.palette.length - 1)
})

test('full state import validates, confirms, replaces state, and reports invalid files', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service, calls, current } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  const input = host.querySelector<HTMLInputElement>('input[type="file"]')!
  const makeFile = (text: string): File => ({
    name: 'state.json', text: async () => text,
  }) as unknown as File

  const invalid = JSON.stringify({ schemaVersion: 1, settings: {} })
  Object.defineProperty(input, 'files', { configurable: true, value: [makeFile(invalid)] })
  input.dispatchEvent(new window.Event('change', { bubbles: true }))
  await wait()
  assert.match(host.textContent ?? '', /settings\.importInvalid/)
  assert.equal(calls.filter(call => call.kind === 'import').length, 0)

  const imported = JSON.parse(JSON.stringify(current().state)) as PluginStateDocument
  imported.settings.featurePins = false
  imported.pins = ['ws']
  imported.workspaces = { ws: { colorId: imported.settings.palette[0]?.id } }
  imported.meta.legacyLocalStorageMigrated = true
  Object.defineProperty(input, 'files', { configurable: true, value: [makeFile(JSON.stringify(imported))] })
  input.dispatchEvent(new window.Event('change', { bubbles: true }))
  await wait()
  assert.ok(host.querySelector('.wvt-import-confirm') !== null)
  buttons(host, 'settings.importReplace')[0]!.click()
  await wait()
  assert.equal(calls.filter(call => call.kind === 'import').length, 1)
  assert.match(host.querySelector('.wvt-notice')?.textContent ?? '', /settings\.importSaved/)
  assert.equal(host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.pins"]')?.getAttribute('aria-checked'), 'false')
})

test('root indicator is not disabled in tree view and color sub-controls follow their parent', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  assert.equal(host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.rootIndicator"]')?.disabled, false)
  const colorsSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.colors"]')!
  colorsSwitch.click()
  await wait()
  assert.equal(host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.colorTitle"]')?.disabled, true)
  assert.equal(host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.folderIconColor"]')?.disabled, true)
})

test('settingsPreviews hides the single settings preview without hiding the interactive tab', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service } = makeService({ ...cloneSettings(), settingsPreviews: false })
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  assert.equal(host.querySelectorAll('[data-wvt-preview-stage]').length, 0)
  assert.equal(host.querySelectorAll('[data-wvt-preview]').length, 0)
  const previewToggle = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.previews"]')!
  assert.equal(previewToggle.getAttribute('aria-checked'), 'false')
  assert.ok(host.querySelector('#wvt-tab-preview') !== null)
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
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 7, 'Hide archived is the matching default')
  assert.equal(preview.querySelectorAll('[data-wvt-session]').length, 10)
  assert.equal(preview.querySelector('[data-wvt-session="s-prototype"]'), null)
  assert.equal(preview.querySelector('[data-wvt-session="s-review"]')?.getAttribute('data-state'), 'ongoing')
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-row]')?.getAttribute('data-wvt-color'), 'indigo')
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-color-title]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-slot="status"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-slot="tag"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-slot="comment"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-research"] [data-wvt-slot="pinIndicator"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"] [data-wvt-anchor="pin"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace-menu="ws-design"]') !== null)

  const optionsButton = (): HTMLButtonElement => preview.querySelector<HTMLButtonElement>('[data-wvt-preview-options-button]')!
  const openViewMenu = async (): Promise<HTMLElement> => {
    optionsButton().click()
    await wait()
    const menu = document.querySelector<HTMLElement>('.wvt-popover[role="menu"][aria-label="preview.view"]')
    assert.ok(menu !== null)
    return menu
  }
  let viewMenu = await openViewMenu()
  assert.ok(viewMenu.querySelector('[data-wvt-preview-view-option="tree"]')?.getAttribute('aria-checked') === 'true')
  assert.ok(viewMenu.querySelector('[data-wvt-preview-archived-filter="default"]')?.getAttribute('aria-checked') === 'true')
  viewMenu.querySelector<HTMLButtonElement>('[data-wvt-preview-archived-filter="show"]')?.click()
  await wait()
  assert.equal(document.querySelector('.wvt-popover[aria-label="preview.view"]'), null)
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 8)
  assert.equal(preview.querySelectorAll('[data-wvt-session]').length, 11)
  assert.ok(preview.querySelector('[data-wvt-session="s-prototype"]') !== null)

  viewMenu = await openViewMenu()
  viewMenu.querySelector<HTMLButtonElement>('[data-wvt-preview-archived-filter="only"]')?.click()
  await wait()
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 3, 'archived-only omits empty Workspaces while keeping ancestors and pinned Workspaces')
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-old"]') !== null)
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-design"]'), null, 'active-only Workspaces without archived Sessions are omitted')
  assert.equal(preview.querySelectorAll('[data-wvt-session]').length, 1)
  assert.ok(preview.querySelector('[data-wvt-session="s-prototype"]') !== null)
  viewMenu = await openViewMenu()
  viewMenu.querySelector<HTMLButtonElement>('[data-wvt-preview-archived-filter="show"]')?.click()
  await wait()
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 8)

  viewMenu = await openViewMenu()
  viewMenu.querySelector<HTMLButtonElement>('[data-wvt-preview-view-option="flat"]')?.click()
  await wait()
  assert.equal(preview.querySelector('.wvt-wp')?.getAttribute('data-wvt-preview-view'), 'flat')
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 0)
  assert.equal(preview.querySelectorAll('[data-wvt-slot], [data-wvt-workspace-menu], [data-wvt-row]').length, 0)
  assert.ok(preview.querySelectorAll('[data-wvt-session]').length >= 11)
  viewMenu = await openViewMenu()
  assert.ok(viewMenu.querySelector('[data-wvt-preview-view-option="flat"]')?.getAttribute('aria-checked') === 'true')
  viewMenu.querySelector<HTMLButtonElement>('[data-wvt-preview-view-option="list"]')?.click()
  await wait()
  assert.equal(preview.querySelector('.wvt-wp')?.getAttribute('data-wvt-preview-view'), 'list')
  assert.equal(preview.querySelectorAll('[data-wvt-workspace]').length, 8)
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-projects"] [data-wvt-workspace="ws-design"]'), null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-design"]') !== null)
  viewMenu = await openViewMenu()
  viewMenu.querySelector<HTMLButtonElement>('[data-wvt-preview-view-option="tree"]')?.click()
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
  assert.equal(preview.querySelectorAll('[data-wvt-icon]').length, 0, 'all features off hides folder icons too')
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
  assert.ok(statusPopover.querySelector(".wvt-popover-title[data-wvt-drag-handle]") !== null, 'free movement keeps the drag handle')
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
  assert.equal(preview.querySelector('[data-wvt-preview-cycle-status]'), null, 'footer cycle button is gone')
  assert.equal(preview.querySelector('[data-wvt-preview-toggle-archive]'), null, 'footer archive button is gone')
  assert.ok(preview.querySelector('[data-wvt-session-archive="s-polish"]') !== null, 'hover archive action exists')
  assert.deepEqual(
    [...preview.querySelectorAll('[data-wvt-session="s-polish"] .wvt-wp-session-actions button')].map(button => button.getAttribute('aria-label')),
    ['preview.sessionActions', 'preview.archiveSession', 'preview.pinSession'],
  )
  const reviewPin = preview.querySelector<HTMLButtonElement>('[data-wvt-session="s-review"] [data-wvt-session-pin-toggle]')
  assert.ok(reviewPin !== null)
  assert.equal(reviewPin.getAttribute('aria-label'), 'preview.pinSession')
  reviewPin.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-session="s-review"] [data-wvt-session-pin-toggle]')?.getAttribute('aria-label'), 'preview.unpinSession')
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-design"] .wvt-wp-session-row')?.getAttribute('data-wvt-session'), 's-review')
  preview.querySelector<HTMLButtonElement>('[data-wvt-session="s-review"] [data-wvt-session-pin-toggle]')?.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-design"] .wvt-wp-session-row')?.getAttribute('data-wvt-session'), 's-polish')

  const openSessionMenu = async (sessionId: string): Promise<HTMLElement> => {
    const button = preview.querySelector<HTMLButtonElement>(`[data-wvt-session-menu="session:${sessionId}"]`)
    assert.ok(button !== null)
    button.click()
    await wait()
    const surface = document.querySelector<HTMLElement>('.wvt-popover[role="menu"][aria-label="preview.sessionActions"]')
    assert.ok(surface !== null)
    return surface
  }
  const sessionAction = (surface: HTMLElement, action: string): HTMLButtonElement => {
    const button = surface.querySelector<HTMLButtonElement>(`[data-wvt-session-action="${action}"]`)
    assert.ok(button !== null)
    return button
  }
  let sessionMenu = await openSessionMenu('s-polish')
  sessionAction(sessionMenu, 'cycle-status').click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-session="s-polish"]')?.getAttribute('data-state'), 'warning')

  sessionMenu = await openSessionMenu('s-polish')
  sessionAction(sessionMenu, 'pin').click()
  await wait()
  assert.ok(preview.querySelector('[data-wvt-session-pin="s-polish"]') !== null)
  assert.equal(document.querySelector('.wvt-popover[aria-label="preview.sessionActions"]'), null)

  sessionMenu = await openSessionMenu('s-polish')
  sessionAction(sessionMenu, 'rename').click()
  await wait()
  const renameSessionDialog = document.querySelector<HTMLElement>('.wvt-preview-prompt')!
  assert.ok(renameSessionDialog !== null)
  const renameSessionInput = renameSessionDialog.querySelector<HTMLInputElement>('.wvt-preview-prompt-input')!
  const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!
  inputSetter.call(renameSessionInput, 'Polish renamed')
  renameSessionInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  buttons(renameSessionDialog, 'preview.rename')[0]!.click()
  await wait()
  assert.match(preview.querySelector('[data-wvt-session="s-polish"]')?.textContent ?? '', /Polish renamed/)

  sessionMenu = await openSessionMenu('s-polish')
  sessionAction(sessionMenu, 'archive').click()
  await wait()
  assert.ok(preview.querySelector('[data-wvt-session="s-polish"]')?.classList.contains('is-archived'))
  const unarchiveButton = preview.querySelector<HTMLButtonElement>('[data-wvt-session="s-polish"] [data-wvt-session-archive="s-polish"]')
  assert.ok(unarchiveButton !== null)
  assert.equal(unarchiveButton.getAttribute('aria-label'), 'preview.unarchiveSession')
  unarchiveButton.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-session="s-polish"]')?.classList.contains('is-archived'), false)
  preview.querySelector<HTMLButtonElement>('[data-wvt-session="s-polish"] [data-wvt-session-archive="s-polish"]')?.click()
  await wait()
  assert.ok(preview.querySelector('[data-wvt-session="s-polish"]')?.classList.contains('is-archived'))

  const newSessionButton = preview.querySelector<HTMLButtonElement>('[data-wvt-new-session="ws-design"]')
  assert.ok(newSessionButton !== null)
  const designSessionsBefore = preview.querySelectorAll('[data-wvt-workspace="ws-design"] [data-wvt-session]').length
  newSessionButton.click()
  await wait()
  assert.equal(preview.querySelectorAll('[data-wvt-workspace="ws-design"] [data-wvt-session]').length, designSessionsBefore + 1)
  assert.ok(preview.querySelector('[data-wvt-session="s-custom-1"]')?.classList.contains('is-selected'))
  assert.match(preview.querySelector('[data-wvt-session="s-custom-1"]')?.textContent ?? '', /preview\.newSession/)

  const openWorkspaceMenu = async (workspaceId: string): Promise<HTMLElement> => {
    preview.querySelector<HTMLButtonElement>(`[data-wvt-workspace-menu="${workspaceId}"]`)!.click()
    await wait()
    const surface = document.querySelector<HTMLElement>('.wvt-popover[role="menu"][aria-label="preview.actions"]')
    assert.ok(surface !== null)
    return surface
  }
  let workspaceMenu = await openWorkspaceMenu('ws-design')
  workspaceMenu.querySelector<HTMLButtonElement>('[data-wvt-workspace-action="rename"]')!.click()
  await wait()
  const renameWorkspaceDialog = document.querySelector<HTMLElement>('.wvt-preview-prompt')!
  assert.ok(renameWorkspaceDialog !== null)
  const renameWorkspaceInput = renameWorkspaceDialog.querySelector<HTMLInputElement>('.wvt-preview-prompt-input')!
  inputSetter.call(renameWorkspaceInput, 'Design Lab')
  renameWorkspaceInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  buttons(renameWorkspaceDialog, 'preview.rename')[0]!.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-design"] .wvt-wp-title')?.textContent, 'Design Lab')

  workspaceMenu = await openWorkspaceMenu('ws-design')
  workspaceMenu.querySelector<HTMLButtonElement>('[data-wvt-workspace-action="archive-all"]')!.click()
  await wait()
  const designSessions = [...preview.querySelectorAll<HTMLElement>('[data-wvt-workspace="ws-design"] [data-wvt-session]')]
  assert.ok(designSessions.length >= 3)
  for (const row of designSessions) assert.ok(row.classList.contains('is-archived'), 'archive all sessions archives every row')

  const addWorkspace = preview.querySelector<HTMLButtonElement>('[data-wvt-add-workspace]')
  assert.ok(addWorkspace !== null)
  addWorkspace.click()
  await wait()
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-custom-1"]') !== null)
  assert.ok(preview.querySelector('[data-wvt-workspace="ws-custom-1"] [data-wvt-row]')?.classList.contains('is-selected'))
  assert.match(preview.querySelector('[data-wvt-workspace="ws-custom-1"] .wvt-wp-title')?.textContent ?? '', /preview\.newWorkspace/)
  workspaceMenu = await openWorkspaceMenu('ws-custom-1')
  assert.equal(workspaceMenu.querySelector<HTMLButtonElement>('[data-wvt-workspace-action="archive-all"]')?.disabled, true, 'empty workspace cannot archive all')
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await wait()
  preview.querySelector<HTMLButtonElement>('[data-wvt-new-session="ws-custom-1"]')!.click()
  await wait()
  assert.equal(preview.querySelectorAll('[data-wvt-workspace="ws-custom-1"] [data-wvt-session]').length, 1)
  workspaceMenu = await openWorkspaceMenu('ws-custom-1')
  workspaceMenu.querySelector<HTMLButtonElement>('[data-wvt-workspace-action="delete"]')!.click()
  await wait()
  const deleteDialog = document.querySelector<HTMLElement>('.wvt-preview-prompt')!
  assert.ok(deleteDialog !== null)
  buttons(deleteDialog, 'preview.deleteWorkspace')[0]!.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-workspace="ws-custom-1"]'), null)

  viewMenu = await openViewMenu()
  viewMenu.querySelector<HTMLButtonElement>('[data-wvt-preview-archived-filter="default"]')?.click()
  await wait()
  assert.equal(preview.querySelector('[data-wvt-session="s-polish"]'), null)
  reactRoot.unmount()
})

test('popover movement setting drives fixed pickers and preview overlays live', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  const trigger = host.querySelector<HTMLButtonElement>('[aria-label="settings.popoverMovement"]')
  assert.ok(trigger !== null)
  assert.match(trigger.textContent ?? '', /settings\.popoverMovementFree/)
  trigger.click()
  await wait()
  const fixedOption = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')]
    .find(button => button.textContent === 'settings.popoverMovementFixed')
  assert.ok(fixedOption !== undefined)
  fixedOption.click()
  await wait()
  assert.match(trigger.textContent ?? '', /settings\.popoverMovementFixed/)

  host.querySelector<HTMLButtonElement>('[data-wvt-editor="palette"] .wvt-swatch')!.click()
  await wait()
  assert.ok(host.querySelector('.wvt-picker') !== null)
  assert.equal(host.querySelector('.wvt-picker-head[data-wvt-drag-handle]'), null, 'fixed picker has no drag handle')
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await wait()

  host.querySelector<HTMLButtonElement>('#wvt-tab-preview')!.click()
  await wait()
  const preview = host.querySelector<HTMLElement>('[data-wvt-interactive-preview]')!
  preview.querySelector<HTMLButtonElement>('[data-wvt-workspace-menu="ws-design"]')!.click()
  await wait()
  const statusItem = [...document.querySelectorAll<HTMLButtonElement>('.wvt-popover[role="menu"] [role="menuitem"]')]
    .find(button => button.textContent === 'menu.status')
  assert.ok(statusItem !== undefined)
  statusItem.click()
  await wait()
  const statusPopover = document.querySelector<HTMLElement>('.wvt-popover-status')
  assert.ok(statusPopover !== null)
  assert.equal(statusPopover.querySelector('.wvt-popover-title[data-wvt-drag-handle]'), null, 'fixed status popover has no drag handle')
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


test('settings groups stay open and the sticky preview follows hover, focus, and live draft changes', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  const stage = (): HTMLElement => host.querySelector<HTMLElement>('[data-wvt-preview-stage="settings"]')!
  assert.ok(host.querySelector('[data-wvt-preview-dock]') !== null)
  assert.equal(stage().getAttribute('data-preview-idle'), 'true')
  assert.equal(stage().getAttribute('data-preview-focus'), null)
  const sidebar = host.querySelector<HTMLElement>('[data-settings-group="sidebar-rows"]')!
  assert.equal(host.querySelector('.wvt-settings-group-toggle'), null, 'top-level groups are not collapsible')
  assert.ok(sidebar.querySelector('[data-preview-target="pins"]') !== null)

  const pinsSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.pins"]')!
  mouseOver(host.querySelector('[data-preview-target="pins"]')!)
  await waitHover()
  pinsSwitch.click()
  await wait()
  const pinsRow = pinsSwitch.closest<HTMLElement>('.wvt-settings-row')!
  assert.ok(pinsRow.classList.contains('is-preview-target'))
  assert.equal(host.querySelector('.wvt-preview-frame.is-muted'), null)
  assert.equal(host.querySelector('.wvt-preview-off'), null)
  assert.equal(stage().querySelector('[data-wvt-anchor="pin"]'), null, 'off Pins removes the action from the live preview')
  assert.equal(stage().querySelector('[data-wvt-preview="pins"] [data-wvt-workspace]')?.getAttribute('data-wvt-workspace'), 'ws-design')

  const archiveRow = host.querySelector<HTMLElement>('[data-preview-target="archive-hiding"]')!
  mouseOver(archiveRow)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'archive-hiding')
  assert.ok(stage().querySelector('[data-wvt-workspace="ws-old"] [data-wvt-row]')?.classList.contains('wvt-dim'))
  assert.ok(stage().querySelector('[data-wvt-workspace="ws-design"] [data-wvt-session="s-review"]')?.classList.contains('is-archived'))
  const archiveSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.archive"]')!
  archiveSwitch.click()
  await wait()
  assert.equal(stage().querySelector('[data-wvt-workspace="ws-old"] [data-wvt-row]')?.classList.contains('wvt-dim'), false)

  const indicatorsSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.indicators"]')!
  mouseOver(host.querySelector('[data-preview-target="indicators"]')!)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'indicators')
  assert.ok(stage().querySelector('[data-wvt-slot="status"]') !== null)
  indicatorsSwitch.click()
  await wait()
  assert.equal(stage().querySelector('[data-wvt-slot="status"]'), null)
  indicatorsSwitch.click()
  await wait()
  assert.ok(stage().querySelector('[data-wvt-slot="status"]') !== null)

  const subagentSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.subagentActivity"]')!
  mouseOver(host.querySelector('[data-preview-target="subagent-activity"]')!)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'subagent-activity')
  assert.ok(stage().querySelector('.wvt-status-preview .wvt-tree-row.subagent') !== null, 'real StatusTree shows subagent rows')
  subagentSwitch.click()
  await wait()
  assert.equal(stage().querySelector('.wvt-status-preview .wvt-tree-row.subagent'), null)
  assert.ok(stage().querySelector('.wvt-status-preview .wvt-tree-row.session') !== null, 'active Sessions remain visible')
  subagentSwitch.click()
  await wait()

  mouseOver(host.querySelector('[data-wvt-editor="palette"]')!)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'palette-editor')
  assert.ok(stage().querySelector('[data-wvt-preview="palette-editor"] .wvt-wp') !== null)
  assert.equal(stage().querySelector('[data-wvt-workspace="ws-design"] [data-wvt-row]')?.getAttribute('data-wvt-color'), DEFAULT_SETTINGS.palette[0]?.id)
  assert.equal(stage().querySelector('[data-wvt-workspace="ws-research"] [data-wvt-row]')?.getAttribute('data-wvt-color'), DEFAULT_SETTINGS.palette[1]?.id, 'second visual Workspace uses the next palette entry with Pins off')
  const secondPaletteInput = host.querySelectorAll<HTMLInputElement>('[data-wvt-editor="palette"] .wvt-color-name')[1]!
  mouseOver(secondPaletteInput.closest('.wvt-reorder-item')!)
  await wait()
  assert.equal(stage().querySelector('[data-wvt-workspace="ws-design"] [data-wvt-row]')?.getAttribute('data-wvt-color'), DEFAULT_SETTINGS.palette[1]?.id, 'focused library row drives the preview')
  assert.equal(stage().querySelector('[data-wvt-workspace="ws-research"] [data-wvt-row]')?.getAttribute('data-wvt-color'), DEFAULT_SETTINGS.palette[2]?.id, 'second visual Workspace uses the next palette entry')
  const featureDisclosure = host.querySelector<HTMLButtonElement>('[data-feature="folder-colors"] .wvt-feature-disclosure')!
  assert.equal(featureDisclosure.getAttribute('aria-expanded'), 'true')
  featureDisclosure.click()
  await wait()
  assert.equal(featureDisclosure.getAttribute('aria-expanded'), 'false')
  assert.equal(host.querySelector('[data-feature="folder-colors"] .wvt-feature-body'), null)
  featureDisclosure.click()
  await wait()
  assert.ok(host.querySelector('[data-feature="folder-colors"] .wvt-feature-body') !== null)

  const syntaxSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.commentSyntaxHighlight"]')!
  mouseOver(host.querySelector('[data-preview-target="comment-syntax-highlight"]')!)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'comment-syntax-highlight')
  assert.ok(stage().querySelector('[data-wvt-preview="comment-syntax-highlight"] .wvt-md-token') !== null)
  syntaxSwitch.click()
  await wait()
  assert.equal(stage().querySelector('[data-wvt-preview="comment-syntax-highlight"] .wvt-md-token'), null)
  assert.ok(stage().querySelector('.wvt-preview-editor-plain') !== null)

  const rightClickSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.commentRightClickEdit"]')!
  mouseOver(host.querySelector('[data-preview-target="comment-right-click"]')!)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'comment-right-click')
  assert.ok(stage().querySelector('[data-wvt-comment-context="editor"]') !== null)
  rightClickSwitch.click()
  await wait()
  assert.ok(stage().querySelector('[data-wvt-comment-context="card"]') !== null)

  const limit = host.querySelector<HTMLInputElement>('input[type="number"]')!
  mouseOver(host.querySelector('[data-preview-target="comment-limit"]')!)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'comment-limit')
  assert.match(stage().querySelector('[data-wvt-comment-counter]')?.textContent ?? '', /max=8192/)
  const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!
  inputSetter.call(limit, '4096')
  limit.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  assert.match(stage().querySelector('[data-wvt-comment-counter]')?.textContent ?? '', /max=4096/)

  const commentSelect = host.querySelector<HTMLButtonElement>('[aria-label="settings.commentDisplay"]')!
  mouseOver(host.querySelector('[data-preview-target="comment-display"]')!)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'comment-display')
  assert.ok(stage().querySelector('[data-wvt-comment-preview="comment-display"][data-variant="dialog"]') !== null)

  const statusSelect = host.querySelector<HTMLButtonElement>('[aria-label="settings.statusDisplay"]')!
  mouseOver(host.querySelector('[data-preview-target="status-display"]')!)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'status-display')
  assert.equal(stage().querySelector('.wvt-status-preview')?.getAttribute('data-status-display'), 'popover')
  statusSelect.click()
  await wait()
  const dialogOption = [...document.querySelectorAll<HTMLButtonElement>('.wvt-popover-select [role="menuitemradio"]')]
    .find(option => option.textContent?.includes('settings.statusDisplayDialog'))
  assert.ok(dialogOption !== undefined)
  dialogOption.click()
  await wait()
  assert.equal(stage().querySelector('.wvt-status-preview')?.getAttribute('data-status-display'), 'dialog')
  assert.ok(stage().querySelector('.wvt-status-preview-dialog-title') !== null)

  const previewToggle = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.previews"]')!
  previewToggle.click()
  await wait()
  assert.equal(host.querySelector('[data-wvt-preview-stage]'), null)
  assert.equal(host.querySelector('[data-wvt-preview-dock]'), null)
  previewToggle.click()
  await wait()
  assert.ok(host.querySelector('[data-wvt-preview-dock]') !== null)
})

test('settings preview follows live hover without flicker or click latching', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  const stage = (): HTMLElement => host.querySelector<HTMLElement>('[data-wvt-preview-stage="settings"]')!
  const row = host.querySelector<HTMLElement>('[data-preview-target="archive-hiding"]')!
  assert.equal(stage().getAttribute('data-preview-idle'), 'true')

  mouseOver(row)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'archive-hiding')
  assert.ok(row.classList.contains('is-preview-target'))
  mouseOut(row)
  await wait()
  assert.equal(stage().getAttribute('data-preview-focus'), 'archive-hiding', 'brief leave keeps the preview without flicker')
  mouseOver(row)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'archive-hiding')
  mouseOut(row)
  await waitLeave()
  assert.equal(stage().getAttribute('data-preview-idle'), 'true')
  assert.equal(stage().getAttribute('data-preview-focus'), null)
  assert.equal(row.classList.contains('is-preview-target'), false)

  const dock = host.querySelector<HTMLElement>('[data-wvt-preview-dock]')!
  mouseOver(row)
  await waitHover()
  mouseOut(row)
  mouseOver(dock)
  await waitLeave()
  assert.equal(stage().getAttribute('data-preview-focus'), 'archive-hiding', 'a dock that grows over the hovered row must keep the preview instead of flickering')
  mouseOut(dock)
  await waitLeave()
  assert.equal(stage().getAttribute('data-preview-idle'), 'true')

  const archiveSwitch = host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.archive"]')!
  pointerDown()
  archiveSwitch.focus()
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-idle'), 'true', 'mouse focus never latches the preview')

  keyboardMode()
  archiveSwitch.blur()
  archiveSwitch.focus()
  await wait()
  assert.equal(stage().getAttribute('data-preview-focus'), 'archive-hiding')
  archiveSwitch.blur()
  await waitLeave()
  assert.equal(stage().getAttribute('data-preview-idle'), 'true')
})

test('live locale changes refresh the settings preview and the interactive preview fixture', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  const makeT = (language: 'en' | 'ru'): ((key: string, params?: Record<string, string | number>) => string) => (key, params) => {
    if (key === 'preview.row.research') return language === 'en' ? 'Research EN' : 'Исследования RU'
    return params === undefined ? key : key + ':' + Object.values(params).join(',')
  }
  const render = (language: 'en' | 'ru'): void => {
    reactRoot.render(React.createElement(SettingsSection, { t: makeT(language), service: service as never, page }))
  }
  render('en')
  await wait()
  const host = document.getElementById('host')!
  const stage = (): HTMLElement => host.querySelector<HTMLElement>('[data-wvt-preview-stage="settings"]')!
  mouseOver(host.querySelector('[data-preview-target="indicators"]')!)
  await waitHover()
  assert.match(stage().textContent ?? '', /Research EN/)

  render('ru')
  await wait()
  assert.match(stage().textContent ?? '', /Исследования RU/)

  const previewTab = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
    .find(tab => tab.textContent === 'settings.tabPreview')
  assert.ok(previewTab !== undefined)
  previewTab.click()
  await wait()
  const interactive = host.querySelector<HTMLElement>('[data-wvt-interactive-preview]')!
  assert.match(interactive.textContent ?? '', /Исследования RU/)

  render('en')
  await wait()
  assert.match(host.querySelector<HTMLElement>('[data-wvt-interactive-preview]')!.textContent ?? '', /Research EN/)
})

test('preview display mode switches between always and hover and keeps the disclosure gutter inert', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  const { service } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  const stage = (): HTMLElement => host.querySelector<HTMLElement>('[data-wvt-preview-stage="settings"]')!
  const trigger = host.querySelector<HTMLButtonElement>('[aria-label="settings.previewMode"]')!
  assert.match(trigger.textContent ?? '', /settings\.previewModeHover/)
  assert.equal(stage().getAttribute('data-preview-idle'), 'true')

  const gutter = host.querySelector<HTMLElement>('[data-feature="pins"] > .wvt-feature-row > .wvt-settings-disclosure-spacer')!
  mouseOver(gutter)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-idle'), 'true', 'hovering the disclosure gutter never activates the preview')

  trigger.click()
  await wait()
  const alwaysOption = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')]
    .find(button => button.textContent === 'settings.previewModeAlways')
  assert.ok(alwaysOption !== undefined)
  alwaysOption.click()
  await wait()
  assert.match(trigger.textContent ?? '', /settings\.previewModeAlways/)
  assert.equal(stage().getAttribute('data-preview-focus'), 'pins')
  assert.ok(host.querySelector('[data-preview-target="pins"]')!.classList.contains('is-preview-target'))

  const archive = host.querySelector<HTMLElement>('[data-preview-target="archive-hiding"]')!
  mouseOver(archive)
  await waitHover()
  assert.equal(stage().getAttribute('data-preview-focus'), 'archive-hiding')
  mouseOut(archive)
  await waitLeave()
  assert.equal(stage().getAttribute('data-preview-focus'), 'archive-hiding', 'always mode keeps the last previewed setting')
  assert.ok(archive.classList.contains('is-preview-target'))

  trigger.click()
  await wait()
  const hoverOption = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')]
    .find(button => button.textContent === 'settings.previewModeHover')
  assert.ok(hoverOption !== undefined)
  hoverOption.click()
  await wait()
  assert.equal(stage().getAttribute('data-preview-idle'), 'true')
  assert.equal(stage().getAttribute('data-preview-focus'), null)
  assert.equal(host.querySelectorAll('.wvt-settings-row.is-preview-target').length, 0)

  host.querySelector<HTMLButtonElement>('[role="switch"][aria-label="settings.previews"]')!.click()
  await wait()
  assert.equal(trigger.disabled, true, 'the display mode is disabled while settings previews are off')
})

test('color picker defaults to the active theme and keeps the settings channel chip in sync', async (ctx) => {
  document.body.innerHTML = '<div id="host"></div>'
  document.body.setAttribute('data-ds-dark-theme', '')
  ctx.after(() => { document.body.removeAttribute('data-ds-dark-theme') })
  const { service } = makeService()
  const reactRoot = createRoot(document.getElementById('host')!)
  ctx.after(() => reactRoot.unmount())
  reactRoot.render(React.createElement(SettingsSection, { t, service: service as never, page }))
  await wait()
  const host = document.getElementById('host')!
  const swatch = host.querySelector<HTMLButtonElement>('[data-wvt-editor="palette"] .wvt-swatch')!
  swatch.click()
  await wait()
  const selectedTab = (): string => host.querySelector<HTMLElement>('.wvt-picker-tab[aria-selected="true"]')?.textContent ?? ''
  assert.equal(selectedTab(), 'settings.dark', 'dark theme opens the dark channel by default')
  const activeChip = (): string => host.querySelector<HTMLElement>('[data-wvt-editor="palette"] .wvt-chip.active')?.textContent ?? ''
  assert.match(activeChip(), /settings\.dark/)
  const lightTab = [...host.querySelectorAll<HTMLButtonElement>('.wvt-picker-tab')]
    .find(button => button.textContent === 'settings.light')
  assert.ok(lightTab !== undefined)
  lightTab.click()
  await wait()
  assert.equal(selectedTab(), 'settings.light')
  assert.match(activeChip(), /settings\.light/, 'switching the picker channel moves the settings chip highlight')
  const darkTab = [...host.querySelectorAll<HTMLButtonElement>('.wvt-picker-tab')]
    .find(button => button.textContent === 'settings.dark')
  darkTab!.click()
  await wait()
  assert.match(activeChip(), /settings\.dark/)
})
