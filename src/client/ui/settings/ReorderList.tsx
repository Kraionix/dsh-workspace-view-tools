/** Accessible drag and keyboard reorder list for settings libraries. */

import React, { useState } from 'react'
import type { Translate } from '../../../shared/i18n.ts'

export interface ReorderListProps<T> {
  readonly items: readonly T[]
  readonly itemKey: (item: T, index: number) => string
  readonly label: string
  readonly itemLabel: (item: T, index: number) => string
  readonly t: Translate
  readonly disabled?: boolean
  /** Row currently driving the settings preview. */
  readonly previewIndex?: number
  onMove(from: number, to: number): void
  onItemHover?(index: number): void
  onItemFocus?(index: number): void
  onItemClick?(index: number): void
  children(item: T, index: number): React.ReactNode
}

function GripIcon(): React.ReactNode {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      <circle cx="3" cy="2.5" r="1" /><circle cx="9" cy="2.5" r="1" />
      <circle cx="3" cy="6" r="1" /><circle cx="9" cy="6" r="1" />
      <circle cx="3" cy="9.5" r="1" /><circle cx="9" cy="9.5" r="1" />
    </svg>
  )
}

function ArrowIcon(props: { readonly up: boolean }): React.ReactNode {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ transform: props.up ? undefined : 'rotate(180deg)' }}>
      <path d="m3 7.5 3-3 3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Clone the complete row for HTML5 drag so the whole entry travels with the pointer. */
function createDragGhost(row: HTMLElement): HTMLElement {
  const ghost = row.cloneNode(true) as HTMLElement
  const originals = row.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
  const copies = ghost.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
  originals.forEach((original, index) => {
    const copy = copies[index]
    if (copy === undefined) return
    copy.value = original.value
    if (original.tagName === 'INPUT' && copy.tagName === 'INPUT') {
      ;(copy as HTMLInputElement).checked = (original as HTMLInputElement).checked
    }
  })
  ghost.classList.add('wvt-reorder-drag-ghost')
  ghost.style.width = Math.max(120, Math.round(row.getBoundingClientRect().width)) + 'px'
  ghost.style.position = 'fixed'
  ghost.style.top = '-9999px'
  ghost.style.left = '-9999px'
  ghost.style.pointerEvents = 'none'
  ghost.setAttribute('aria-hidden', 'true')
  document.body.append(ghost)
  return ghost
}

export function ReorderList<T>(props: ReorderListProps<T>): React.ReactNode {
  const { items, t } = props
  const [dragFrom, setDragFrom] = useState<number | undefined>()
  const [dragOver, setDragOver] = useState<number | undefined>()
  const [announcement, setAnnouncement] = useState('')
  const disabled = props.disabled === true
  const move = (from: number, to: number): void => {
    if (disabled || from === to || to < 0 || to >= items.length) return
    props.onMove(from, to)
    const item = items[from]
    if (item !== undefined) {
      setAnnouncement(t('settings.moved', {
        label: props.itemLabel(item, from), position: to + 1, total: items.length,
      }))
    }
  }
  const activateItem = (index: number): void => {
    if (disabled) return
    props.onItemClick?.(index)
  }
  return (
    <div className="wvt-reorder-list" role="list" aria-label={props.label}>
      {items.map((item, index) => {
        const previewActive = props.previewIndex === index
        const dragging = dragFrom === index
        const dropTarget = dragOver === index && dragFrom !== undefined && dragFrom !== index
        return (
          <div
            key={props.itemKey(item, index)}
            className={'wvt-reorder-item'
              + (previewActive ? ' is-preview-target' : '')
              + (dragging ? ' is-dragging' : '')
              + (dropTarget ? ' is-drop-target' : '')}
            role="listitem"
            data-reorder-index={index}
            data-wvt-list-item
            onMouseEnter={() => { if (!disabled) props.onItemHover?.(index) }}
            onFocusCapture={() => { if (!disabled) props.onItemFocus?.(index) }}
            onClick={() => activateItem(index)}
            onDragOver={(event) => {
              if (disabled) return
              event.preventDefault()
              if (event.dataTransfer !== undefined) event.dataTransfer.dropEffect = 'move'
              setDragOver(index)
            }}
            onDragLeave={() => {
              setDragOver(current => current === index ? undefined : current)
            }}
            onDrop={(event) => {
              if (disabled) return
              event.preventDefault()
              const transferred = event.dataTransfer?.getData('application/x-wvt-reorder')
              const from = dragFrom ?? (transferred !== undefined && transferred !== '' ? Number(transferred) : undefined)
              setDragFrom(undefined)
              setDragOver(undefined)
              if (from !== undefined && Number.isInteger(from)) move(from, index)
            }}
          >
            <span
              className="wvt-reorder-handle"
              draggable={!disabled}
              aria-label={t('settings.reorderHandle', { label: props.itemLabel(item, index) })}
              title={t('settings.reorderHandle', { label: props.itemLabel(item, index) })}
              onDragStart={(event) => {
                if (disabled) {
                  event.preventDefault()
                  return
                }
                const rowElement = event.currentTarget.closest<HTMLElement>('.wvt-reorder-item')
                setDragFrom(index)
                if (event.dataTransfer !== undefined) {
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('application/x-wvt-reorder', String(index))
                  if (rowElement instanceof HTMLElement && typeof event.dataTransfer.setDragImage === 'function') {
                    const rect = rowElement.getBoundingClientRect()
                    const offsetX = Math.min(Math.max(0, event.clientX - rect.left), Math.max(1, rect.width))
                    const offsetY = Math.min(Math.max(0, event.clientY - rect.top), Math.max(1, rect.height))
                    const ghost = createDragGhost(rowElement)
                    event.dataTransfer.setDragImage(ghost, offsetX, offsetY)
                    window.setTimeout(() => ghost.remove(), 0)
                  }
                }
              }}
              onDragEnd={() => {
                setDragFrom(undefined)
                setDragOver(undefined)
              }}
            >
              <GripIcon />
            </span>
            <span className="wvt-reorder-buttons">
              <button
                type="button"
                className="wvt-reorder-btn"
                aria-label={t('settings.moveUp', { label: props.itemLabel(item, index) })}
                title={t('settings.moveUp', { label: props.itemLabel(item, index) })}
                disabled={disabled || index === 0}
                onClick={() => move(index, index - 1)}
              ><ArrowIcon up /></button>
              <button
                type="button"
                className="wvt-reorder-btn"
                aria-label={t('settings.moveDown', { label: props.itemLabel(item, index) })}
                title={t('settings.moveDown', { label: props.itemLabel(item, index) })}
                disabled={disabled || index === items.length - 1}
                onClick={() => move(index, index + 1)}
              ><ArrowIcon up={false} /></button>
            </span>
            <div className="wvt-reorder-content">{props.children(item, index)}</div>
          </div>
        )
      })}
      <span className="wvt-sr-only" aria-live="polite" role="status">{announcement}</span>
    </div>
  )
}
