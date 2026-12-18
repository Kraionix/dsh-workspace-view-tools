/** Project stored data plus the tree into renderable rows. */

import type { Preferences, PluginSettings, RowModel, RowProjection, TreeSnapshot, WorkspaceId } from '../../shared/types.ts'
import { projectArchive } from './archive-view.ts'
import { buildGraph } from './graph.ts'
import { projectOrder } from './pin-order.ts'
import { projectStatus } from './status-rollup.ts'
import { viewPolicy } from './view-policy.ts'

export interface RowInput {
  tree: TreeSnapshot
  preferences: Preferences
  settings: PluginSettings
  /** Result of the version gate; false hides every decoration. */
  active: boolean
}

/** Project every Workspace row once per flush. Pure; no DOM and no storage. */
export function projectRows(input: RowInput): RowProjection {
  const { tree, preferences, settings, active } = input
  const graph = buildGraph(tree.workspaces)
  const policy = viewPolicy(tree.view.groupBy)
  const paletteById = new Map(settings.palette.map(entry => [entry.id, entry]))
  const tagById = new Map(settings.tagPalette.map(entry => [entry.id, entry]))
  const iconById = new Map(settings.iconPalette.map(entry => [entry.id, entry]))
  const rows = new Map<WorkspaceId, RowModel>()

  const archive = active && policy.decorate && settings.featureArchiveHiding
    ? projectArchive(tree, graph, policy)
    : { hidden: new Set<WorkspaceId>(), dim: new Set<WorkspaceId>() }
  const order = projectOrder(
    graph,
    preferences.pins,
    active && policy.decorate && settings.featurePins,
    policy,
  )
  const status = active && policy.decorate && settings.featureIndicators
    ? projectStatus(tree, graph, policy, settings.featureSubagentActivity)
    : new Map<WorkspaceId, RowModel['status']>()

  const pinnedSet = new Set(preferences.pins)
  const pinnedAncestorIds = new Set<WorkspaceId>()
  for (const workspace of graph.items) {
    if (!pinnedSet.has(workspace.workspaceId)) continue
    let parent = graph.parentOf.get(workspace.workspaceId)
    while (parent !== undefined) {
      pinnedAncestorIds.add(parent)
      parent = graph.parentOf.get(parent)
    }
  }

  for (const workspace of graph.items) {
    const id = workspace.workspaceId
    const parentId = policy.nest ? graph.parentOf.get(id) : undefined
    const isRoot = parentId === undefined
    const pinned = active && policy.decorate && settings.featurePins && pinnedSet.has(id)
    const colorId = active && policy.decorate && settings.featureFolderColors ? preferences.colors[id] : undefined
    const tagId = active && settings.featureTags ? preferences.tags[id] : undefined
    const iconId = active && policy.decorate && settings.featureFolderIcons ? preferences.icons?.[id] : undefined
    const iconEntry = iconId === undefined ? undefined : iconById.get(iconId)
    const archiveHidden = archive.hidden.has(id)
    const protectedByPin = pinned || (policy.archiveAncestors && pinnedAncestorIds.has(id))
    const hidden = active && policy.decorate ? archiveHidden && !protectedByPin : false
    const dim = active && policy.decorate ? archive.dim.has(id) || (protectedByPin && archiveHidden) : false
    let entry = status.get(id)
    if (active && policy.rootIndicator === 'path-roots' && isRoot && !settings.featureRootIndicator) entry = undefined
    const colorValid = colorId !== undefined && paletteById.has(colorId)
    rows.set(id, {
      id,
      title: workspace.title,
      path: workspace.path,
      depth: policy.nest ? graph.depth.get(id) ?? 0 : 0,
      ...(parentId === undefined ? {} : { parentId }),
      isRoot,
      pinned,
      ...(colorValid ? {
        colorId,
        colorTitle: settings.folderColorTitle,
        iconColor: settings.folderIconColor === true,
      } : {}),
      ...(tagId !== undefined && tagById.has(tagId) ? { tagId } : {}),
      ...(iconId !== undefined && iconEntry !== undefined ? { iconId, iconKey: iconEntry.icon } : {}),
      ...(active && settings.featureComments && preferences.notes[id] !== undefined ? { note: preferences.notes[id] } : {}),
      ...(entry === undefined ? {} : { status: entry }),
      hidden,
      dim,
    })
  }

  return { rows, order, hidden: archive.hidden, dim: archive.dim }
}
