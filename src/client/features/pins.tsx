/** Folder pins: shared resting indicator and hover action plus context-menu entries. */

import React from 'react'
import type { FeatureModule } from '../application/feature-types.ts'
import { PinMenuIcon } from '../ui/icons.tsx'
import { PinActionWidget, PinIndicatorWidget } from '../ui/workspace/row-widgets.tsx'

export const pinsModule: FeatureModule = {
  id: 'pins',
  apply(context) {
    const { t, slots, menus, actions } = context
    const offs = [
      slots.register('resting.pinIndicator', props => <PinIndicatorWidget {...props} />),
      slots.register('action.pin', props => <PinActionWidget {...props} />),
      menus.add({
        id: 'workspace-view.pin',
        order: 50,
        resolve: (target) => {
          const row = context.getRow(target.workspaceId)
          if (row === undefined) return []
          const label = row.pinned ? t('menu.unpin') : t('menu.pin')
          return [{
            id: 'toggle',
            label,
            icon: { key: 'workspace-view.pin' },
            run: () => actions.togglePin(row.id),
          }]
        },
      }),
      menus.addIcon('workspace-view.pin', PinMenuIcon),
    ]
    return () => { for (const off of offs) off() }
  },
}
