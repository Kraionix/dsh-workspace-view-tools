/** Compact folder-colour menu shared by preview surfaces and the overlay router. */

import React from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PaletteEntry, RowModel } from '../../../shared/types.ts'
import { PaletteIcon, Swatch } from '../icons.tsx'
import { MenuCheckGlyph } from './MenuCheckGlyph.tsx'
import { colorLabel } from '../../application/default-labels.ts'

export interface ColorMenuProps {
  readonly row: RowModel
  readonly palette: readonly PaletteEntry[]
  readonly t: Translate
  onClose(): void
  onSave(colorId: string | undefined): void
}

export function ColorMenu(props: ColorMenuProps): React.ReactNode {
  const { row, palette, t, onClose, onSave } = props
  const choose = (colorId: string | undefined): void => { onSave(colorId); onClose() }
  return (
    <div className="wvt-tag-list">
      <button
        type="button"
        role="menuitemradio"
        aria-checked={row.colorId === undefined}
        className="wvt-tag-option"
        onClick={() => choose(undefined)}
      >
        <span className="wvt-tag-option-icon" aria-hidden="true"><PaletteIcon /></span>
        <span className="wvt-tag-option-label">{t('menu.colorNone')}</span>
        {row.colorId === undefined ? <MenuCheckGlyph /> : null}
      </button>
      {palette.length > 0 ? <div className="wvt-tag-separator" role="separator" /> : null}
      {palette.map(entry => (
        <button
          key={entry.id}
          type="button"
          role="menuitemradio"
          aria-checked={row.colorId === entry.id}
          className="wvt-tag-option"
          onClick={() => choose(entry.id)}
        >
          <span className="wvt-tag-option-icon" aria-hidden="true"><Swatch light={entry.light} dark={entry.dark} /></span>
          <span className="wvt-tag-option-label">{colorLabel(entry, t)}</span>
          {row.colorId === entry.id ? <MenuCheckGlyph /> : null}
        </button>
      ))}
    </div>
  )
}
