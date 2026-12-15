/** The only place that interprets the native sidebar group mode. */

import type { ViewMode } from '../../shared/types.ts'

export interface ViewPolicy {
  readonly mode: ViewMode
  /** Whether Workspace rows exist and may be decorated. */
  readonly decorate: boolean
  /** Whether the native view nests child Workspaces. */
  readonly nest: boolean
  /** Whether child status rolls into the parent. */
  readonly aggregate: boolean
  /** Whether the status details popover builds a nested tree. */
  readonly statusTree: boolean
  /** Whether a hidden fully archived ancestor stays visible for an active descendant. */
  readonly archiveAncestors: boolean
  readonly pinScope: 'none' | 'siblings' | 'global'
  readonly rootIndicator: 'none' | 'path-roots' | 'all'
}

const TREE: ViewPolicy = Object.freeze({
  mode: 'tree', decorate: true, nest: true, aggregate: true, statusTree: true,
  archiveAncestors: true, pinScope: 'siblings', rootIndicator: 'path-roots',
})

const LIST: ViewPolicy = Object.freeze({
  mode: 'list', decorate: true, nest: false, aggregate: false, statusTree: false,
  archiveAncestors: false, pinScope: 'global', rootIndicator: 'all',
})

const FLAT: ViewPolicy = Object.freeze({
  mode: 'flat', decorate: false, nest: false, aggregate: false, statusTree: false,
  archiveAncestors: false, pinScope: 'none', rootIndicator: 'none',
})

export function viewPolicy(groupBy: 'workspace' | 'workspace-tree' | 'flat'): ViewPolicy {
  if (groupBy === 'workspace-tree') return TREE
  if (groupBy === 'flat') return FLAT
  return LIST
}
