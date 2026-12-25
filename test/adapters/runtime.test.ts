import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { apply } from '../../src/client/main.ts'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import { createStateRoute } from '../../src/host/http.ts'
import { HostStateStore } from '../../src/host/store.ts'
import type { PluginStateDocument } from '../../src/shared/types.ts'

type Disposer = () => void

interface RegisteredEntry {
  name: string
  key?: string
  id?: string
  component?: unknown
}

function fakeContext(options: {
  settings?: Record<string, unknown>
  statuses?: Map<string, unknown>
  mark?: (sessionId: string, unread: boolean) => Promise<void>
  subagentAddress?: (sessionId: string) => unknown
  uiWorkspace?: { openSession(sessionId: string): void; openWorkspace?(workspaceId: string): Promise<void> }
} = {}): { ctx: any; disposers: Disposer[]; registered: RegisteredEntry[]; errors: string[]; state: () => PluginStateDocument | undefined } {
  const disposers: Disposer[] = []
  const registered: RegisteredEntry[] = []
  const errors: string[] = []
  const listeners = new Set<() => void>()
  const store = <T>(snapshot: T) => ({
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } },
  })
  const merged = { ...DEFAULT_SETTINGS, ...options.settings } as Record<string, unknown>
  const config: Record<string, { get: () => unknown }> = {}
  for (const field of [
    'featurePins', 'featureArchiveHiding', 'featureIndicators', 'featureRootIndicator',
    'featureSubagentActivity', 'featureFolderColors', 'folderColorTitle',
    'featureTags', 'featureComments', 'commentMarkdown', 'commentDisplay', 'commentMaxChars',
    'statusDisplay', 'statusCollapse', 'palette', 'tagPalette',
  ]) config[field] = { get: () => merged[field] }
  const hostStore = new HostStateStore(config, { warn: () => {}, error: (message: string) => { errors.push(message) } })
  hostStore.start({
    open: async (spec: unknown) => {
      const domainSpec = spec as { global: { schema: { parse(value: unknown): unknown }; initial: unknown } }
      let value = domainSpec.global.initial
      return {
        global: {
          get: () => value,
          set: async (next: unknown) => { domainSpec.global.schema.parse(next); value = next },
        },
        close: async () => {},
      }
    },
  } as never)
  const route = createStateRoute(hostStore)
  const previousFetch = globalThis.fetch
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const request = new Request(new URL(raw, 'http://localhost').href, init)
    return route.fetch(request)
  }) as typeof fetch
  disposers.push(() => { globalThis.fetch = previousFetch; void hostStore.close() })
  const ctx = {
    effect: (run: () => Disposer | void) => { const off = run(); if (typeof off === 'function') disposers.push(off) },
    slots: {
      register: (slotOptions: { name: string; key?: string; id?: string }, component?: unknown) => {
        registered.push({ ...slotOptions, component })
        return () => {}
      },
      inject: (_name: string, run: () => Disposer) => run(),
      entries: () => [], getVersion: () => 0, subscribe: () => () => {},
    },
    locale: { register: () => () => {}, bind: () => (key: string) => key, getSnapshot: () => ({ active: 'en', revision: 0 }) },
    contextMenus: { register: () => () => {} },
    workspaces: { list: store({ phase: 'ready', items: [{ workspaceId: 'root', title: 'Root', path: '/root', sessionIds: [] }, { workspaceId: 'child', title: 'Child', path: '/root/child', sessionIds: [] }], archivedSessionIds: [] }) },
    sessions: {
      list: store({ phase: 'ready', byId: {} }),
      ...(options.subagentAddress === undefined ? {} : { subagentAddress: options.subagentAddress }),
    },
    uiSession: {
      sessionStatus: {
        ...store(options.statuses ?? new Map()),
        mark: options.mark ?? (async () => {}),
      },
    },
    ...(options.uiWorkspace === undefined ? {} : { uiWorkspace: options.uiWorkspace }),
    modules: { manifest: { release: { version: '0.3.0-rc.2' } } },
    logger: { warn: () => {}, error: (message: string) => { errors.push(message) } },
  }
  return {
    ctx, disposers, registered, errors,
    state: () => { const ready = hostStore.readyState(); return ready.ok ? ready.state : undefined },
  }
}

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 60))
const mounted: { root: Root; host: HTMLElement }[] = []

function rowMarkup(id: string, title: string): string {
  return `
    <div class="groupSection_x" id="sec-${id}">
      <div data-row-key="workspace:${id}" role="treeitem" id="row-${id}">
        <span class="slot_x folder_x"></span>
        <span class="projectText_x"><span class="title_x">${title}</span></span>
        <span class="rowActions_x"><button type="button" class="native-menu">…</button></span>
      </div>
    </div>`
}

function fixture(ids: readonly string[] = ['root', 'child']): void {
  const rows = ids.map(id => rowMarkup(id, id[0]!.toUpperCase() + id.slice(1))).join('')
  document.body.innerHTML = `<div role="tree" id="tree">${rows}</div>`
}

async function renderToken(entry: RegisteredEntry | undefined, props: Record<string, unknown> = {}): Promise<HTMLElement> {
  assert.ok(entry !== undefined)
  assert.equal(typeof entry.component, 'function')
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  root.render(React.createElement(entry.component as React.FunctionComponent<Record<string, unknown>>, props))
  mounted.push({ root, host })
  await wait()
  return host
}

function unmountAll(): void {
  for (const { root, host } of mounted.splice(0)) {
    root.unmount()
    host.remove()
  }
}

function entryOf(registered: RegisteredEntry[], name: string): RegisteredEntry | undefined {
  return registered.find(entry => entry.name === name)
}

test('runtime injects DOM widgets, hooks, and overlay styles, and cleans up', async () => {
  localStorage.clear()
  fixture()
  localStorage.setItem('dsh.workspace.view.v3', JSON.stringify({ groupBy: 'workspace', archivedFilter: 'default' }))
  localStorage.setItem('dsh.workspace.pins.v1', JSON.stringify({ version: 1, order: ['root'] }))
  localStorage.setItem('dsh.workspace.colors.v1', JSON.stringify({ version: 1, colors: { root: 'indigo' } }))
  localStorage.setItem('dsh.workspace.tags.v1', JSON.stringify({ version: 1, tags: { root: 'focus' } }))
  localStorage.setItem('dsh.workspace.notes.v1', JSON.stringify({ version: 1, notes: { root: { text: 'a note', updatedAt: 1 } } }))
  const { ctx, disposers, registered, errors } = fakeContext()
  apply(ctx)
  await wait()
  await wait()

  assert.deepEqual(errors, [])
  assert.ok(entryOf(registered, 'settings.section') !== undefined)
  assert.ok(entryOf(registered, 'settings.section.icon') !== undefined)
  assert.ok(entryOf(registered, 'shell.overlay') !== undefined)
  for (const name of ['sidebar.workspaces.workspace.row.trailing', 'sidebar.workspaces.workspace.row.action', 'sidebar.workspaces.workspace.row.hover']) {
    assert.equal(entryOf(registered, name), undefined, 'the DOM variant must not depend on native Workspace-row slots')
  }

  const rootRow = document.getElementById('row-root')!
  const childRow = document.getElementById('row-child')!
  const resting = rootRow.querySelector<HTMLElement>(':scope > [data-wvt-resting]')
  assert.ok(resting !== null)
  assert.ok(resting.querySelector('[data-wvt-slot="pinIndicator"]') !== null)
  assert.ok(resting.querySelector('[data-wvt-anchor="tag"]') !== null, 'resting tag is clickable')
  assert.ok(resting.querySelector('[data-wvt-anchor="comment"]') !== null, 'resting comment is clickable')
  assert.equal(rootRow.querySelector('[class*="rowActions"] [data-wvt-anchor="tag"]'), null)
  assert.equal(rootRow.querySelector('[class*="rowActions"] [data-wvt-anchor="comment"]'), null)

  const childResting = childRow.querySelector<HTMLElement>(':scope > [data-wvt-resting]')
  assert.ok(childResting !== null)
  assert.equal(childResting.querySelector('[data-wvt-anchor="tag"]'), null, 'no tag control without a tag')
  assert.equal(childResting.querySelector('[data-wvt-anchor="comment"]'), null, 'no comment control without a comment')

  const rootActions = rootRow.querySelector<HTMLElement>(':scope > [class*="rowActions"]')
  const actionSlot = rootActions?.querySelector<HTMLElement>(':scope > [data-wvt-actions]')
  assert.ok(actionSlot != null)
  const actionButtons = [...actionSlot.querySelectorAll('[data-wvt-anchor]')].map(node => node.getAttribute('data-wvt-anchor'))
  assert.deepEqual(actionButtons, ['pin'])
  assert.equal(actionSlot, rootActions?.lastElementChild, 'injected actions follow the native controls')

  assert.equal(rootRow.getAttribute('data-wvt-row'), '')
  assert.equal(rootRow.getAttribute('data-wvt-color'), 'indigo')
  assert.equal(rootRow.hasAttribute('data-wvt-color-glyph'), true)
  assert.equal(rootRow.hasAttribute('data-wvt-color-title'), true)
  assert.equal(document.getElementById('tree')!.classList.contains('wvt-order'), true)
  assert.equal(document.getElementById('sec-root')!.style.order, '0')
  assert.equal(document.getElementById('sec-child')!.style.order, '1')

  const overlay = await renderToken(entryOf(registered, 'shell.overlay'))
  const style = overlay.querySelector('style[data-wvt-style]')
  assert.ok(style !== null)
  assert.match(style.textContent ?? '', /.wvt-actions/)
  assert.match(style.textContent ?? '', /--wvt-color-indigo/)
  assert.match(style.textContent ?? '', /wvt-hidden/)
  assert.match(style.textContent ?? '', /data-wvt-color-glyph/)
  assert.match(style.textContent ?? '', /class\*="menuOpen"/)

  unmountAll()
  for (const off of disposers.reverse()) off()
  assert.equal(document.getElementById('row-root')!.hasAttribute('data-wvt-row'), false)
  assert.equal(document.getElementById('row-root')!.hasAttribute('data-wvt-color'), false)
  assert.equal(document.getElementById('tree')!.classList.contains('wvt-order'), false)
  assert.equal(document.getElementById('sec-root')!.style.order, '')
  assert.equal(document.querySelectorAll('[data-wvt-resting], [data-wvt-actions], [data-wvt-root]').length, 0)
})

test('status dots follow the root sub-setting and use the stock loader', async () => {
  localStorage.clear()
  fixture()
  const statuses = new Map([['s1', { running: true }]])
  const { ctx, disposers } = fakeContext({ settings: { featureRootIndicator: false }, statuses })
  ctx.sessions.list = {
    getSnapshot: () => ({ phase: 'ready', byId: { s1: { id: 's1', title: 'One' } } }),
    subscribe: () => () => {},
  }
  ctx.workspaces.list = {
    getSnapshot: () => ({ phase: 'ready', archivedSessionIds: [], items: [
      { workspaceId: 'root', title: 'Root', path: '/root', sessionIds: [] },
      { workspaceId: 'child', title: 'Child', path: '/root/child', sessionIds: ['s1'] },
    ] }),
    subscribe: () => () => {},
  }
  apply(ctx)
  await wait()
  await wait()
  const root = document.getElementById('row-root')!
  const child = document.getElementById('row-child')!
  assert.equal(root.querySelector('[data-wvt-anchor="status"]'), null)
  const dot = child.querySelector('[data-wvt-anchor="status"]')
  assert.ok(dot !== null, child.innerHTML)
  assert.equal(dot?.getAttribute('data-state'), 'ongoing')
  assert.ok(dot?.querySelector('.wvt-spinner') !== null)
  unmountAll()
  for (const off of disposers.reverse()) off()
})

test('the tag badge opens one menu and saves or clears a tag', async () => {
  localStorage.clear()
  fixture(['root'])
  localStorage.setItem('dsh.workspace.tags.v1', JSON.stringify({ version: 1, tags: { root: 'focus' } }))
  const { ctx, disposers, registered, state } = fakeContext()
  apply(ctx)
  await wait()
  await wait()
  await renderToken(entryOf(registered, 'shell.overlay'))
  const badge = document.querySelector<HTMLElement>('#row-root [data-wvt-resting] [data-wvt-anchor="tag"]')
  assert.ok(badge !== null)
  assert.equal(badge.hasAttribute('title'), false, 'no native title on the tag badge')
  badge.click()
  await wait()
  await wait()
  const menu = document.querySelector('.wvt-popover.wvt-popover-tag')
  assert.ok(menu !== null)
  assert.equal(menu.getAttribute('role'), 'menu')
  assert.equal(menu.querySelectorAll('input').length, 0, 'no search field')
  assert.equal(menu.querySelectorAll('.wvt-tag-search').length, 0)
  assert.ok(menu.querySelector('.wvt-tag-option-icon svg') !== null, 'the No tag row keeps its glyph')
  assert.equal(menu.querySelector('.wvt-tag-option-icon svg')?.querySelectorAll('path').length, 1, 'No tag uses the primary tag glyph')
  assert.equal([...menu.querySelectorAll('button')].some(button => button.textContent === 'tag.remove'), false)
  const options = [...menu.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
  assert.ok(options.length >= 3)
  const build = options.find(option => option.textContent?.includes('Build'))
  assert.ok(build !== undefined)
  build.click()
  await wait()
  await wait()
  assert.equal(state()?.workspaces.root?.tagId, 'build')
  const badgeAfter = document.querySelector<HTMLElement>('#row-root [data-wvt-resting] [data-wvt-anchor="tag"]')
  assert.equal(document.activeElement === badgeAfter, true, 'focus returns to the tag badge')
  badgeAfter?.click()
  await wait()
  await wait()
  const noTag = [...document.querySelectorAll<HTMLElement>('.wvt-popover-tag [role="menuitemradio"]')]
    .find(option => option.getAttribute('aria-checked') === 'false' && option.textContent?.includes('tag.none'))
  assert.ok(noTag !== undefined)
  noTag.click()
  await wait()
  assert.equal(state()?.workspaces.root?.tagId, undefined)
  unmountAll()
  for (const off of disposers.reverse()) off()
})

test('row tooltips replace native title on comment and tag', async () => {
  localStorage.clear()
  fixture(['root'])
  localStorage.setItem('dsh.workspace.tags.v1', JSON.stringify({ version: 1, tags: { root: 'focus' } }))
  localStorage.setItem('dsh.workspace.notes.v1', JSON.stringify({ version: 1, notes: { root: { text: 'a note', updatedAt: 1 } } }))
  const { ctx, disposers } = fakeContext()
  apply(ctx)
  await wait()
  await wait()
  const tag = document.querySelector<HTMLElement>('#row-root [data-wvt-resting] [data-wvt-anchor="tag"]')
  const comment = document.querySelector<HTMLElement>('#row-root [data-wvt-resting] [data-wvt-anchor="comment"]')
  assert.ok(tag !== null)
  assert.ok(comment !== null)
  assert.equal(tag.hasAttribute('title'), false)
  assert.equal(comment.hasAttribute('title'), false)
  tag.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true }))
  await new Promise(resolve => setTimeout(resolve, 560))
  assert.equal(document.querySelector('.wvt-tooltip')?.textContent, 'row.tagChange')
  tag.dispatchEvent(new window.MouseEvent('mouseout', { bubbles: true }))
  await wait()
  assert.equal(document.querySelector('.wvt-tooltip'), null)
  comment.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true }))
  await new Promise(resolve => setTimeout(resolve, 560))
  assert.equal(document.querySelector('.wvt-tooltip')?.textContent, 'row.comment')
  comment.dispatchEvent(new window.MouseEvent('mouseout', { bubbles: true }))
  await wait()
  unmountAll()
  for (const off of disposers.reverse()) off()
})

test('comment read view renders Markdown only while commentMarkdown is on', async () => {
  localStorage.clear()
  localStorage.setItem('dsh.workspace.notes.v1', JSON.stringify({
    version: 1,
    notes: { root: { text: '**bold** note', updatedAt: Date.now() } },
  }))

  fixture(['root'])
  const first = fakeContext()
  apply(first.ctx)
  await wait()
  await wait()
  await renderToken(entryOf(first.registered, 'shell.overlay'))
  document.querySelector<HTMLElement>('#row-root [data-wvt-resting] [data-wvt-anchor="comment"]')?.click()
  await wait()
  await wait()
  assert.ok(document.querySelector('.wvt-comment-dialog') !== null)
  assert.ok(document.querySelector('.wvt-md strong') !== null)
  unmountAll()
  for (const off of first.disposers.reverse()) off()

  fixture(['root'])
  const second = fakeContext({ settings: { commentMarkdown: false } })
  apply(second.ctx)
  await wait()
  await wait()
  await renderToken(entryOf(second.registered, 'shell.overlay'))
  document.querySelector<HTMLElement>('#row-root [data-wvt-resting] [data-wvt-anchor="comment"]')?.click()
  await wait()
  await wait()
  assert.equal(document.querySelector('.wvt-md'), null)
  assert.match(document.querySelector('.wvt-comment-text')?.textContent ?? '', /\*\*bold\*\* note/)
  unmountAll()
  for (const off of second.disposers.reverse()) off()
})

test('popover comment display shows a compact view, edits in the dialog, and deletes', async () => {
  localStorage.clear()
  localStorage.setItem('dsh.workspace.notes.v1', JSON.stringify({
    version: 1,
    notes: { root: { text: '**bold** note', updatedAt: Date.now() } },
  }))
  fixture(['root'])
  const { ctx, disposers, registered, state } = fakeContext({ settings: { commentDisplay: 'popover' } })
  apply(ctx)
  await wait()
  await wait()
  await renderToken(entryOf(registered, 'shell.overlay'))
  document.querySelector<HTMLElement>('#row-root [data-wvt-resting] [data-wvt-anchor="comment"]')?.click()
  await wait()
  await wait()
  const popover = document.querySelector('.wvt-popover-comment .wvt-comment-card.is-popover')
  assert.ok(popover !== null)
  assert.equal(document.querySelector('.wvt-comment-dialog'), null)
  assert.ok(popover.querySelector('.wvt-md strong') !== null)
  const edit = [...popover.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'note.edit')
  assert.ok(edit !== undefined)
  edit.click()
  await wait()
  await wait()
  const dialog = document.querySelector('.wvt-comment-dialog')
  assert.ok(dialog !== null)
  const textarea = dialog.querySelector('textarea')
  assert.ok(textarea !== null, 'Edit opens the dialog directly in edit mode')
  assert.equal(textarea.value, '**bold** note')
  const cancel = [...dialog.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'note.cancel')
  assert.ok(cancel !== undefined)
  cancel.click()
  await wait()
  await wait()
  assert.equal(document.querySelector('.wvt-comment-dialog'), null)

  document.querySelector<HTMLElement>('#row-root [data-wvt-resting] [data-wvt-anchor="comment"]')?.click()
  await wait()
  await wait()
  const remove = [...document.querySelectorAll<HTMLButtonElement>('.wvt-popover-comment button')]
    .find(button => button.textContent === 'note.delete')
  assert.ok(remove !== undefined)
  remove.click()
  await wait()
  await wait()
  assert.ok(document.querySelector('.wvt-confirm-delete') !== null, 'Delete asks for confirmation first')
  const confirm = [...document.querySelectorAll<HTMLButtonElement>('.wvt-confirm-delete button')]
    .find(button => button.textContent === 'note.delete')
  assert.ok(confirm !== undefined)
  confirm.click()
  await wait()
  await wait()
  assert.equal(document.querySelector('.wvt-popover-comment'), null)
  assert.equal(state()?.workspaces.root?.note, undefined)
  assert.equal(document.querySelector('#row-root [data-wvt-anchor="comment"]'), null)
  unmountAll()
  for (const off of disposers.reverse()) off()
})

test('flat view leaves rows untouched while the settings section stays registered', async () => {
  localStorage.clear()
  fixture()
  localStorage.setItem('dsh.workspace.view.v3', JSON.stringify({ groupBy: 'flat', archivedFilter: 'default' }))
  const { ctx, disposers, registered } = fakeContext()
  apply(ctx)
  await wait()
  await wait()
  assert.equal(document.querySelectorAll('[data-wvt-row]').length, 0)
  assert.equal(document.querySelectorAll('[data-wvt-resting], [data-wvt-actions], [data-wvt-root]').length, 0)
  assert.ok(entryOf(registered, 'settings.section') !== undefined)
  assert.ok(entryOf(registered, 'shell.overlay') !== undefined)
  unmountAll()
  for (const off of disposers.reverse()) off()
})

test('status tree workspace activation calls native openWorkspace', async () => {
  localStorage.clear()
  fixture(['root'])
  const openedWorkspaces: string[] = []
  const statuses = new Map([['s1', { running: true }]])
  const { ctx, disposers, registered } = fakeContext({
    statuses,
    uiWorkspace: { openSession: () => {}, openWorkspace: async workspaceId => { openedWorkspaces.push(workspaceId) } },
  })
  ctx.sessions.list = {
    getSnapshot: () => ({ phase: 'ready', byId: { s1: { id: 's1', title: 'One' } } }),
    subscribe: () => () => {},
  }
  ctx.workspaces.list = {
    getSnapshot: () => ({ phase: 'ready', archivedSessionIds: [], items: [{ workspaceId: 'root', title: 'Root', path: '/root', sessionIds: ['s1'] }] }),
    subscribe: () => () => {},
  }
  apply(ctx)
  await wait()
  await wait()
  await renderToken(entryOf(registered, 'shell.overlay'))
  const status = document.querySelector<HTMLElement>('#row-root [data-wvt-anchor="status"]')
  assert.ok(status !== null)
  status.click()
  await wait()
  await wait()
  const treeItems = [...document.querySelectorAll<HTMLElement>('.wvt-tree [role="treeitem"]')]
  assert.ok(treeItems.length >= 1)
  treeItems[0]!.click()
  await wait()
  assert.deepEqual(openedWorkspaces, ['root'])
  unmountAll()
  for (const off of disposers.reverse()) off()
})

test('open Workspace hover cards get status lines from the projection', async () => {
  localStorage.clear()
  document.body.innerHTML = `
    <div role="tree" id="tree">
      <div class="groupSection_x" id="sec-root">
        <span style="anchor-name: --card-root">
          <div data-row-key="workspace:root" role="treeitem" id="row-root">
            <span class="slot_x folder_x"></span>
            <span class="projectText_x"><span class="title_x">Root</span></span>
            <span class="rowActions_x"><button type="button" class="native-menu">…</button></span>
          </div>
        </span>
      </div>
    </div>
    <span class="portal_x"><div class="card_x" style="position-anchor: --card-root">
      <div class="hoverContent_x"><div class="hoverTitle_x">Root</div></div>
    </div></span>`
  const statuses = new Map([['s1', { running: true }]])
  const { ctx, disposers } = fakeContext({ statuses })
  ctx.sessions.list = {
    getSnapshot: () => ({ phase: 'ready', byId: { s1: { id: 's1', title: 'One' } } }),
    subscribe: () => () => {},
  }
  ctx.workspaces.list = {
    getSnapshot: () => ({ phase: 'ready', archivedSessionIds: [], items: [{ workspaceId: 'root', title: 'Root', path: '/root', sessionIds: ['s1'] }] }),
    subscribe: () => () => {},
  }
  apply(ctx)
  await wait()
  await wait()
  const block = document.querySelector('.hoverContent_x .wvt-hover-status')
  assert.ok(block !== null)
  assert.equal(block.querySelector('.wvt-hover-status-label')?.textContent, '1 status.running')
  assert.ok(block.querySelector('.wvt-spinner') !== null)
  unmountAll()
  for (const off of disposers.reverse()) off()
  assert.equal(document.querySelector('.wvt-hover-status'), null)
})

test('status details opens as a dialog, expands subagent sessions, and marks unread sessions read', async () => {
  localStorage.clear()
  fixture(['root'])
  const marked: [string, boolean][] = []
  const { ctx, disposers, registered } = fakeContext({
    settings: { statusDisplay: 'dialog', statusCollapse: 'subagents' },
    statuses: new Map([['s1', { completionUnread: true }], ['sub', { running: true }]]),
    mark: async (id, unread) => { marked.push([id, unread]) },
    uiWorkspace: { openSession: () => {} },
  })
  ctx.sessions.list = {
    getSnapshot: () => ({
      phase: 'ready',
      byId: {
        s1: { id: 's1', title: 'One' },
        sub: { id: 'sub', title: 'Helper', origin: 'subagent', running: true },
      },
      projectionsBySession: { s1: { values: { subagentCatalog: [{ id: 'sub' }] } } },
    }),
    subscribe: () => () => {},
  }
  ctx.workspaces.list = {
    getSnapshot: () => ({
      phase: 'ready', archivedSessionIds: [], items: [{ workspaceId: 'root', title: 'Root', path: '/root', sessionIds: ['s1'] }],
    }),
    subscribe: () => () => {},
  }
  apply(ctx)
  await wait()
  await wait()
  await renderToken(entryOf(registered, 'shell.overlay'))
  document.querySelector<HTMLElement>('#row-root [data-wvt-anchor="status"]')?.click()
  await wait()
  await wait()
  assert.ok(document.querySelector('.wvt-status-dialog') !== null)
  assert.equal(document.querySelector('.wvt-popover-status'), null)
  const sessionRow = document.querySelector<HTMLElement>('.wvt-tree-row.session')
  assert.ok(sessionRow !== null)
  assert.equal(sessionRow.getAttribute('aria-expanded'), 'false')
  assert.equal(document.querySelector('.wvt-tree-row.subagent'), null)
  sessionRow.querySelector<HTMLButtonElement>('.wvt-tree-chevron')?.click()
  await wait()
  const subagent = document.querySelector<HTMLElement>('.wvt-tree-row.subagent')
  assert.ok(subagent !== null)
  assert.match(subagent.textContent ?? '', /Helper/)
  assert.match(subagent.querySelector('.wvt-tree-meta')?.textContent ?? '', /status\.running/)
  const markAll = [...document.querySelectorAll<HTMLButtonElement>('.wvt-status-actions button')]
    .find(button => button.textContent?.startsWith('status.markAllReadWithCount'))
  assert.ok(markAll !== undefined)
  markAll.click()
  await wait()
  await wait()
  assert.deepEqual(marked, [['s1', false]])
  unmountAll()
  for (const off of disposers.reverse()) off()
})

test('comment editor enforces the configured limit and keeps longer stored notes visible', async () => {
  localStorage.clear()
  localStorage.setItem('dsh.workspace.notes.v1', JSON.stringify({
    version: 1,
    notes: { root: { text: 'x'.repeat(300), updatedAt: Date.now() } },
  }))
  fixture(['root'])
  const { ctx, disposers, registered } = fakeContext({ settings: { commentMaxChars: 256 } })
  apply(ctx)
  await wait()
  await wait()
  await renderToken(entryOf(registered, 'shell.overlay'))
  document.querySelector<HTMLElement>('#row-root [data-wvt-resting] [data-wvt-anchor="comment"]')?.click()
  await wait()
  await wait()
  const dialog = document.querySelector('.wvt-comment-dialog')
  assert.ok(dialog !== null)
  const edit = [...dialog.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'note.edit')
  assert.ok(edit !== undefined)
  edit.click()
  await wait()
  const textarea = dialog.querySelector('textarea')
  assert.ok(textarea !== null)
  assert.equal(textarea.hasAttribute('maxlength'), false, 'grapheme limit is validated, not a code-unit maxlength')
  assert.equal(textarea.value.length, 300)
  assert.ok(dialog.querySelector('.wvt-comment-error')?.textContent?.includes('note.overLimit'))
  const save = [...dialog.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'note.save')
  assert.equal(save?.disabled, true)
  const cancel = [...dialog.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'note.cancel')
  cancel?.click()
  await wait()
  unmountAll()
  for (const off of disposers.reverse()) off()
})

test('saving a comment preserves grapheme clusters whose UTF-16 length exceeds the limit', async () => {
  localStorage.clear()
  localStorage.setItem('dsh.workspace.notes.v1', JSON.stringify({
    version: 1,
    notes: { root: { text: 'seed', updatedAt: Date.now() } },
  }))
  fixture(['root'])
  const { ctx, disposers, registered, state } = fakeContext({ settings: { commentMaxChars: 256 } })
  apply(ctx)
  await wait()
  await wait()
  await renderToken(entryOf(registered, 'shell.overlay'))
  document.querySelector<HTMLElement>('#row-root [data-wvt-resting] [data-wvt-anchor="comment"]')?.click()
  await wait()
  await wait()
  const dialog = document.querySelector('.wvt-comment-dialog')
  assert.ok(dialog !== null)
  const edit = [...dialog.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'note.edit')
  assert.ok(edit !== undefined)
  edit.click()
  await wait()
  const textarea = dialog.querySelector('textarea')!
  const emoji = '😀'.repeat(200)
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!
  setter.call(textarea, emoji)
  textarea.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  const save = [...dialog.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent === 'note.save')
  assert.equal(save?.disabled, false)
  save?.click()
  await wait()
  await wait()
  assert.equal(state()?.workspaces.root?.note?.text, emoji, 'valid grapheme-bounded comments are saved intact')
  unmountAll()
  for (const off of disposers.reverse()) off()
})

test('same-tab view mode switch refreshes decorations without a reload', async () => {
  localStorage.clear()
  localStorage.setItem('dsh.workspace.view.v5', JSON.stringify({ groupBy: 'workspace-tree', archivedFilter: 'default' }))
  fixture(['root'])
  const { ctx, disposers, registered } = fakeContext()
  apply(ctx)
  await wait()
  await wait()
  await renderToken(entryOf(registered, 'shell.overlay'))
  assert.ok(document.querySelectorAll('[data-wvt-resting]').length > 0)
  localStorage.setItem('dsh.workspace.view.v5', JSON.stringify({ groupBy: 'flat', archivedFilter: 'default' }))
  await new Promise(resolve => setTimeout(resolve, 500))
  assert.equal(document.querySelectorAll('[data-wvt-row]').length, 0)
  assert.equal(document.querySelectorAll('[data-wvt-resting], [data-wvt-actions]').length, 0)
  unmountAll()
  for (const off of disposers.reverse()) off()
})
