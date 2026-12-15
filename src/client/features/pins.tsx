/** Folder pins: hover button at the far right and a static indicator at rest. */

import React from 'react'
import type { FeatureModule } from '../application/feature-types.ts'
import { PinIcon } from '../ui/stock/pin.tsx'
import { Tooltip } from '../ui/stock/Tooltip.tsx'
import { PinMenuIcon } from '../ui/icons.tsx'

export const pinsModule: FeatureModule = {
  id: 'pins',
  apply(context) {
    const { t, slots, menus, actions } = context
    const offs = [
      slots.register('resting.pinIndicator', ({ row }) => {
        if (!row.pinned) return null
        return (
          <span data-wvt-slot="pinIndicator" data-wvt-anchor="pinIndicator" className="wvt-pin-indicator">
            <PinIcon filled />
          </span>
        )
      }),
      slots.register('action.pin', ({ row }) => {
        const label = row.pinned ? t('menu.unpin') : t('menu.pin')
        return (
          <Tooltip label={label}>
            <button
              type="button"
              className="wvt-icon-button wvt-pin-action"
              data-wvt-anchor="pin"
              aria-label={label}
              aria-pressed={row.pinned}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                actions.togglePin(row.id)
              }}
            >
              <PinIcon filled={row.pinned} />
            </button>
          </Tooltip>
        )
      }),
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
