import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LocalLayoutPort } from '../../src/client/adapters/local-layout.ts'

function memoryStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const values = new Map<string, string>()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }
}

test('local layout persists and keeps every surface size including the settings JSON editor', () => {
  const storage = memoryStorage()
  const layout = new LocalLayoutPort(storage)
  layout.write('comment-dialog', { width: 500, height: 400 })
  layout.write('settings-json', { width: 800, height: 600 })
  assert.deepEqual(layout.read('settings-json'), { width: 800, height: 600 })
  layout.write('status-popover', { width: 320, height: 240 })
  assert.deepEqual(layout.read('settings-json'), { width: 800, height: 600 })
  assert.deepEqual(layout.read('comment-dialog'), { width: 500, height: 400 })
})
