/** Shared modal shell: mask, card, header, focus trap, Escape, focus return. */

import React, { useEffect, useRef } from 'react'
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
        className={'wvt-modal' + (props.className === undefined ? '' : ' ' + props.className) + (resizable ? ' is-resizable' : '')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={resizable ? resize.style : undefined}
      >
        <div className="wvt-modal-header">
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
