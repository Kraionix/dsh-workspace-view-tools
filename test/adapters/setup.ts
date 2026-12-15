/** jsdom globals installed before React DOM is imported. */

import { JSDOM } from 'jsdom'

export const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/' })
const globals = globalThis as Record<string, unknown>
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
