import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_SETTINGS } from '../../src/shared/defaults.ts'
import { FeatureHost } from '../../src/client/application/feature-host.ts'
import type { FeatureModule } from '../../src/client/application/feature-types.ts'

function contextFor(settings = DEFAULT_SETTINGS) {
  return {
    settings,
    preferences: { read: () => ({ pins: [], colors: {}, tags: {}, notes: {} }), update: () => {}, subscribe: () => () => {} },
    t: (key: string) => key,
    slots: { register: () => () => {} },
    menus: { add: () => () => {}, addIcon: () => () => {} },
    actions: { togglePin: () => {}, setColor: () => {}, setTag: () => {}, openTag: () => {}, openStatus: () => {}, openNote: () => {}, focusWorkspace: () => {}, openSession: () => {} },
    getRow: () => undefined,
  }
}

function modules(log: string[]): FeatureModule[] {
  return [
    { id: 'pins', apply: () => { log.push('start:pins'); return () => log.push('stop:pins') } },
    { id: 'indicators', apply: () => { log.push('start:indicators'); return () => log.push('stop:indicators') } },
    { id: 'comments', apply: () => { log.push('start:comments'); return () => log.push('stop:comments') } },
  ]
}

test('starts enabled modules in registry order and stops disabled ones', () => {
  const log: string[] = []
  const host = new FeatureHost({ modules: modules(log), createContext: contextFor, onError: () => assert.fail('unexpected') })
  host.sync(true, DEFAULT_SETTINGS)
  assert.deepEqual(log, ['start:pins', 'start:indicators', 'start:comments'])
  host.sync(true, { ...DEFAULT_SETTINGS, featureIndicators: false })
  assert.equal(log.includes('stop:comments'), true)
  assert.equal(log.includes('stop:indicators'), true)
  assert.equal(log.includes('stop:pins'), true)
  host.dispose()
})

test('inactive gate stops everything', () => {
  const log: string[] = []
  const host = new FeatureHost({ modules: modules(log), createContext: contextFor, onError: () => assert.fail('unexpected') })
  host.sync(true, DEFAULT_SETTINGS)
  host.sync(false, DEFAULT_SETTINGS)
  assert.deepEqual(log.slice(-3), ['stop:pins', 'stop:indicators', 'stop:comments'])
})

test('a failing module stops all features and reports once', () => {
  const log: string[] = []
  const errors: string[] = []
  const failing: FeatureModule[] = [
    ...modules(log),
    { id: 'tags', apply: () => { throw new Error('boom') } },
  ]
  const host = new FeatureHost({ modules: failing, createContext: contextFor, onError: id => errors.push(id) })
  host.sync(true, { ...DEFAULT_SETTINGS, featureTags: true })
  assert.deepEqual(errors, ['tags'])
  assert.equal(host.runningIds.length, 0)
})
