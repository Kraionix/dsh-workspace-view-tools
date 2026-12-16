/** Session-status rollup: the shared status widget plus a details popover menu entry. */

import React from 'react'
import type { FeatureModule } from '../application/feature-types.ts'
import { totalCounts } from '../domain/status-rollup.ts'
import { StatusIcon } from '../ui/icons.tsx'
import { StatusWidget } from '../ui/workspace/row-widgets.tsx'

export const indicatorsModule: FeatureModule = {
  id: 'indicators',
  apply(context) {
    const { t, slots, menus, actions } = context
    const offs = [
      slots.register('resting.status', props => <StatusWidget {...props} />),
      menus.add({
        id: 'workspace-view.status',
        order: 60,
        resolve: (target) => {
          const row = context.getRow(target.workspaceId)
          if (row?.status === undefined || totalCounts(row.status.counts) === 0) return []
          return [{
            id: 'details',
            label: t('menu.status'),
            icon: { key: 'workspace-view.status' },
            run: () => actions.openStatus(row.id),
          }]
        },
      }),
      menus.addIcon('workspace-view.status', StatusIcon),
    ]
    return () => { for (const off of offs) off() }
  },
}
