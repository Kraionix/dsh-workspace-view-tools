/** Shared anchored menu card for status details and the tag chooser. */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { LayoutPort, SurfaceId, SurfaceSize } from '../../ports/layout-port.ts'
import { ResizeGrip, useResizable } from '../ResizableSurface.tsx'

export interface MenuCardProps {
  anchor?: HTMLElement
  /** Fixed card width; omit to let the card size to its content. */
  width?: number
  /** Gap between the anchor's right edge and the card. */
  gap?: number
  /** `side` opens beside the anchor; `below-end` opens under it aligned to its end edge. */
  placement?: 'side' | 'below-end'
  role?: 'dialog' | 'menu'
  ariaLabel: string
  className?: string
  /** Enable the bottom-right resize grip and persist the size when a layout port is supplied. */
  resizable?: boolean
  surfaceId?: SurfaceId
  layout?: Pick<LayoutPort, 'read' | 'write'>
  defaultSize?: SurfaceSize
  minWidth?: number
  minHeight?: number
  maxWidth?: number
  maxHeight?: number
  resizeLabel?: string
  onClose(): void
  children: React.ReactNode
}

const MARGIN = 8

export function MenuCard(props: MenuCardProps): React.ReactNode {
  const { anchor, width, gap = 6, placement = 'side', role = 'dialog', ariaLabel, onClose } = props
  const resizable = props.resizable === true
  const initial = resizable && props.surfaceId !== undefined ? props.layout?.read(props.surfaceId) : undefined
  const resize = useResizable({
    defaultSize: props.defaultSize ?? { width: width ?? 340, height: 280 },
    minWidth: props.minWidth ?? 220,
    minHeight: props.minHeight ?? 160,
    ...(props.maxWidth === undefined ? {} : { maxWidth: props.maxWidth }),
    ...(props.maxHeight === undefined ? {} : { maxHeight: props.maxHeight }),
    ...(initial === undefined ? {} : { initial }),
    ...(props.resizeLabel === undefined ? {} : { label: props.resizeLabel }),
    onCommit: size => {
      if (resizable && props.surfaceId !== undefined) props.layout?.write(props.surfaceId, size)
    },
  })
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const [position, setPosition] = useState(() => {
    const initialWidth = width ?? 163
    if (anchor === undefined) return { left: Math.max(MARGIN, (window.innerWidth - initialWidth) / 2), top: 96 }
    const rect = anchor.getBoundingClientRect()
    if (placement === 'below-end') return { left: Math.max(MARGIN, rect.right - initialWidth), top: rect.bottom + gap }
    return { left: Math.max(MARGIN, rect.right + gap), top: rect.top }
  })

  useLayoutEffect(() => {
    const element = ref.current
    if (element === null) return
    const place = (): void => {
      const rect = anchor?.getBoundingClientRect()
      const height = element.offsetHeight
      const measured = element.offsetWidth || width || 163
      let left: number
      let top: number
      if (placement === 'below-end') {
        left = rect === undefined ? Math.max(MARGIN, (window.innerWidth - measured) / 2) : rect.right - measured
        if (left < MARGIN) left = MARGIN
        if (left + measured > window.innerWidth - MARGIN) left = Math.max(MARGIN, window.innerWidth - measured - MARGIN)
        top = rect === undefined ? 96 : rect.bottom + gap
        if (top + height > window.innerHeight - MARGIN) {
          const above = rect === undefined ? MARGIN : rect.top - height - gap
          top = above >= MARGIN ? above : Math.max(MARGIN, window.innerHeight - height - MARGIN)
        }
      } else {
        left = rect === undefined ? Math.max(MARGIN, (window.innerWidth - measured) / 2) : rect.right + gap
        top = rect === undefined ? 96 : rect.top
        if (left + measured > window.innerWidth - MARGIN) {
          left = rect === undefined
            ? Math.max(MARGIN, window.innerWidth - measured - MARGIN)
            : Math.max(MARGIN, rect.left - measured - gap)
        }
        if (top + height > window.innerHeight - MARGIN) top = Math.max(MARGIN, window.innerHeight - height - MARGIN)
      }
      setPosition(current => current.left === left && current.top === top ? current : { left, top })
    }
    place()
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place)
    observer?.observe(element)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [anchor, width, gap, placement])

  useEffect(() => {
    const previous = anchor ?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined)
    const onPointer = (event: PointerEvent): void => {
      if (!(event.target instanceof Node)) return
      if (ref.current !== null && ref.current.contains(event.target)) return
      if (anchor?.contains(event.target) === true) return
      closeRef.current()
    }
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current() }
    }
    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('keydown', onKey, true)
      previous?.focus?.()
    }
  }, [anchor])

  return createPortal(
    <div
      ref={ref}
      className={'wvt-popover ' + (props.className ?? '') + (resizable ? ' is-resizable' : '')}
      role={role}
      aria-label={ariaLabel}
      style={{
        left: position.left,
        top: position.top,
        ...(resizable ? resize.style : width === undefined ? {} : { width }),
      }}
    >
      {props.children}
      {resizable ? <ResizeGrip gripProps={resize.gripProps} /> : null}
    </div>,
    document.body,
  )
}
