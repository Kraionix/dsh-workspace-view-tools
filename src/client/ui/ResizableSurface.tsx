/** Shared pointer/keyboard resize grip for popovers and dialogs. */

import React, { useCallback, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { SurfaceSize } from '../ports/layout-port.ts'

export interface ResizableOptions {
  readonly defaultSize: SurfaceSize
  readonly minWidth: number
  readonly minHeight: number
  readonly maxWidth?: number
  readonly maxHeight?: number
  readonly initial?: SurfaceSize
  readonly viewportInset?: number
  readonly label?: string
  onCommit?(size: SurfaceSize): void
}

export interface ResizableResult {
  readonly size: SurfaceSize
  readonly resizing: boolean
  readonly style: CSSProperties
  readonly gripProps: React.ButtonHTMLAttributes<HTMLButtonElement>
}

const STEP = 16

function viewportMax(inset: number): SurfaceSize {
  if (typeof window === 'undefined') return { width: 4096, height: 4096 }
  return {
    width: Math.max(160, window.innerWidth - inset * 2),
    height: Math.max(160, window.innerHeight - inset * 2),
  }
}

export function useResizable(options: ResizableOptions): ResizableResult {
  const { minWidth, minHeight, maxWidth, maxHeight, viewportInset = 8 } = options
  const clamp = useCallback((size: SurfaceSize): SurfaceSize => {
    const viewport = viewportMax(viewportInset)
    const ceilingW = Math.min(maxWidth ?? viewport.width, viewport.width)
    const ceilingH = Math.min(maxHeight ?? viewport.height, viewport.height)
    return {
      width: Math.max(minWidth, Math.min(Math.max(minWidth, ceilingW), size.width)),
      height: Math.max(minHeight, Math.min(Math.max(minHeight, ceilingH), size.height)),
    }
  }, [minWidth, minHeight, maxWidth, maxHeight, viewportInset])
  const [size, setSize] = useState<SurfaceSize>(() => clamp(options.initial ?? options.defaultSize))
  const [resizing, setResizing] = useState(false)
  const sizeRef = useRef(size)
  sizeRef.current = size
  const drag = useRef<{ pointerId: number; startX: number; startY: number; width: number; height: number } | undefined>(undefined)
  const commitRef = useRef(options.onCommit)
  commitRef.current = options.onCommit

  const commit = useCallback((next: SurfaceSize): void => {
    sizeRef.current = next
    commitRef.current?.(next)
  }, [])

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>): void => {
    event.preventDefault()
    event.stopPropagation()
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      width: sizeRef.current.width,
      height: sizeRef.current.height,
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setResizing(true)
  }
  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>): void => {
    const current = drag.current
    if (current === undefined || current.pointerId !== event.pointerId) return
    event.preventDefault()
    const next = clamp({
      width: current.width + event.clientX - current.startX,
      height: current.height + event.clientY - current.startY,
    })
    setSize(next)
  }
  const endDrag = (event: React.PointerEvent<HTMLButtonElement>): void => {
    const current = drag.current
    if (current === undefined || current.pointerId !== event.pointerId) return
    drag.current = undefined
    event.currentTarget.releasePointerCapture?.(event.pointerId)
    setResizing(false)
    commit(sizeRef.current)
  }
  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>): void => {
    const direction = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (direction === 0) return
    event.preventDefault()
    const next = clamp({
      width: sizeRef.current.width + (event.key === 'ArrowRight' || event.key === 'ArrowLeft' ? direction * STEP : 0),
      height: sizeRef.current.height + (event.key === 'ArrowDown' || event.key === 'ArrowUp' ? direction * STEP : 0),
    })
    setSize(next)
    commit(next)
  }

  return {
    size,
    resizing,
    style: { width: size.width, height: size.height },
    gripProps: {
      type: 'button',
      className: 'wvt-resize-grip',
      'aria-label': options.label ?? 'Resize',
      title: options.label ?? 'Resize',
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onKeyDown,
    } as React.ButtonHTMLAttributes<HTMLButtonElement>,
  }
}

export function ResizeGrip(props: { readonly gripProps: React.ButtonHTMLAttributes<HTMLButtonElement> }): React.ReactNode {
  return (
    <button {...props.gripProps} type="button">
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M11 5 5 11M11 9l-2 2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    </button>
  )
}
