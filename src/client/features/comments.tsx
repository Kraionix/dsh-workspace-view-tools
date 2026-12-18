/** One local note per Workspace. */

import React from 'react'
import type { FeatureModule } from '../application/feature-types.ts'
import { CommentIcon } from '../ui/icons.tsx'
import { CommentWidget } from '../ui/workspace/row-widgets.tsx'

export const commentsModule: FeatureModule = {
  id: 'comments',
  apply(context) {
    const { t, slots, menus, actions } = context
    const offs = [
      slots.register('resting.comment', props => <CommentWidget {...props} />),
      menus.add({
        id: 'workspace-view.comment',
        order: 57,
        resolve: (target) => {
          const row = context.getRow(target.workspaceId)
          if (row === undefined) return []
          if (row.note === undefined) {
            return [{
              id: 'edit',
              label: t('menu.comment'),
              icon: { key: 'workspace-view.comment' },
              run: () => actions.editNote(target.workspaceId),
            }]
          }
          return [{
            id: 'open',
            label: t('menu.commentOpen'),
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
