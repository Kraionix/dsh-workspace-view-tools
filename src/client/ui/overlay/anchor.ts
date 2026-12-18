/** Capture an immutable anchor snapshot at overlay-open time. */

import { fallbackAnchorRect, isUsableAnchorRect, pointRect, type Rect } from '../../domain/overlay-position.ts'

export interface OverlayAnchor {
  readonly rect: Rect
  /** Live trigger element, when it was connected and measurable at capture time. */
  readonly element?: HTMLElement
  /** True when no usable anchor rect existed and a deterministic fallback was used. */
  readonly fallback: boolean
}

export type AnchorInput = HTMLElement | OverlayAnchor | { readonly x: number; readonly y: number }

function rectOfElement(element: HTMLElement): Rect | undefined {
  if (typeof element.getBoundingClientRect !== 'function') return undefined
  const dom = element.getBoundingClientRect()
  const rect: Rect = {
    left: dom.left,
    top: dom.top,
    right: dom.right,
    bottom: dom.bottom,
    width: dom.width,
    height: dom.height,
  }
  return isUsableAnchorRect(rect) ? rect : undefined
}

function viewportRect(): { width: number; height: number } {
  if (typeof window === 'undefined') return { width: 1024, height: 768 }
  return { width: window.innerWidth, height: window.innerHeight }
}

export function isAnchorSnapshot(value: AnchorInput | undefined): value is OverlayAnchor {
  return value !== undefined && typeof value === 'object' && 'rect' in value && 'fallback' in value
}

/**
 * Snapshot the trigger before the DSH tree can re-render or detach it.
 * Order: the trigger rect, the owning row rect, the click point, or a
 * deterministic viewport point. A zero-size or detached trigger never places
 * the card at the document origin.
 */
export function captureAnchor(input: AnchorInput | undefined): OverlayAnchor | undefined {
  if (input === undefined) return undefined
  if (isAnchorSnapshot(input)) return input
  if (!(input instanceof HTMLElement)) {
    if (!Number.isFinite(input.x) || !Number.isFinite(input.y) || (input.x === 0 && input.y === 0)) {
      return { rect: fallbackAnchorRect(viewportRect()), fallback: true }
    }
    return { rect: pointRect(input.x, input.y), fallback: false }
  }
  const element = input.isConnected ? input : undefined
  const own = element === undefined ? undefined : rectOfElement(element)
  if (own !== undefined) return { rect: own, element, fallback: false }
  const row = element?.closest<HTMLElement>('[data-row-key]') ?? null
  const rowRect = row === null ? undefined : rectOfElement(row)
  if (rowRect !== undefined) return { rect: rowRect, element, fallback: true }
  return { rect: fallbackAnchorRect(viewportRect()), element, fallback: true }
}
