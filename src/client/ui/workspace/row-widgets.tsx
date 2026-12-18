/** Presentational row widgets shared by production hosts and the canonical preview. */

import React from 'react'
import type { PluginSettings, RowModel } from '../../../shared/types.ts'
import type { Translate } from '../../../shared/i18n.ts'
import type { FeatureActions } from '../../application/actions.ts'
import { statusSummary } from '../../application/status-summary.ts'
import { primaryState } from '../../domain/status-rollup.ts'
import { StateDot } from '../stock/StateDot.tsx'
import { Tooltip } from '../stock/Tooltip.tsx'
import { PinIcon } from '../stock/pin.tsx'
import { CommentIcon } from '../icons.tsx'
import { tagLabel } from '../../application/default-labels.ts'

export interface RowWidgetProps {
  readonly row: RowModel
  readonly settings: PluginSettings
  readonly t: Translate
  readonly actions: FeatureActions
}

export function StatusWidget(props: RowWidgetProps): React.ReactNode {
  const { row, settings, t, actions } = props
  if (!settings.featureIndicators) return null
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
        onContextMenu={(event) => {
          event.preventDefault()
          event.stopPropagation()
          actions.editNote(row.id, event.currentTarget)
        }}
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
}

export function TagWidget(props: RowWidgetProps): React.ReactNode {
  const { row, settings, t, actions } = props
  if (!settings.featureTags) return null
  const tag = row.tagId === undefined ? undefined : settings.tagPalette.find(entry => entry.id === row.tagId)
  if (tag === undefined) return null
  const description = t('row.tagChange', { label: tagLabel(tag, t) })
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
}

export function CommentWidget(props: RowWidgetProps): React.ReactNode {
  const { row, settings, t, actions } = props
  if (!settings.featureComments) return null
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
        onContextMenu={settings.commentRightClickEdit === false ? undefined : (event) => {
          event.preventDefault()
          event.stopPropagation()
          actions.editNote(row.id, event.currentTarget)
        }}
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
}

export function PinIndicatorWidget(props: RowWidgetProps): React.ReactNode {
  const { row, settings } = props
  if (!settings.featurePins || !row.pinned) return null
  return (
    <span data-wvt-slot="pinIndicator" data-wvt-anchor="pinIndicator" className="wvt-pin-indicator">
      <PinIcon filled />
    </span>
  )
}

export function PinActionWidget(props: RowWidgetProps): React.ReactNode {
  const { row, settings, t, actions } = props
  if (!settings.featurePins) return null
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
}

/** Fixed production layout order shared by preview rows. */
export function RowRestingWidgets(props: RowWidgetProps): React.ReactNode {
  return (
    <>
      <StatusWidget {...props} />
      <TagWidget {...props} />
      <CommentWidget {...props} />
      <PinIndicatorWidget {...props} />
    </>
  )
}

export function RowActionWidgets(props: RowWidgetProps): React.ReactNode {
  return <PinActionWidget {...props} />
}
