/** Session-status rollup: the stock dot and a details popover. */

import React from 'react'
import type { FeatureModule } from '../application/feature-types.ts'
import { statusSummary } from '../application/status-summary.ts'
import { primaryState, totalCounts } from '../domain/status-rollup.ts'
import { StateDot } from '../ui/stock/StateDot.tsx'
import { Tooltip } from '../ui/stock/Tooltip.tsx'
import { StatusIcon } from '../ui/icons.tsx'

export const indicatorsModule: FeatureModule = {
  id: 'indicators',
  apply(context) {
    const { t, slots, menus, actions } = context
    const offs = [
      slots.register('resting.status', ({ row }) => {
        const entry = row.status
        if (entry === undefined) return null
        const state = primaryState(entry.counts)
        if (state === undefined) return null
        const description = t('row.status', { summary: statusSummary(t, entry.counts, entry.subagentCount) })
        return (
          <Tooltip label={description}>
            <button
              type="button"
              className="wvt-status"
              data-wvt-slot="status"
              data-wvt-anchor="status"
              data-state={state}
              aria-label={description}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                actions.openStatus(row.id, event.currentTarget)
              }}
            >
              <StateDot state={state} />
            </button>
          </Tooltip>
        )
      }),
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
