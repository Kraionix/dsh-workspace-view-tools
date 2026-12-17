/** Load jsdom globals before React/React DOM modules are evaluated. */

import { JSDOM } from 'jsdom'

const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/' })
const globals = globalThis
globals.window = dom.window
globals.document = dom.window.document
globals.HTMLElement = dom.window.HTMLElement
globals.Element = dom.window.Element
globals.Node = dom.window.Node
globals.MutationObserver = dom.window.MutationObserver
globals.requestAnimationFrame = callback => setTimeout(() => callback(performance.now()), 0)
globals.cancelAnimationFrame = id => clearTimeout(id)
globals.localStorage = dom.window.localStorage
globals.performance ??= performance
