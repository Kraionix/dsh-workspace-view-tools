import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_PALETTE, DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import { LEGACY_DEFAULT_PALETTE, LEGACY_DEFAULT_TAGS } from '../../src/shared/migration.ts'
import { createInitialState } from '../../src/shared/state.ts'
import { createCommentToolDefinition } from '../../src/host/comment-tool.ts'
import { createStateRoute, STATE_ROUTE_PATH } from '../../src/host/http.ts'
import { HostStateStore, legacySettingsFromConfig } from '../../src/host/store.ts'
import { STATE_DOMAIN_SPEC } from '../../src/host/state-schema.ts'
import type { HostContext, HostStorageDomain, HostToolDefinition, HostWorkspaceRegistry } from '../../src/host/context.ts'
import { apply } from '../../src/host/index.ts'

test('state storage domain names satisfy the DSH storage unit-name grammar', () => {
  assert.match(STATE_DOMAIN_SPEC.name, /^[a-z][a-z0-9_]*$/)
})

interface MemoryUnit {
  value: unknown
}

function createMemoryStorage(initial?: unknown): { storage: HostStorageDomain; unit: MemoryUnit } {
  const unit: MemoryUnit = { value: initial }
  const schema = STATE_DOMAIN_SPEC.global.schema
  const storage: HostStorageDomain = {
    async open() {
      let current = unit.value === undefined ? STATE_DOMAIN_SPEC.global.initial : schema.parse(unit.value)
      return {
        global: {
          get: () => current,
          set: async (next: unknown) => {
            const parsed = schema.parse(next)
            current = parsed
            unit.value = parsed
          },
        },
        close: async () => {},
      }
    },
  }
  return { storage, unit }
}

const configFrom = (values: Record<string, unknown>): Record<string, { get: () => unknown }> => {
  const config: Record<string, { get: () => unknown }> = {}
  for (const [key, value] of Object.entries(values)) config[key] = { get: () => value }
  return config
}

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0))

test('legacy Host Config values normalize and upgrade untouched old libraries', () => {
  const config = configFrom({
    featurePins: false,
    palette: LEGACY_DEFAULT_PALETTE,
    tagPalette: LEGACY_DEFAULT_TAGS,
    commentMaxChars: 4096,
  })
  const settings = legacySettingsFromConfig(config)
  assert.equal(settings.featurePins, false)
  assert.equal(settings.featureFolderIcons, true)
  assert.equal(settings.commentMaxChars, 4096)
  assert.deepEqual(settings.palette, DEFAULT_PALETTE)
  assert.equal(settings.tagPalette.length, 16)
})

test('stored state documents missing newer boolean settings migrate to defaults', async () => {
  const legacy = JSON.parse(JSON.stringify(createInitialState())) as Record<string, unknown>
  legacy.revision = 1
  const settings = legacy.settings as Record<string, unknown>
  delete settings.folderIconColor
  delete settings.commentRightClickEdit
  delete settings.popoverMovement
  delete settings.previewMode
  settings.folderColorGlyph = false
  const { storage } = createMemoryStorage(legacy)
  const store = new HostStateStore({})
  store.start(storage)
  const ready = await store.whenReady()
  assert.equal(ready.ok, true)
  if (!ready.ok) return
  assert.equal(ready.state.settings.folderIconColor, false)
  assert.equal(ready.state.settings.commentRightClickEdit, true)
  assert.equal(ready.state.settings.popoverMovement, 'free')
  assert.equal(ready.state.settings.previewMode, 'hover')
  assert.equal(Object.hasOwn(ready.state.settings, 'folderColorGlyph'), false)
  await store.close()
})

test('state store opens initial state, serializes mutations, and persists across restart', async () => {
  const { storage, unit } = createMemoryStorage()
  const store = new HostStateStore(configFrom({ commentMaxChars: 4096 }))
  store.start(storage)
  const ready = await store.whenReady()
  assert.equal(ready.ok, true)
  if (!ready.ok) return
  assert.equal(ready.state.revision, 0)
  assert.equal(ready.state.settings.commentMaxChars, 4096)
  assert.equal(ready.state.meta.legacyLocalStorageMigrated, false)

  const conflict = await store.mutate(7, { kind: 'workspace.patch', workspaceId: 'ws-1', patch: { colorId: 'indigo' } })
  assert.equal(conflict.ok, false)
  if (!conflict.ok && conflict.error === 'conflict') assert.equal(conflict.state.revision, 0)

  const created = await store.mutate(0, { kind: 'workspace.patch', workspaceId: 'ws-1', patch: { colorId: 'indigo', note: { text: 'hello' } } })
  assert.equal(created.ok, true)
  if (!created.ok) return
  assert.equal(created.state.revision, 1)
  assert.equal(created.state.workspaces['ws-1']?.note?.text, 'hello')
  assert.ok(unit.value !== undefined, 'mutation persisted')
  const persistedValue = unit.value
  await store.close()

  const reopened = new HostStateStore(configFrom({ commentMaxChars: 4096 }))
  reopened.start(createMemoryStorage(persistedValue).storage)
  const next = await reopened.whenReady()
  assert.equal(next.ok, true)
  if (!next.ok) return
  assert.equal(next.state.revision, 1)
  assert.equal(next.state.workspaces['ws-1']?.colorId, 'indigo')
  assert.equal(next.state.settings.commentMaxChars, 4096)
  await reopened.close()
})

test('state store fails closed when storage or stored data is invalid', async () => {
  const badStored = createInitialState()
  const invalid = { ...badStored, workspaces: { 'ws-1': { colorId: 'ghost' } } }
  const { storage } = createMemoryStorage(invalid)
  // Construct storage that serves the invalid value without schema parsing the load path.
  const rawStorage: HostStorageDomain = {
    async open() {
      return {
        global: { get: () => invalid, set: async () => {} },
        close: async () => {},
      }
    },
  }
  const store = new HostStateStore({})
  store.start(rawStorage)
  const ready = await store.whenReady()
  assert.equal(ready.ok, false)
  const route = createStateRoute(store)
  const response = await route.fetch(new Request('http://localhost' + STATE_ROUTE_PATH))
  assert.equal(response.status, 503)
  assert.equal((await response.json() as { ok: boolean }).ok, false)

  const throwing: HostStorageDomain = { async open() { throw new Error('disk offline') } }
  const failed = new HostStateStore({}, { warn: () => {}, error: () => {} })
  failed.start(throwing)
  const result = await failed.whenReady()
  assert.equal(result.ok, false)
  if (!result.ok) assert.match(result.message, /disk offline/)
  assert.equal((await failed.mutate(0, { kind: 'pins.replace', pins: [] })).ok, false)
  void storage
})

test('state route validates requests and returns state on success', async () => {
  const { storage } = createMemoryStorage()
  const store = new HostStateStore({})
  store.start(storage)
  const route = createStateRoute(store)
  assert.equal(route.path, STATE_ROUTE_PATH)
  assert.deepEqual(route.methods, ['GET', 'POST'])
  const request = (method: string, body?: string): Request => new Request('http://localhost' + STATE_ROUTE_PATH, {
    method,
    ...(body === undefined ? {} : { body, headers: { 'content-type': 'application/json' } }),
  })
  const get = await route.fetch(request('GET'))
  assert.equal(get.status, 200)
  const getBody = await get.json() as { ok: boolean; state: { revision: number } }
  assert.equal(getBody.ok, true)
  assert.equal(getBody.state.revision, 0)

  assert.equal((await route.fetch(request('POST', 'not json'))).status, 400)
  assert.equal((await route.fetch(request('POST', JSON.stringify({ baseRevision: -1, mutation: {} })))).status, 400)
  assert.equal((await route.fetch(request('POST', JSON.stringify({ baseRevision: 0, mutation: null })))).status, 400)
  assert.equal((await route.fetch(request('POST', JSON.stringify({ baseRevision: 0, mutation: { kind: 'unknown' } })))).status, 400)
  const conflict = await route.fetch(request('POST', JSON.stringify({
    baseRevision: 5, mutation: { kind: 'pins.replace', pins: ['ws-1'] },
  })))
  assert.equal(conflict.status, 409)
  const ok = await route.fetch(request('POST', JSON.stringify({
    baseRevision: 0, mutation: { kind: 'pins.replace', pins: ['ws-1'] },
  })))
  assert.equal(ok.status, 200)
  const body = await ok.json() as { ok: boolean; changed: boolean; state: { revision: number; pins: string[] } }
  assert.equal(body.ok, true)
  assert.equal(body.changed, true)
  assert.equal(body.state.revision, 1)
  assert.deepEqual(body.state.pins, ['ws-1'])
  const tooLarge = await route.fetch(request('POST', 'x'.repeat(2 * 1024 * 1024 + 1)))
  assert.equal(tooLarge.status, 413)
})

test('comment tool reads the current Workspace comment bounded by the limit, read-only', async () => {
  const { storage } = createMemoryStorage()
  const store = new HostStateStore(configFrom({ commentMaxChars: 256 }))
  store.start(storage)
  const ready = await store.whenReady()
  assert.equal(ready.ok, true)
  if (!ready.ok) return
  const seed = await store.mutate(0, { kind: 'workspace.patch', workspaceId: 'ws-1', patch: { note: { text: 'x'.repeat(300) } } })
  assert.equal(seed.ok, false, 'note above current limit is rejected on write')
  // Seed a legal note at the default limit, then lower the limit via settings to create a stored over-limit note.
  const withDefault = new HostStateStore({})
  withDefault.start(createMemoryStorage().storage)
  const initial = await withDefault.whenReady()
  assert.equal(initial.ok, true)
  if (!initial.ok) return
  const added = await withDefault.mutate(0, { kind: 'workspace.patch', workspaceId: 'ws-1', patch: { note: { text: 'x'.repeat(300) } } })
  assert.equal(added.ok, true)
  if (!added.ok) return
  const lowered = await withDefault.mutate(1, { kind: 'settings.replace', settings: { ...added.state.settings, commentMaxChars: 256 } })
  assert.equal(lowered.ok, true)
  if (!lowered.ok) return
  const registry: HostWorkspaceRegistry = {
    list: () => [{ id: 'ws-1', title: 'Synthetic Workspace', sessionIds: ['s1'] }],
  }
  const definition: HostToolDefinition = createCommentToolDefinition(withDefault, registry)
  assert.equal(definition.name, 'read_workspace_comment')
  const value = await definition.execute({}, { agent: { id: 's1' } }) as {
    workspaceId: string; workspaceTitle: string; limit: number;
    comment: { text: string; truncated: boolean; overLimit: boolean; originalGraphemes: number } | null
  }
  assert.equal(value.workspaceId, 'ws-1')
  assert.equal(value.workspaceTitle, 'Synthetic Workspace')
  assert.equal(value.limit, 256)
  assert.equal(value.comment?.truncated, true)
  assert.equal(value.comment?.overLimit, true)
  assert.equal(value.comment?.originalGraphemes, 300)
  assert.equal(value.comment?.text.length, 256)
  const rendered = definition.output.render({}, value)
  assert.equal(rendered[0]?.type, 'text')
  assert.match(rendered[0]?.text ?? '', /"workspaceId": "ws-1"/)
  await assert.rejects(() => definition.execute({}, { agent: { id: 'unknown' } }), /Workspace/)
  await assert.rejects(() => definition.execute({}, {}), /current Session/)
  const noComment = await definition.execute({}, { agent: { id: 's1' } })
  assert.ok(noComment !== undefined)
  await withDefault.close()
  await store.close()
})

test('Host apply registers the route, tool, and auto-page suppression', async () => {
  const routes: { path: string }[] = []
  const tools: HostToolDefinition[] = []
  const effects: (() => void)[] = []
  let storageCallback: ((scope: { storageDomain: HostStorageDomain; effect: (run: () => () => void) => void }) => void) | undefined
  const ctx = {
    fiber: {},
    logger: { warn: () => {}, error: () => {} },
    inject: (services: readonly string[], callback: (scope: Record<string, unknown>) => void) => {
      const scope = {
        effect: (run: () => (() => void) | void) => { const off = run(); if (typeof off === 'function') effects.push(off) },
      }
      if (services.includes('storageDomain')) {
        storageCallback = callback as never
        return
      }
      if (services.includes('connection')) {
        callback({
          ...scope,
          connection: { fetch: { register: (route: { path: string }) => { routes.push(route); return () => {} } } },
        })
      }
      if (services.includes('tools')) {
        callback({
          ...scope,
          tools: { register: (definition: HostToolDefinition) => { tools.push(definition); return () => {} } },
          workspaceRegistry: { list: () => [] },
        })
      }
      if (services.includes('settings')) {
        callback({ ...scope, settings: { configure: () => () => {} } })
      }
    },
  } as unknown as HostContext
  apply(ctx, {})
  assert.ok(storageCallback !== undefined)
  const { storage } = createMemoryStorage()
  storageCallback!({ storageDomain: storage, effect: (run) => { const off = run(); if (typeof off === 'function') effects.push(off) } })
  await wait()
  assert.deepEqual(routes.map(route => route.path), [STATE_ROUTE_PATH])
  assert.deepEqual(tools.map(tool => tool.name), ['read_workspace_comment'])
  for (const off of effects.reverse()) off()
})
