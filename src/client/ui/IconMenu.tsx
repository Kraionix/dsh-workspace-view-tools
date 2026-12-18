/** Compact folder-icon chooser menu card. */

import React, { useEffect, useRef } from 'react'
import type { Translate } from '../../shared/i18n.ts'
import type { IconEntry, RowModel } from '../../shared/types.ts'
import { FolderCloseIcon } from './stock/workspace-icons.tsx'
import { FolderIconGlyph } from './FolderIconGlyph.tsx'
import { MenuCheckGlyph } from './popovers/MenuCheckGlyph.tsx'
import { iconLabel } from '../application/default-labels.ts'

export interface IconMenuProps {
  readonly row: RowModel
  readonly icons: readonly IconEntry[]
  readonly t: Translate
  onClose(): void
  onSave(iconId: string | undefined): void
}

export function IconMenu(props: IconMenuProps): React.ReactNode {
  const { row, icons, t, onClose, onSave } = props
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const selected = list.current?.querySelector<HTMLElement>('[aria-checked="true"]')
      ?? list.current?.querySelector<HTMLElement>('[role="menuitemradio"]')
    selected?.focus()
  }, [])
  const choose = (iconId: string | undefined): void => { onSave(iconId); onClose() }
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
      <button type="button" role="menuitemradio" aria-checked={row.iconId === undefined} className="wvt-tag-option" onClick={() => choose(undefined)}>
        <span className="wvt-tag-option-icon" aria-hidden="true"><FolderCloseIcon /></span>
        <span className="wvt-tag-option-label">{t('icon.none')}</span>
        {row.iconId === undefined ? <MenuCheckGlyph /> : null}
      </button>
      {icons.length > 0 ? <div className="wvt-tag-separator" role="separator" /> : null}
      {icons.map(entry => (
        <button
          key={entry.id}
          type="button"
          role="menuitemradio"
          aria-checked={row.iconId === entry.id}
          className="wvt-tag-option"
          onClick={() => choose(entry.id)}
        >
          <span className="wvt-tag-option-icon" aria-hidden="true"><FolderIconGlyph icon={entry.icon} size={16} /></span>
          <span className="wvt-tag-option-label">{iconLabel(entry, t)}</span>
          {row.iconId === entry.id ? <MenuCheckGlyph /> : null}
        </button>
      ))}
    </div>
  )
}
