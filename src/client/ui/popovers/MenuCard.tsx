/** Shared anchored menu card for status details, comments, and the tag chooser. */

import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { LayoutPort, SurfaceId, SurfaceSize } from '../../ports/layout-port.ts'
import { useAnchoredPosition } from '../overlay/useAnchoredPosition.ts'
import type { AnchorInput } from '../overlay/anchor.ts'
import { ResizeGrip, useResizable } from '../ResizableSurface.tsx'

export interface MenuCardProps {
  anchor?: AnchorInput
  /** Fixed card width; omit to let the card size to its content. */
  width?: number
  /** Gap between the anchor's right edge and the card. */
  gap?: number
  /** `side` opens beside the anchor; `below-end` opens under it aligned to its end edge. */
  placement?: 'side' | 'below-end' | 'below-start'
  role?: 'dialog' | 'menu'
  ariaLabel: string
  className?: string
  /** Allow moving the surface by dragging its header or non-interactive chrome. */
  draggable?: boolean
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

export function MenuCard(props: MenuCardProps): React.ReactNode {
  const { anchor, width, gap = 6, placement = 'side', role = 'dialog', ariaLabel, onClose } = props
  const draggable = props.draggable !== false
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
  const position = useAnchoredPosition({ ...(anchor === undefined ? {} : { anchor }), placement, gap, draggable, ...(width === undefined ? {} : { width }) })
  const anchorElement = position.snapshot?.element
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const previous = anchorElement ?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined)
    const onPointer = (event: PointerEvent): void => {
      if (!(event.target instanceof Node)) return
      if (position.ref.current !== null && position.ref.current.contains(event.target)) return
      if (anchorElement?.contains(event.target) === true) return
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
      if (previous?.isConnected === true) previous.focus()
    }
  }, [anchorElement])

  return createPortal(
    <div
      ref={position.ref}
      className={'wvt-popover ' + (props.className ?? '') + (resizable ? ' is-resizable' : '') + (position.dragging ? ' is-dragging' : '')}
      role={role}
      aria-label={ariaLabel}
      onPointerDown={(event) => {
        if (!draggable || event.button !== 0) return
        const target = event.target instanceof Element ? event.target : null
        if (target === null) return
        if (target.closest('button, a, input, textarea, select, [contenteditable="true"], [role="menuitem"], [role="menuitemradio"], [data-wvt-no-drag], .wvt-resize-grip') !== null) return
        if (target.closest('[data-wvt-drag-handle]') !== null) {
          position.startDrag(event)
          return
        }
        if (target.closest('.wvt-tag-list, .wvt-tree, .wvt-comment-card-body') !== null) return
        position.startDrag(event)
      }}
      style={{
        ...position.style,
        ...(resizable ? resize.style : width === undefined ? {} : { width }),
      }}
    >
      {props.children}
      {resizable ? <ResizeGrip gripProps={resize.gripProps} /> : null}
    </div>,
    document.body,
  )
}
