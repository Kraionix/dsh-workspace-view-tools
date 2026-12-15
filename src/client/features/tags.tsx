/** One configurable emoji tag per Workspace. */

import React from 'react'
import type { FeatureModule } from '../application/feature-types.ts'
import { EmojiGlyph, TagIcon } from '../ui/icons.tsx'
import { Tooltip } from '../ui/stock/Tooltip.tsx'

export const tagsModule: FeatureModule = {
  id: 'tags',
  apply(context) {
    const { t, slots, menus, actions } = context
    const tags = context.settings.tagPalette
    const icons = tags.map(tag => menus.addIcon(`workspace-view.tag.${tag.id}`, () => <EmojiGlyph emoji={tag.emoji} />))
    const defaultIcon = menus.addIcon('workspace-view.tag.default', TagIcon)
    const offSlot = slots.register('resting.tag', ({ row }) => {
      const tag = row.tagId === undefined ? undefined : tags.find(entry => entry.id === row.tagId)
      if (tag === undefined) return null
      const description = t('row.tagChange', { label: tag.label })
      return (
        <Tooltip label={description}>
          <button
            type="button"
            data-wvt-slot="tag"
            data-wvt-anchor="tag"
            className="wvt-tag-action"
            aria-label={description}
            aria-haspopup="menu"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              actions.openTag(row.id, event.currentTarget)
            }}
          >
            {tag.emoji}
          </button>
        </Tooltip>
      )
    })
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
            label: current === tag.id ? `${tag.label} ✓` : tag.label,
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
