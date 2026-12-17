/** jsdom globals fallback for direct test-file execution; the adapter runner preloads them first. */

import { JSDOM } from 'jsdom'

const globals = globalThis as Record<string, unknown>
if (typeof globals.window === 'undefined') {
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/' })
  globals.window = dom.window
  globals.document = dom.window.document
  globals.HTMLElement = dom.window.HTMLElement
  globals.Element = dom.window.Element
  globals.Node = dom.window.Node
  globals.MutationObserver = dom.window.MutationObserver
  globals.requestAnimationFrame = (callback: FrameRequestCallback): number => setTimeout(() => callback(performance.now()), 0) as unknown as number
  globals.cancelAnimationFrame = (id: number): void => { clearTimeout(id as unknown as NodeJS.Timeout) }
  globals.localStorage = dom.window.localStorage
  globals.performance ??= performance
}
