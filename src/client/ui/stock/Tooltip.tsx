/** Shipped-style tooltip: 500 ms delay, measured bubble, viewport flip. */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const DELAY_MS = 500
const GAP = 6
const MARGIN = 8

type AnchorProps = React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> }

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function Tooltip(props: { label: string; side?: 'right' | 'bottom'; children: React.ReactElement }): React.ReactNode {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<{ left: number; top: number }>()
  const timer = useRef<number | undefined>(undefined)
  const anchor = useRef<HTMLElement>(null)
  const bubble = useRef<HTMLDivElement>(null)

  useEffect(() => () => { if (timer.current !== undefined) window.clearTimeout(timer.current) }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey) }
  }, [open])

  useLayoutEffect(() => {
    if (!open) return
    const element = anchor.current
    const panel = bubble.current
    if (element === null || panel === null) return
    const place = (): void => {
      const rect = element.getBoundingClientRect()
      const width = panel.offsetWidth
      const height = panel.offsetHeight
      let left: number
      let top: number
      if (props.side === 'bottom') {
        left = rect.right - width
        top = rect.bottom + GAP
      } else {
        left = rect.right + GAP
        top = rect.top + (rect.height - height) / 2
        if (left + width > window.innerWidth - MARGIN) left = rect.left - width - GAP
      }
      if (top + height > window.innerHeight - MARGIN && top > rect.top) top = rect.top - height - GAP
      left = clamp(left, MARGIN, Math.max(MARGIN, window.innerWidth - width - MARGIN))
      top = clamp(top, MARGIN, Math.max(MARGIN, window.innerHeight - height - MARGIN))
      setPosition(current => current?.left === left && current.top === top ? current : { left, top })
    }
    place()
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place)
    observer?.observe(panel)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  const show = (): void => {
    if (timer.current !== undefined) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => { setOpen(true) }, DELAY_MS)
  }
  const hide = (): void => {
    if (timer.current !== undefined) window.clearTimeout(timer.current)
    setOpen(false)
  }

  const child = props.children as React.ReactElement<AnchorProps>
  const merged = React.cloneElement(child, {
    ref: (node: HTMLElement | null) => { anchor.current = node },
    onMouseEnter: (event: React.MouseEvent<HTMLElement>) => {
      child.props.onMouseEnter?.(event)
      show()
    },
    onMouseLeave: (event: React.MouseEvent<HTMLElement>) => {
      child.props.onMouseLeave?.(event)
      hide()
    },
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      child.props.onFocus?.(event)
      show()
    },
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      child.props.onBlur?.(event)
      hide()
    },
    onPointerDownCapture: (event: React.PointerEvent<HTMLElement>) => {
      child.props.onPointerDownCapture?.(event)
      hide()
    },
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      child.props.onClick?.(event)
      hide()
    },
  })

  return (
    <>
      {merged}
      {open
        ? createPortal(
            <div
              ref={bubble}
              className="wvt-tooltip"
              role="tooltip"
              style={position === undefined
                ? { left: 0, top: 0, visibility: 'hidden' }
                : { left: position.left, top: position.top }}
            >
              {props.label}
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
