/** Pure anchored-overlay geometry shared by menus, pickers, and their tests. */

export interface Rect {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly width: number
  readonly height: number
}

export type OverlayPlacement = 'side' | 'below-start' | 'below-end' | 'center'

export interface OverlaySize {
  readonly width: number
  readonly height: number
}

export interface OverlayViewport {
  readonly width: number
  readonly height: number
}

export interface OverlayPosition {
  readonly left: number
  readonly top: number
}

export const OVERLAY_MARGIN = 8

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

/** A selected or fallback viewport point, expressed as a zero-size rect. */
export function pointRect(x: number, y: number): Rect {
  return { left: x, top: y, right: x, bottom: y, width: 0, height: 0 }
}

/** A deterministic point inside the viewport when no usable anchor exists. */
export function fallbackAnchorRect(viewport: OverlayViewport): Rect {
  const x = Math.max(OVERLAY_MARGIN, viewport.width / 2)
  const y = clamp(96, OVERLAY_MARGIN, Math.max(OVERLAY_MARGIN, viewport.height - OVERLAY_MARGIN))
  return pointRect(x, y)
}

/** Whether a DOM rect is usable as an anchor (non-zero and finite). */
export function isUsableAnchorRect(rect: Rect): boolean {
  return Number.isFinite(rect.left) && Number.isFinite(rect.top)
    && Number.isFinite(rect.width) && Number.isFinite(rect.height)
    && (rect.width > 0 || rect.height > 0)
}

/**
 * Clamp a dragged fixed-position card inside the viewport.
 */
export function clampOverlayPosition(
  left: number,
  top: number,
  size: OverlaySize,
  viewport: OverlayViewport,
  margin = OVERLAY_MARGIN,
): OverlayPosition {
  const width = Math.max(0, size.width)
  const height = Math.max(0, size.height)
  return {
    left: clamp(left, margin, Math.max(margin, viewport.width - width - margin)),
    top: clamp(top, margin, Math.max(margin, viewport.height - height - margin)),
  }
}

/**
 * Compute a fixed-position card location from a captured anchor rect.
 * The card is always clamped inside the viewport; placement flips when the
 * preferred side would overflow.
 */
export function computeOverlayPosition(
  anchor: Rect,
  size: OverlaySize,
  placement: OverlayPlacement,
  gap: number,
  viewport: OverlayViewport,
  margin = OVERLAY_MARGIN,
): OverlayPosition {
  const width = Math.max(0, size.width)
  const height = Math.max(0, size.height)
  const maxLeft = Math.max(margin, viewport.width - width - margin)
  const maxTop = Math.max(margin, viewport.height - height - margin)
  let left: number
  let top: number
  if (placement === 'center') {
    left = (viewport.width - width) / 2
    top = Math.min(96, (viewport.height - height) / 2)
  } else if (placement === 'side') {
    left = anchor.right + gap
    if (left + width > viewport.width - margin) left = anchor.left - width - gap
    top = anchor.top
    if (top + height > viewport.height - margin) top = viewport.height - height - margin
  } else {
    left = placement === 'below-end' ? anchor.right - width : anchor.left
    top = anchor.bottom + gap
    if (top + height > viewport.height - margin) {
      const above = anchor.top - height - gap
      top = above >= margin ? above : viewport.height - height - margin
    }
  }
  return { left: clamp(left, margin, maxLeft), top: clamp(top, margin, maxTop) }
}
