/** Load both built halves the way DSH does, without a running Host. */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { JSDOM } from 'jsdom'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))

const host = await import(pathToFileURL(join(root, 'dist/index.js')).href)
assert.equal(typeof host.apply, 'function')
const schema = host.Config.toJSON()
assert.ok(JSON.stringify(schema).includes('featurePins'), 'Config carries the discovery sentinel')
assert.ok(JSON.stringify(schema).includes('tagPalette'))

const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/' })
const globals = globalThis
globals.window = dom.window
globals.document = dom.window.document
globals.HTMLElement = dom.window.HTMLElement
globals.Element = dom.window.Element
globals.Node = dom.window.Node
globals.MutationObserver = dom.window.MutationObserver
globals.localStorage = dom.window.localStorage
globals.requestAnimationFrame = callback => setTimeout(() => callback(Date.now()), 0)
globals.cancelAnimationFrame = id => clearTimeout(id)

const require = createRequire(import.meta.url)
let loaded
dom.window.__ModuleLoader__ = { load: ({ id, factory }) => { loaded = { id, exports: factory(require) } } }
const code = readFileSync(join(root, 'dist/client.js'), 'utf8')
new Function('window', code)(dom.window)
assert.equal(loaded.id, pkg.name)
assert.equal(typeof loaded.exports.apply, 'function')
assert.ok(Array.isArray(loaded.exports.inject))
assert.ok(loaded.exports.inject.includes('slots'))
assert.equal(loaded.exports.inject.includes('configForms'), false, 'state v2 no longer reads Host Config forms')
assert.ok(code.includes(pkg.name))
console.log('dist smoke ok:', pkg.name, loaded.exports.inject.join(','))
