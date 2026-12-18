/** Shared fixed-position placement for anchored cards and pickers. */

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { computeOverlayPosition, OVERLAY_MARGIN, type OverlayPlacement, type OverlayViewport } from '../../domain/overlay-position.ts'
import { captureAnchor, isAnchorSnapshot, type AnchorInput, type OverlayAnchor } from './anchor.ts'

export interface UseAnchoredPositionOptions {
  readonly anchor?: AnchorInput
  readonly placement?: OverlayPlacement
  readonly gap?: number
  readonly width?: number
  readonly margin?: number
}

export interface AnchoredPositionResult {
  readonly ref: RefObject<HTMLDivElement | null>
  readonly snapshot: OverlayAnchor | undefined
  readonly style: CSSProperties
}

function currentViewport(): OverlayViewport {
  if (typeof window === 'undefined') return { width: 1024, height: 768 }
  return { width: window.innerWidth, height: window.innerHeight }
}

function measurement(element: HTMLDivElement | null, width: number | undefined): { width: number; height: number } {
  const measuredWidth = element?.offsetWidth || width || 200
  const measuredHeight = element?.offsetHeight || 120
  return { width: measuredWidth, height: measuredHeight }
}

export function useAnchoredPosition(options: UseAnchoredPositionOptions): AnchoredPositionResult {
  const { placement = 'side', gap = 6, width, margin = OVERLAY_MARGIN } = options
  const ref = useRef<HTMLDivElement | null>(null)
  const sourceRef = useRef<AnchorInput | undefined>(options.anchor)
  const snapshotRef = useRef<OverlayAnchor | undefined>(captureAnchor(options.anchor))
  if (options.anchor !== sourceRef.current || (isAnchorSnapshot(options.anchor) && snapshotRef.current !== options.anchor)) {
    sourceRef.current = options.anchor
    snapshotRef.current = captureAnchor(options.anchor)
  }
  const snapshot = snapshotRef.current
  const initial = computeOverlayPosition(
    snapshot?.rect ?? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 },
    { width: width ?? 200, height: 120 },
    snapshot === undefined ? 'center' : placement,
    gap,
    currentViewport(),
    margin,
  )
  const [position, setPosition] = useState(initial)

  const signature = useMemo(() => [
    snapshot?.rect.left, snapshot?.rect.top, snapshot?.rect.right, snapshot?.rect.bottom,
    placement, gap, width, margin,
  ].join(':'), [snapshot, placement, gap, width, margin])

  useLayoutEffect(() => {
    const element = ref.current
    const place = (): void => {
      const size = measurement(element, width)
      const next = computeOverlayPosition(
        snapshot?.rect ?? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 },
        size,
        snapshot === undefined ? 'center' : placement,
        gap,
        currentViewport(),
        margin,
      )
      setPosition(previous => previous.left === next.left && previous.top === next.top ? previous : next)
    }
    place()
    if (typeof window === 'undefined') return
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place)
    if (element !== null) observer?.observe(element)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [signature, snapshot, placement, gap, width, margin])

  return { ref, snapshot, style: { left: position.left, top: position.top } }
}
