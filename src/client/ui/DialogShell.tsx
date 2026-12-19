/** Shared modal shell: mask, card, header, focus trap, Escape, focus return. */

import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { LayoutPort, SurfaceId, SurfaceSize } from '../ports/layout-port.ts'
import { ResizeGrip, useResizable } from './ResizableSurface.tsx'

export interface DialogShellProps {
  title: string
  closeLabel: string
  onClose(): void
  children: React.ReactNode
  footer?: React.ReactNode
  /** Extra class on the card, for per-dialog width or spacing. */
  className?: string
  /** Selector for the control that opened the dialog; re-queried on close. */
  returnFocusSelector?: string
  /** Allow moving the dialog by dragging its header. */
  draggable?: boolean
  resizable?: boolean
  surfaceId?: SurfaceId
  layout?: Pick<LayoutPort, 'read' | 'write'>
  defaultSize?: SurfaceSize
  minWidth?: number
  minHeight?: number
  maxWidth?: number
  maxHeight?: number
  resizeLabel?: string
}

const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'

function CloseGlyph(): React.ReactNode {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="m3.5 3.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

export function DialogShell(props: DialogShellProps): React.ReactNode {
  const { title, closeLabel, onClose } = props
  const dialog = useRef<HTMLDivElement>(null)
  const previous = useRef<HTMLElement | null>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const resizable = props.resizable === true
  const draggable = props.draggable !== false
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const dragCleanup = useRef<(() => void) | undefined>(undefined)
  useEffect(() => () => {
    dragCleanup.current?.()
    dragCleanup.current = undefined
  }, [])
  const onHeaderPointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (!draggable || event.button !== 0) return
    const target = event.target instanceof Element ? event.target : null
    if (target === null || target.closest('button, a, input, textarea, select, [data-wvt-no-drag]') !== null) return
    const element = dialog.current
    if (element === null) return
    event.preventDefault()
    dragCleanup.current?.()
    const rect = element.getBoundingClientRect()
    const startX = event.clientX
    const startY = event.clientY
    const pointerId = event.pointerId
    const startOffset = offset
    const margin = 8
    const baseLeft = rect.left - startOffset.x
    const baseTop = rect.top - startOffset.y
    const minX = margin - baseLeft
    const maxX = window.innerWidth - margin - rect.width - baseLeft
    const minY = margin - baseTop
    const maxY = window.innerHeight - margin - rect.height - baseTop
    const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), Math.max(min, max))
    const onMove = (nativeEvent: Event): void => {
      const move = nativeEvent as PointerEvent
      if (pointerId !== undefined && move.pointerId !== undefined && move.pointerId !== pointerId) return
      move.preventDefault?.()
      setOffset({
        x: clamp(startOffset.x + (move.clientX - startX), minX, maxX),
        y: clamp(startOffset.y + (move.clientY - startY), minY, maxY),
      })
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
      dragCleanup.current = undefined
      setDragging(false)
    }
    dragCleanup.current = cleanup
    document.body.classList.add('wvt-overlay-dragging')
    setDragging(true)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
  }
  const initial = resizable && props.surfaceId !== undefined ? props.layout?.read(props.surfaceId) : undefined
  const resize = useResizable({
    defaultSize: props.defaultSize ?? { width: 420, height: 320 },
    minWidth: props.minWidth ?? 320,
    minHeight: props.minHeight ?? 200,
    ...(props.maxWidth === undefined ? {} : { maxWidth: props.maxWidth }),
    ...(props.maxHeight === undefined ? {} : { maxHeight: props.maxHeight }),
    viewportInset: 24,
    ...(props.resizeLabel === undefined ? {} : { label: props.resizeLabel }),
    ...(initial === undefined ? {} : { initial }),
    onCommit: size => {
      if (resizable && props.surfaceId !== undefined) props.layout?.write(props.surfaceId, size)
    },
  })

  useEffect(() => {
    previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const element = dialog.current
    if (element === null) return
    const first = element.querySelector<HTMLElement>('[data-wvt-autofocus]') ?? element.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus()

    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return }
      if (event.key !== 'Tab') return
      const focusable = [...element.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (focusable.length === 0) return
      const firstEl = focusable[0]
      const lastEl = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === firstEl) { event.preventDefault(); lastEl?.focus() }
      else if (!event.shiftKey && document.activeElement === lastEl) { event.preventDefault(); firstEl?.focus() }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      const restore = (): void => {
        const queried = props.returnFocusSelector === undefined
          ? null
          : document.querySelector<HTMLElement>(props.returnFocusSelector)
        const target = queried ?? previous.current
        target?.focus?.()
      }
      if (props.returnFocusSelector === undefined) restore()
      else requestAnimationFrame(restore)
    }
  }, [props.returnFocusSelector])

  return createPortal(
    <div className="wvt-modal-root" role="presentation">
      <div className="wvt-modal-mask" aria-hidden="true" onClick={onClose} />
      <div
        ref={dialog}
        className={'wvt-modal' + (props.className === undefined ? '' : ' ' + props.className) + (resizable ? ' is-resizable' : '') + (dragging ? ' is-dragging' : '')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          ...(resizable ? resize.style : {}),
          ...(offset.x === 0 && offset.y === 0 ? {} : { transform: `translate(${offset.x}px, ${offset.y}px)` }),
        }}
      >
        <div className="wvt-modal-header" data-wvt-drag-handle={draggable ? '' : undefined} onPointerDown={onHeaderPointerDown}>
          <h2 className="wvt-modal-title">{title}</h2>
          <button type="button" className="wvt-modal-close" aria-label={closeLabel} onClick={onClose}>
            <CloseGlyph />
          </button>
        </div>
        {props.children}
        {props.footer === undefined ? null : <div className="wvt-modal-footer">{props.footer}</div>}
        {resizable ? <ResizeGrip gripProps={resize.gripProps} /> : null}
      </div>
    </div>,
    document.body,
  )
}
