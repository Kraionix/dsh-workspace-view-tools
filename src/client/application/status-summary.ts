/** Session-status copy shared by the dot tooltip and the Workspace hover card. */

import type { StatusState } from '../../shared/types.ts'
import { STATUS_STATES } from '../../shared/types.ts'
import type { Translate } from '../../shared/i18n.ts'

export interface StatusLine {
  readonly state: StatusState
  readonly label: string
}

const LABEL_KEYS: Readonly<Record<StatusState, string>> = {
  warning: 'status.waiting',
  error: 'status.failed',
  done: 'status.unread',
  ongoing: 'status.running',
}

/** One line per non-zero state, in primary-state order. */
export function statusLines(t: Translate, counts: Readonly<Record<StatusState, number>>): readonly StatusLine[] {
  return STATUS_STATES
    .filter(state => counts[state] > 0)
    .map(state => ({ state, label: `${counts[state]} ${t(LABEL_KEYS[state])}` }))
}

/** The same lines joined for the status dot's tooltip and aria-label. */
export function statusSummary(
  t: Translate,
  counts: Readonly<Record<StatusState, number>>,
  subagentCount = 0,
): string {
  return [
    ...statusLines(t, counts).map(line => line.label),
    ...(subagentCount > 0 ? [subagentLine(t, subagentCount).label] : []),
  ].join(' · ')
}

/** Secondary line shown when direct running subagents exist. */
export function subagentLine(t: Translate, count: number): StatusLine {
  return {
    state: 'ongoing',
    label: count === 1 ? t('status.subagentOne') : t('status.subagents', { count }),
  }
}
