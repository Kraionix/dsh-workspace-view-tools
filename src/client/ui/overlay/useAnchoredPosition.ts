/** Shared fixed-position placement for anchored cards and pickers. */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import {
  clampOverlayPosition, computeOverlayPosition, OVERLAY_MARGIN, type OverlayPlacement, type OverlayPosition,
  type OverlayViewport,
} from '../../domain/overlay-position.ts'
import { captureAnchor, isAnchorSnapshot, type AnchorInput, type OverlayAnchor } from './anchor.ts'

export interface UseAnchoredPositionOptions {
  readonly anchor?: AnchorInput
  readonly placement?: OverlayPlacement
  readonly gap?: number
  readonly width?: number
  readonly margin?: number
  /** When false the surface stays anchored even if a drag handler is invoked. */
  readonly draggable?: boolean
}

/** Minimal pointer-down shape accepted from React or native PointerEvents. */
export interface OverlayDragStart {
  readonly button?: number
  readonly pointerId?: number
  readonly clientX: number
  readonly clientY: number
  readonly pointerType?: string
  preventDefault(): void
}

export interface AnchoredPositionResult {
  readonly ref: RefObject<HTMLDivElement | null>
  readonly snapshot: OverlayAnchor | undefined
  readonly style: CSSProperties
  readonly dragging: boolean
  /** Start moving the surface from its current on-screen position; clamped to the viewport. */
  startDrag(event: OverlayDragStart): void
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
  const draggableRef = useRef(options.draggable !== false)
  draggableRef.current = options.draggable !== false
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
  const [anchored, setAnchored] = useState(initial)
  const [manual, setManual] = useState<OverlayPosition | undefined>()
  const [dragging, setDragging] = useState(false)
  const anchoredRef = useRef(anchored)
  anchoredRef.current = anchored
  const manualRef = useRef(manual)
  manualRef.current = manual
  const cleanupDragRef = useRef<(() => void) | undefined>(undefined)
  useEffect(() => () => {
    cleanupDragRef.current?.()
    cleanupDragRef.current = undefined
  }, [])

  const signature = useMemo(() => [
    snapshot?.rect.left, snapshot?.rect.top, snapshot?.rect.right, snapshot?.rect.bottom,
    placement, gap, width, margin,
  ].join(':'), [snapshot, placement, gap, width, margin])

  useLayoutEffect(() => {
    const element = ref.current
    const place = (): void => {
      const size = measurement(element, width)
      if (manualRef.current !== undefined) {
        const clamped = clampOverlayPosition(manualRef.current.left, manualRef.current.top, size, currentViewport(), margin)
        setManual(previous => previous !== undefined && previous.left === clamped.left && previous.top === clamped.top
          ? previous
          : clamped)
        return
      }
      const next = computeOverlayPosition(
        snapshot?.rect ?? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 },
        size,
        snapshot === undefined ? 'center' : placement,
        gap,
        currentViewport(),
        margin,
      )
      setAnchored(previous => previous.left === next.left && previous.top === next.top ? previous : next)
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

  const startDrag = (event: OverlayDragStart): void => {
    if (!draggableRef.current) return
    if (event.button !== undefined && event.button !== 0) return
    const element = ref.current
    if (element === null || typeof window === 'undefined') return
    cleanupDragRef.current?.()
    const rect = typeof element.getBoundingClientRect === 'function' ? element.getBoundingClientRect() : undefined
    const measured = measurement(element, width)
    const boxWidth = rect !== undefined && rect.width > 0 ? rect.width : measured.width
    const boxHeight = rect !== undefined && rect.height > 0 ? rect.height : measured.height
    const current = manualRef.current ?? anchoredRef.current
    const startLeft = rect !== undefined && rect.width > 0 ? rect.left : current.left
    const startTop = rect !== undefined && rect.height > 0 ? rect.top : current.top
    const startX = event.clientX
    const startY = event.clientY
    const pointerId = event.pointerId
    event.preventDefault()
    const onMove = (nativeEvent: Event): void => {
      const move = nativeEvent as PointerEvent
      if (pointerId !== undefined && move.pointerId !== undefined && move.pointerId !== pointerId) return
      move.preventDefault?.()
      const next = clampOverlayPosition(
        startLeft + (move.clientX - startX),
        startTop + (move.clientY - startY),
        { width: boxWidth, height: boxHeight },
        currentViewport(),
        margin,
      )
      setManual(next)
    }
    const onEnd = (nativeEvent: Event): void => {
      const end = nativeEvent as PointerEvent
      if (pointerId !== undefined && end.pointerId !== undefined && end.pointerId !== pointerId) return
      cleanup()
    }
    const cleanup = (): void => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
      document.body.classList.remove('wvt-overlay-dragging')
      cleanupDragRef.current = undefined
      setDragging(false)
    }
    cleanupDragRef.current = cleanup
    document.body.classList.add('wvt-overlay-dragging')
    setDragging(true)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
  }

  const effective = manual ?? anchored
  return {
    ref,
    snapshot,
    style: { left: effective.left, top: effective.top },
    dragging,
    startDrag,
  }
}
