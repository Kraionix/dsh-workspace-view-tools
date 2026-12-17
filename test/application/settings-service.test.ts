import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SettingsService } from '../../src/client/application/settings-service.ts'
import type { SettingsPort, SettingsSnapshot } from '../../src/client/ports/settings-port.ts'

class FakePort implements SettingsPort {
  snapshot: SettingsSnapshot = { status: 'ready', value: {}, revision: 3, writable: true }
  ops: unknown[] = []
  private readonly listeners = new Set<() => void>()
  getSnapshot(): SettingsSnapshot { return this.snapshot }
  subscribe(listener: () => void): () => void { this.listeners.add(listener); return () => { this.listeners.delete(listener) } }
  async write(ops: readonly { op: 'set'; path: (string | number)[]; value: unknown }[], revision?: number): Promise<boolean> {
    this.ops.push({ ops, revision })
    return true
  }
  emit(): void { for (const listener of this.listeners) listener() }
}

test('normalizes the section and reports availability', () => {
  const port = new FakePort()
  const service = new SettingsService(port)
  assert.equal(service.getSnapshot().available, true)
  assert.equal(service.getSnapshot().settings.featurePins, true)
  port.snapshot = { status: 'unavailable', writable: false }
  port.emit()
  assert.equal(service.getSnapshot().available, false)
})

test('writes every field with one revision fence', async () => {
  const port = new FakePort()
  const service = new SettingsService(port)
  await service.write(service.getSnapshot().settings, 7)
  const call = port.ops[0] as { ops: { path: string[] }[]; revision: number }
  assert.equal(call.revision, 7)
  assert.equal(call.ops.length, 17)
  assert.deepEqual(call.ops[0]?.path, ['featurePins'])
  assert.ok(call.ops.some(op => op.path[0] === 'featureArchiveHiding'))
  assert.ok(call.ops.some(op => op.path[0] === 'featureSubagentActivity'))
  assert.ok(call.ops.some(op => op.path[0] === 'folderColorGlyph'))
  assert.ok(call.ops.some(op => op.path[0] === 'folderColorTitle'))
  assert.ok(call.ops.some(op => op.path[0] === 'commentDisplay'))
  assert.ok(call.ops.some(op => op.path[0] === 'commentMaxChars'))
  assert.ok(call.ops.some(op => op.path[0] === 'statusDisplay'))
  assert.ok(call.ops.some(op => op.path[0] === 'statusCollapse'))
})
