import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ConfigFormSettingsPort } from '../../src/client/adapters/config-forms.ts'
import { STORAGE_KEYS } from '../../src/shared/defaults.ts'

type Op = { op: 'set'; path: (string | number)[]; value: unknown }

function fakeContext(schema: unknown, value: Record<string, unknown>): {
  ctx: any
  calls: { ops: Op[]; revision?: number }[]
} {
  const calls: { ops: Op[]; revision?: number }[] = []
  const form = {
    getSnapshot: () => ({ status: 'ready', value, revision: 4, writable: true }),
    subscribe: () => () => {},
    mutate: async (ops: Op[], revision?: number) => { calls.push({ ops, revision }); return true },
  }
  const describe = {
    getSnapshot: () => ({ view: { namespaces: [{ ns: 'workspace-view-tools', schema }] } }),
    subscribe: () => () => {},
    ensure: async () => undefined,
  }
  const ctx = {
    configForms: { get: () => form, describe: () => describe },
  }
  return { ctx, calls }
}

test('keeps commentDisplay in a local cache while the Host schema lacks it', async () => {
  localStorage.clear()
  const { ctx, calls } = fakeContext(
    { uid: 1, refs: { 1: { type: 'object', dict: { featurePins: 2 } } } },
    { featurePins: true },
  )
  const port = new ConfigFormSettingsPort(ctx)
  assert.equal((port.getSnapshot().value as Record<string, unknown>).featurePins, true)
  const accepted = await port.write([
    { op: 'set', path: ['featurePins'], value: false },
    { op: 'set', path: ['commentDisplay'], value: 'popover' },
  ], 4)
  assert.equal(accepted, true)
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0]?.ops.map(op => op.path), [['featurePins']])
  assert.equal(calls[0]?.revision, 4)
  assert.equal(localStorage.getItem(STORAGE_KEYS.commentDisplay), JSON.stringify({ version: 1, value: 'popover' }))
  assert.equal((port.getSnapshot().value as Record<string, unknown>).commentDisplay, 'popover')
  assert.equal((port.getSnapshot().value as Record<string, unknown>).featurePins, true)
  port.dispose()
})

test('writes commentDisplay through the Host once the schema exposes it', async () => {
  localStorage.clear()
  const { ctx, calls } = fakeContext(
    { uid: 1, refs: { 1: { type: 'object', dict: { featurePins: 2, commentDisplay: 3 } } } },
    { featurePins: true, commentDisplay: 'dialog' },
  )
  const port = new ConfigFormSettingsPort(ctx)
  assert.equal((port.getSnapshot().value as Record<string, unknown>).commentDisplay, 'dialog')
  const accepted = await port.write([{ op: 'set', path: ['commentDisplay'], value: 'popover' }], 4)
  assert.equal(accepted, true)
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0]?.ops.map(op => op.path), [['commentDisplay']])
  assert.equal(localStorage.getItem(STORAGE_KEYS.commentDisplay), null)
  port.dispose()
})

test('keeps new status and comment-limit settings locally until the Host schema exposes them', async () => {
  localStorage.clear()
  const { ctx, calls } = fakeContext(
    { uid: 1, refs: { 1: { type: 'object', dict: { featurePins: 2 } } } },
    { featurePins: true },
  )
  const port = new ConfigFormSettingsPort(ctx)
  const accepted = await port.write([
    { op: 'set', path: ['statusDisplay'], value: 'dialog' },
    { op: 'set', path: ['statusCollapse'], value: 'all' },
    { op: 'set', path: ['commentMaxChars'], value: 4096 },
    { op: 'set', path: ['commentMaxChars'], value: 12 },
  ], 4)
  assert.equal(accepted, true)
  assert.equal(calls.length, 0)
  const value = port.getSnapshot().value as Record<string, unknown>
  assert.equal(value.statusDisplay, 'dialog')
  assert.equal(value.statusCollapse, 'all')
  assert.equal(value.commentMaxChars, 4096)
  assert.equal(localStorage.getItem(STORAGE_KEYS.settingsCompat), JSON.stringify({ version: 1, values: { statusDisplay: 'dialog', statusCollapse: 'all', commentMaxChars: 4096 } }))
  port.dispose()
})
