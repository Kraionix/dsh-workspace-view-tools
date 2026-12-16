/** Compact tag menu: a menu card with No tag and the configured tags. */

import React, { useEffect, useRef } from 'react'
import type { Translate } from '../../shared/i18n.ts'
import type { RowModel, TagEntry } from '../../shared/types.ts'
import { TagIcon } from './icons.tsx'

export interface TagMenuProps {
  row: RowModel
  tags: readonly TagEntry[]
  t: Translate
  onClose(): void
  onSave(tagId: string | undefined): void
}

export function MenuCheckGlyph(): React.ReactNode {
  return (
    <svg className="wvt-tag-option-check" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="m2.8 7.3 2.8 2.8 5.6-6.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function TagMenu(props: TagMenuProps): React.ReactNode {
  const { row, tags, t, onClose, onSave } = props
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const selected = list.current?.querySelector<HTMLElement>('[aria-checked="true"]')
      ?? list.current?.querySelector<HTMLElement>('[role="menuitemradio"]')
    selected?.focus()
  }, [])

  const choose = (tagId: string | undefined): void => {
    onSave(tagId)
    onClose()
  }

  return (
    <div
      ref={list}
      className="wvt-tag-list"
      onKeyDown={event => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return
        const options = [...(list.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])]
        if (options.length === 0) return
        event.preventDefault()
        const current = options.indexOf(document.activeElement as HTMLElement)
        const next = event.key === 'Home' ? 0
          : event.key === 'End' ? options.length - 1
            : event.key === 'ArrowDown' ? Math.min(options.length - 1, current + 1)
              : Math.max(0, current - 1)
        options[next]?.focus()
      }}
    >
      <button
        type="button"
        role="menuitemradio"
        aria-checked={row.tagId === undefined}
        className="wvt-tag-option"
        onClick={() => choose(undefined)}
      >
        <span className="wvt-tag-option-icon" aria-hidden="true"><TagIcon /></span>
        <span className="wvt-tag-option-label">{t('tag.none')}</span>
        {row.tagId === undefined ? <MenuCheckGlyph /> : null}
      </button>
      {tags.length > 0 ? <div className="wvt-tag-separator" role="separator" /> : null}
      {tags.map(tag => (
        <button
          key={tag.id}
          type="button"
          role="menuitemradio"
          aria-checked={row.tagId === tag.id}
          className="wvt-tag-option"
          onClick={() => choose(tag.id)}
        >
          <span className="wvt-tag-option-icon" aria-hidden="true">{tag.emoji}</span>
          <span className="wvt-tag-option-label">{tag.label}</span>
          {row.tagId === tag.id ? <MenuCheckGlyph /> : null}
        </button>
      ))}
    </div>
  )
}
