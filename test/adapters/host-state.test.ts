import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import { createInitialState } from '../../src/shared/state.ts'
import type { PluginStateDocument } from '../../src/shared/types.ts'
import { FetchHostStatePort } from '../../src/client/adapters/host-state.ts'
import { readLegacyImportPayload } from '../../src/client/adapters/legacy-local-state.ts'
import { WorkspaceStateService } from '../../src/client/application/state-service.ts'

interface Call { url: string; method: string; body?: unknown }

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

const storageWith = (values: Record<string, string>): Pick<Storage, 'getItem'> => ({
  getItem: key => values[key] ?? null,
})

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 10))

test('legacy localStorage reader validates and drops malformed values', () => {
  const storage = storageWith({
    'dsh.workspace.pins.v1': JSON.stringify({ version: 1, order: ['ws-1', 'ws-1', '', 42] }),
    'dsh.workspace.colors.v1': JSON.stringify({ version: 1, colors: { 'ws-1': 'teal', bad: 3 } }),
    'dsh.workspace.tags.v1': JSON.stringify({ version: 1, tags: { 'ws-1': 'focus' } }),
    'dsh.workspace.notes.v1': JSON.stringify({ version: 1, notes: {
      'ws-1': { text: '  hello  ', updatedAt: 12 },
      bad: { text: '', updatedAt: 1 },
      other: { text: 'bad\u0000', updatedAt: 1 },
    } }),
    'dsh.workspace.settings-compat.v1': JSON.stringify({ version: 1, values: { commentDisplay: 'popover', statusCollapse: 'bogus', commentMaxChars: 512 } }),
    'dsh.workspace.commentDisplay.v1': JSON.stringify({ version: 1, value: 'dialog' }),
  })
  const payload = readLegacyImportPayload(storage)
  assert.deepEqual(payload.pins, ['ws-1'])
  assert.deepEqual(payload.colors, { 'ws-1': 'teal' })
  assert.deepEqual(payload.tags, { 'ws-1': 'focus' })
  assert.deepEqual(payload.notes, { 'ws-1': { text: 'hello', updatedAt: 12 } })
  assert.equal(payload.settingsCompat?.commentDisplay, 'popover')
  assert.equal(payload.settingsCompat?.statusCollapse, undefined)
  assert.equal(payload.settingsCompat?.commentMaxChars, 512)
  assert.deepEqual(readLegacyImportPayload(undefined), { pins: [], colors: {}, tags: {}, notes: {} })
  assert.deepEqual(readLegacyImportPayload(storageWith({ 'dsh.workspace.notes.v1': 'not json' })).notes, {})
})

test('FetchHostStatePort migrates legacy state once and exposes ready state', async () => {
  const calls: Call[] = []
  const state = createInitialState()
  const migrated: PluginStateDocument = {
    ...state,
    revision: 1,
    pins: ['ws-1'],
    workspaces: { 'ws-1': { tagId: 'focus' } },
    meta: { legacyLocalStorageMigrated: true, createdAt: 100, updatedAt: 100 },
  }
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call: Call = { url: String(input), method: init?.method ?? 'GET', ...(init?.body === undefined ? {} : { body: JSON.parse(String(init.body)) }) }
    calls.push(call)
    if (call.method === 'GET') return json(200, { ok: true, state })
    if (call.method === 'POST') {
      const body = call.body as { baseRevision: number; mutation: { kind: string } }
      assert.equal(body.baseRevision, 0)
      assert.equal(body.mutation.kind, 'legacy.import')
      return json(200, { ok: true, changed: true, state: migrated })
    }
    return json(404, {})
  }) as typeof fetch
  const port = new FetchHostStatePort({
    fetcher,
    storage: storageWith({
      'dsh.workspace.pins.v1': JSON.stringify({ version: 1, order: ['ws-1'] }),
      'dsh.workspace.tags.v1': JSON.stringify({ version: 1, tags: { 'ws-1': 'focus' } }),
    }),
    pollMs: 100000,
  })
  port.start()
  await wait()
  assert.equal(port.getSnapshot().status, 'ready')
  assert.equal(port.getSnapshot().state?.revision, 1)
  assert.equal(calls.filter(call => call.method === 'POST').length, 1)
  const legacyBody = calls.find(call => call.method === 'POST')?.body as { mutation: { legacy: { pins: string[] } } }
  assert.deepEqual(legacyBody.mutation.legacy.pins, ['ws-1'])
  port.dispose()

  const calls2: Call[] = []
  const already = new FetchHostStatePort({
    fetcher: (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls2.push({ url: String(input), method: init?.method ?? 'GET' })
      return json(200, { ok: true, state: migrated })
    }) as typeof fetch,
    storage: storageWith({}),
    pollMs: 100000,
  })
  already.start()
  await wait()
  assert.equal(already.getSnapshot().state?.revision, 1)
  assert.equal(calls2.length, 1)
  already.dispose()
})

test('FetchHostStatePort mutates with revision fences, reports conflicts, and fails closed', async () => {
  let current: PluginStateDocument = {
    ...createInitialState(), revision: 3, meta: { legacyLocalStorageMigrated: true },
  }
  let nextStatus = 200
  const calls: Call[] = []
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    const body = init?.body === undefined ? undefined : JSON.parse(String(init.body)) as { baseRevision: number; mutation: { kind: string } }
    calls.push({ url: String(input), method, ...(body === undefined ? {} : { body }) })
    if (method === 'GET') return json(200, { ok: true, state: current })
    if (nextStatus === 409) return json(409, { ok: false, error: 'conflict', state: { ...current, revision: 9, pins: ['other'] } })
    if (nextStatus === 400) return json(400, { ok: false, error: 'invalid', issues: [{ path: 'patch.colorId', message: 'unknown colour' }] })
    if (nextStatus === 503) return json(503, { ok: false, error: 'unavailable', message: 'disk offline' })
    if (nextStatus === 500) return json(500, { ok: false, error: 'boom' })
    if (body !== undefined && body.baseRevision !== current.revision) {
      return json(409, { ok: false, error: 'conflict', state: current })
    }
    current = { ...current, revision: current.revision + 1, pins: ['ws-1'] }
    return json(200, { ok: true, changed: true, state: current })
  }) as typeof fetch
  const port = new FetchHostStatePort({ fetcher, storage: storageWith({}), pollMs: 100000 })
  const service = new WorkspaceStateService(port)
  port.start()
  await wait()
  const view = service.getSnapshot()
  assert.equal(view.status, 'ready')
  assert.equal(view.revision, 3)
  assert.equal(view.writable, true)
  assert.equal(view.settings.commentMaxChars, DEFAULT_SETTINGS.commentMaxChars)

  const ok = await port.mutate({ kind: 'pins.replace', pins: ['ws-1'] })
  assert.equal(ok.ok, true)
  assert.equal(port.getSnapshot().state?.revision, 4)

  nextStatus = 409
  const conflict = await port.mutate({ kind: 'pins.replace', pins: ['ws-2'] })
  assert.equal(conflict.ok, false)
  if (!conflict.ok && conflict.error === 'conflict') assert.equal(conflict.state.revision, 9)
  assert.equal(port.getSnapshot().state?.revision, 9)
  assert.deepEqual(port.getSnapshot().state?.pins, ['other'])

  nextStatus = 400
  const invalid = await port.mutate({ kind: 'workspace.patch', workspaceId: 'ws-1', patch: { colorId: 'ghost' } })
  assert.equal(invalid.ok, false)
  if (!invalid.ok && invalid.error === 'invalid') assert.equal(invalid.issues[0]?.path, 'patch.colorId')

  nextStatus = 503
  const unavailable = await port.mutate({ kind: 'pins.replace', pins: [] })
  assert.equal(unavailable.ok, false)
  if (!unavailable.ok && unavailable.error === 'unavailable') assert.match(unavailable.message, /disk offline/)
  assert.equal(port.getSnapshot().status, 'unavailable')
  assert.equal(service.getSnapshot().available, false)
  assert.equal(calls.length >= 5, true)
  service.dispose()
  port.dispose()
})

test('FetchHostStatePort reports network and invalid-state failures as unavailable', async () => {
  const network = new FetchHostStatePort({
    fetcher: (async () => { throw new Error('offline') }) as typeof fetch,
    storage: storageWith({}),
    pollMs: 100000,
  })
  network.start()
  await wait()
  assert.equal(network.getSnapshot().status, 'unavailable')
  assert.match(network.getSnapshot().message ?? '', /offline/)
  network.dispose()

  const invalid = new FetchHostStatePort({
    fetcher: (async () => json(200, { ok: true, state: { broken: true } })) as typeof fetch,
    storage: storageWith({}),
    pollMs: 100000,
  })
  invalid.start()
  await wait()
  assert.equal(invalid.getSnapshot().status, 'unavailable')
  invalid.dispose()
})

test('FetchHostStatePort forward-migrates a stale Host document before validating it', async () => {
  const stale = JSON.parse(JSON.stringify(createInitialState())) as Record<string, unknown>
  const settings = stale.settings as Record<string, unknown>
  delete settings.popoverMovement
  delete settings.previewMode
  delete settings.folderIconColor
  delete settings.commentRightClickEdit
  const port = new FetchHostStatePort({
    fetcher: (async () => json(200, { ok: true, state: stale })) as typeof fetch,
    storage: storageWith({}),
    pollMs: 100000,
  })
  port.start()
  await wait()
  assert.equal(port.getSnapshot().status, 'ready')
  assert.equal(port.getSnapshot().state?.settings.popoverMovement, 'free')
  assert.equal(port.getSnapshot().state?.settings.previewMode, 'hover')
  assert.equal(port.getSnapshot().state?.settings.folderIconColor, true)
  assert.equal(port.getSnapshot().state?.settings.commentRightClickEdit, true)
  port.dispose()
})
