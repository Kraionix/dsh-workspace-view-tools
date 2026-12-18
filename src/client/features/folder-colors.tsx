/** Configurable folder palette in the context menu. */

import React from 'react'
import type { FeatureModule } from '../application/feature-types.ts'
import { PaletteIcon, Swatch } from '../ui/icons.tsx'
import { colorLabel } from '../application/default-labels.ts'

export const folderColorsModule: FeatureModule = {
  id: 'folder-colors',
  apply(context) {
    const { t, menus, actions } = context
    const palette = context.settings.palette
    const icons = palette.map(entry => menus.addIcon(`workspace-view.color.${entry.id}`, () => <Swatch light={entry.light} dark={entry.dark} />))
    const defaultIcon = menus.addIcon('workspace-view.color.default', PaletteIcon)
    const offMenu = menus.add({
      id: 'workspace-view.color',
      order: 55,
      resolve: (target) => {
        const row = context.getRow(target.workspaceId)
        const current = row?.colorId
        const children = [
          {
            id: 'default',
            label: current === undefined ? `${t('menu.colorNone')} ✓` : t('menu.colorNone'),
            icon: { key: 'workspace-view.color.default' },
            run: () => actions.setColor(target.workspaceId, undefined),
          },
          ...palette.map((entry, index) => ({
            id: entry.id,
            label: current === entry.id ? `${colorLabel(entry, t)} ✓` : colorLabel(entry, t),
            icon: { key: `workspace-view.color.${entry.id}` },
            ...(index === 0 ? { separatorBefore: true } : {}),
            run: () => actions.setColor(target.workspaceId, entry.id),
          })),
        ]
        return [{
          id: 'folder-color',
          label: t('menu.color'),
          icon: { key: current === undefined ? 'workspace-view.color.default' : `workspace-view.color.${current}` },
          children,
          run: () => {},
        }]
      },
    })
    return () => { offMenu(); defaultIcon(); for (const off of icons) off() }
  },
}
