/** Folder icon palette in the context menu, mirroring the tag submenu. */

import React from 'react'
import type { FeatureModule } from '../application/feature-types.ts'
import { FolderIconGlyph } from '../ui/FolderIconGlyph.tsx'
import { FolderCloseIcon } from '../ui/stock/workspace-icons.tsx'
import { iconLabel } from '../application/default-labels.ts'

export const folderIconsModule: FeatureModule = {
  id: 'folder-icons',
  apply(context) {
    const { t, menus, actions } = context
    const icons = context.settings.iconPalette
    const iconOffs = icons.map(entry => menus.addIcon(`workspace-view.icon.${entry.id}`, () => <FolderIconGlyph icon={entry.icon} />))
    const defaultIcon = menus.addIcon('workspace-view.icon.default', () => <FolderCloseIcon />)
    const offMenu = menus.add({
      id: 'workspace-view.icon',
      order: 54,
      resolve: (target) => {
        const row = context.getRow(target.workspaceId)
        const current = row?.iconId
        const children = [
          {
            id: 'none',
            label: current === undefined ? `${t('icon.none')} ✓` : t('icon.none'),
            icon: { key: 'workspace-view.icon.default' },
            run: () => actions.setIcon(target.workspaceId, undefined),
          },
          ...icons.map((entry, index) => ({
            id: entry.id,
            label: current === entry.id ? `${iconLabel(entry, t)} ✓` : iconLabel(entry, t),
            icon: { key: `workspace-view.icon.${entry.id}` },
            ...(index === 0 ? { separatorBefore: true } : {}),
            run: () => actions.setIcon(target.workspaceId, entry.id),
          })),
        ]
        return [{
          id: 'folder-icon',
          label: t('menu.icon'),
          icon: { key: current === undefined ? 'workspace-view.icon.default' : `workspace-view.icon.${current}` },
          children,
          run: () => {},
        }]
      },
    })
    return () => { offMenu(); defaultIcon(); for (const off of iconOffs) off() }
  },
}
