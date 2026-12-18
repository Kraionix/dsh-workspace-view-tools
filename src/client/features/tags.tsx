/** One configurable emoji tag per Workspace. */

import React from 'react'
import type { FeatureModule } from '../application/feature-types.ts'
import { EmojiGlyph, TagIcon } from '../ui/icons.tsx'
import { TagWidget } from '../ui/workspace/row-widgets.tsx'
import { tagLabel } from '../application/default-labels.ts'

export const tagsModule: FeatureModule = {
  id: 'tags',
  apply(context) {
    const { t, slots, menus, actions } = context
    const tags = context.settings.tagPalette
    const icons = tags.map(tag => menus.addIcon(`workspace-view.tag.${tag.id}`, () => <EmojiGlyph emoji={tag.emoji} />))
    const defaultIcon = menus.addIcon('workspace-view.tag.default', TagIcon)
    const offSlot = slots.register('resting.tag', props => <TagWidget {...props} />)
    const offMenu = menus.add({
      id: 'workspace-view.tag',
      order: 56,
      resolve: (target) => {
        const row = context.getRow(target.workspaceId)
        const current = row?.tagId
        const children = [
          {
            id: 'none',
            label: current === undefined ? `${t('menu.tagNone')} ✓` : t('menu.tagNone'),
            icon: { key: 'workspace-view.tag.default' },
            run: () => actions.setTag(target.workspaceId, undefined),
          },
          ...tags.map((tag, index) => ({
            id: tag.id,
            label: current === tag.id ? `${tagLabel(tag, t)} ✓` : tagLabel(tag, t),
            icon: { key: `workspace-view.tag.${tag.id}` },
            ...(index === 0 ? { separatorBefore: true } : {}),
            run: () => actions.setTag(target.workspaceId, tag.id),
          })),
        ]
        return [{
          id: 'folder-tag',
          label: t('menu.tag'),
          icon: { key: current === undefined ? 'workspace-view.tag.default' : `workspace-view.tag.${current}` },
          children,
          run: () => {},
        }]
      },
    })
    return () => { offSlot(); offMenu(); defaultIcon(); for (const off of icons) off() }
  },
}
