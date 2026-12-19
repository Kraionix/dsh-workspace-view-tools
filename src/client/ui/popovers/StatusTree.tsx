/** The status-details tree with keyboard navigation, Workspace and Session focus, and subagent groups. */

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { LIMITS } from '../../../shared/defaults.ts'
import type { Translate } from '../../../shared/i18n.ts'
import type { RowModel, StatusCollapseMode, StatusState, TreeSnapshot } from '../../../shared/types.ts'
import { buildStatusTree, flattenStatusTree, type StatusTreeRow } from '../../domain/status-tree.ts'
import { StateDot } from '../stock/StateDot.tsx'
import { ChevronIcon } from '../icons.tsx'

const STATE_KEYS: Record<StatusState, string> = {
  warning: 'status.waiting',
  error: 'status.failed',
  done: 'status.unread',
  ongoing: 'status.running',
}

function countSummary(t: Translate, counts: Record<StatusState, number>): string {
  return (['warning', 'error', 'done', 'ongoing'] as const)
    .filter(state => counts[state] > 0)
    .map(state => `${counts[state]} ${t(STATE_KEYS[state])}`)
    .join(' · ')
}

function subagentText(t: Translate, count: number): string {
  return count === 1 ? t('status.subagentOne') : t('status.subagents', { count })
}

export interface StatusTreeProps {
  root: RowModel
  rows: ReadonlyMap<string, RowModel>
  tree?: TreeSnapshot
  collapse?: StatusCollapseMode
  includeSubagents?: boolean
  /** Preview cards are inert snapshots and never take focus. */
  preview?: boolean
  /** Whether the title and summary expose the drag handle. */
  draggable?: boolean
  t: Translate
  focusWorkspace(workspaceId: string): void
  openSession(sessionId: string): void
}

export function StatusTree(props: StatusTreeProps): React.ReactNode {
  const { root, rows, t, tree } = props
  const collapse = props.collapse ?? 'subagents'
  const includeSubagents = props.includeSubagents === true
  const detailTree = useMemo(
    () => buildStatusTree(
      root.id,
      rows,
      tree === undefined ? undefined : { tree, includeSubagents },
    ),
    [root.id, rows, tree, includeSubagents],
  )
  const [overrides, setOverrides] = useState<ReadonlyMap<string, boolean>>(() => new Map())
  useEffect(() => {
    // A new collapse mode (or root) restarts from its defaults; manual toggles are per-instance.
    setOverrides(new Map())
  }, [collapse, root.id])
  const visible = useMemo(
    () => (detailTree === undefined ? [] : flattenStatusTree(detailTree, overrides, 0, collapse)).slice(0, LIMITS.statusRows),
    [detailTree, overrides, collapse],
  )
  const [active, setActive] = useState(0)
  const container = useRef<HTMLDivElement>(null)
  const entry = root.status
  const summary = entry === undefined
    ? ''
    : [countSummary(t, { ...entry.counts }), entry.subagentCount > 0 ? subagentText(t, entry.subagentCount) : '']
      .filter(part => part !== '')
      .join(' · ')

  useEffect(() => {
    if (active >= visible.length && visible.length > 0) setActive(visible.length - 1)
  }, [active, visible.length])

  useEffect(() => {
    if (props.preview === true) return
    const first = container.current?.querySelector<HTMLElement>('[role="treeitem"]')
    first?.focus()
  }, [props.preview])

  if (detailTree === undefined) return null

  const focusRow = (index: number): void => {
    const clamped = Math.max(0, Math.min(visible.length - 1, index))
    setActive(clamped)
    requestAnimationFrame(() => {
      container.current?.querySelectorAll<HTMLElement>('[role="treeitem"]')[clamped]?.focus()
    })
  }

  const toggle = (row: StatusTreeRow, open: boolean): void => {
    if (!row.hasChildren) return
    setOverrides(current => new Map(current).set(row.key, open))
  }

  const activate = (row: StatusTreeRow): void => {
    if (row.kind === 'workspace') props.focusWorkspace(row.id)
    else props.openSession(row.id)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    const row = visible[active]
    if (row === undefined) return
    if (event.key === 'ArrowDown') { event.preventDefault(); focusRow(active + 1) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); focusRow(active - 1) }
    else if (event.key === 'Home') { event.preventDefault(); focusRow(0) }
    else if (event.key === 'End') { event.preventDefault(); focusRow(visible.length - 1) }
    else if (event.key === 'ArrowRight') {
      event.preventDefault()
      if (row.hasChildren && !row.expanded) toggle(row, true)
      else focusRow(active + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      if (row.hasChildren && row.expanded) toggle(row, false)
      else {
        for (let index = active - 1; index >= 0; index -= 1) {
          const candidate = visible[index]
          if (candidate !== undefined && candidate.depth < row.depth) { focusRow(index); break }
        }
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      activate(row)
    }
  }

  return (
    <>
      <div className="wvt-popover-title" data-wvt-drag-handle={props.preview === true || props.draggable === false ? undefined : ''}>{root.title}</div>
      <div className="wvt-popover-summary" data-wvt-drag-handle={props.preview === true || props.draggable === false ? undefined : ''}>{summary === '' ? t('status.empty') : summary}</div>
      <div className="wvt-tree" role="tree" aria-label={t('status.details')} ref={container} onKeyDown={onKeyDown}>
        {visible.map((row, index) => {
          const selected = index === active
          const childCount = row.kind === 'session'
            ? row.session?.subagentCount ?? 0
            : row.kind === 'subagent'
              ? row.subagent?.runningChildren ?? 0
              : 0
          const meta = row.kind === 'workspace'
            ? countSummary(t, { ...(row.counts ?? { warning: 0, error: 0, done: 0, ongoing: 0 }) })
            : [row.state === undefined ? t('status.idle') : t(STATE_KEYS[row.state]), childCount > 0 ? subagentText(t, childCount) : '']
              .filter(part => part !== '')
              .join(' · ')
          const expandLabel = row.kind === 'workspace'
            ? (row.expanded ? t('status.collapse') : t('status.expand'))
            : (row.expanded ? t('status.collapseChildren') : t('status.expandChildren'))
          return (
            <div
              key={row.key}
              role="treeitem"
              aria-level={row.depth + 1}
              {...(row.hasChildren ? { 'aria-expanded': row.expanded } : {})}
              aria-selected={selected}
              tabIndex={props.preview === true ? -1 : selected ? 0 : -1}
              className={`wvt-tree-row ${row.kind} ${selected ? 'active' : ''}`}
              style={{ paddingLeft: 6 + row.depth * 16 }}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                setActive(index)
                activate(row)
              }}
              onFocus={() => setActive(index)}
            >
              {row.hasChildren ? (
                <button
                  type="button"
                  className="wvt-tree-chevron"
                  tabIndex={-1}
                  aria-label={expandLabel}
                  onClick={(event) => { event.preventDefault(); event.stopPropagation(); toggle(row, !row.expanded) }}
                >
                  <ChevronIcon open={row.expanded} size={14} />
                </button>
              ) : <span className="wvt-tree-chevron" aria-hidden="true" />}
              {row.state === undefined
                ? <span className="wvt-tree-idle" aria-hidden="true" />
                : <StateDot state={row.state} size={row.state === 'ongoing' ? 14 : 10} />}
              <span className="wvt-tree-title">{row.title}</span>
              <span className="wvt-tree-meta">{meta}</span>
            </div>
          )
        })}
      </div>
      <div className="wvt-tree-hint">{t('status.hint')}</div>
    </>
  )
}
