/** One local note per Workspace. */

import React from 'react'
import type { FeatureModule } from '../application/feature-types.ts'
import { CommentIcon } from '../ui/icons.tsx'
import { Tooltip } from '../ui/stock/Tooltip.tsx'

export const commentsModule: FeatureModule = {
  id: 'comments',
  apply(context) {
    const { t, slots, menus, actions } = context
    const offs = [
      slots.register('resting.comment', ({ row }) => {
        const flat = row.note?.text.replace(/\s+/g, ' ').trim() ?? ''
        if (flat === '') return null
        const excerpt = flat.length > 80 ? `${flat.slice(0, 80)}…` : flat
        const description = t('row.commentExcerpt', { excerpt })
        return (
          <Tooltip label={t('row.comment')}>
            <button
              type="button"
              className="wvt-icon-button wvt-comment-action"
              data-wvt-slot="comment"
              data-wvt-anchor="comment"
              aria-label={description}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                actions.openNote(row.id, event.currentTarget)
              }}
            >
              <CommentIcon />
            </button>
          </Tooltip>
        )
      }),
      menus.add({
        id: 'workspace-view.comment',
        order: 57,
        resolve: (target) => {
          const row = context.getRow(target.workspaceId)
          if (row === undefined) return []
          return [{
            id: 'edit',
            label: row.note === undefined ? t('menu.comment') : t('menu.commentEdit'),
            icon: { key: 'workspace-view.comment' },
            run: () => actions.openNote(target.workspaceId),
          }]
        },
      }),
      menus.addIcon('workspace-view.comment', CommentIcon),
    ]
    return () => { for (const off of offs) off() }
  },
}
