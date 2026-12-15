/** Workspace parent graph derived from registered folder paths. */

import type { WorkspaceId, WorkspaceRecord } from '../../shared/types.ts'

export interface WorkspaceGraph {
  readonly items: readonly WorkspaceRecord[]
  readonly byId: ReadonlyMap<WorkspaceId, WorkspaceRecord>
  readonly parentOf: ReadonlyMap<WorkspaceId, WorkspaceId | undefined>
  readonly children: ReadonlyMap<WorkspaceId | undefined, readonly WorkspaceRecord[]>
  readonly depth: ReadonlyMap<WorkspaceId, number>
  readonly roots: readonly WorkspaceRecord[]
}

/** Normalize a registered path so containment tests are separator-agnostic. */
export function folderPath(path: string): string {
  if (typeof path !== 'string') return ''
  const windows = /^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\')
  return (windows ? path.replaceAll('\\', '/') : path).replace(/\/+$/, '')
}

/** Whether `path` is a strict descendant of `root`. */
export function isUnder(path: string, root: string): boolean {
  const child = folderPath(path)
  const base = folderPath(root)
  return child !== '' && base !== '' && child !== base && child.startsWith(`${base}/`)
}

/** Build the graph once per snapshot; cycles cannot form because parents are strictly shorter paths. */
export function buildGraph(items: readonly WorkspaceRecord[]): WorkspaceGraph {
  const byId = new Map(items.map(workspace => [workspace.workspaceId, workspace]))
  const parentOf = new Map<WorkspaceId, WorkspaceId | undefined>()
  for (const workspace of items) {
    const child = folderPath(workspace.path)
    let owner: WorkspaceId | undefined
    let ownerLength = -1
    if (child !== '') {
      for (const candidate of items) {
        if (candidate === workspace) continue
        const root = folderPath(candidate.path)
        if (root === '' || root === child || !child.startsWith(`${root}/`)) continue
        if (root.length > ownerLength) {
          ownerLength = root.length
          owner = candidate.workspaceId
        }
      }
    }
    parentOf.set(workspace.workspaceId, owner)
  }
  const children = new Map<WorkspaceId | undefined, WorkspaceRecord[]>()
  for (const workspace of items) {
    const parent = parentOf.get(workspace.workspaceId)
    const list = children.get(parent)
    if (list === undefined) children.set(parent, [workspace])
    else list.push(workspace)
  }
  const depth = new Map<WorkspaceId, number>()
  const depthOf = (workspace: WorkspaceRecord): number => {
    const known = depth.get(workspace.workspaceId)
    if (known !== undefined) return known
    const parent = parentOf.get(workspace.workspaceId)
    const value = parent === undefined ? 0 : (depthOf(byId.get(parent)!) ?? 0) + 1
    depth.set(workspace.workspaceId, value)
    return value
  }
  for (const workspace of items) depthOf(workspace)
  return { items, byId, parentOf, children, depth, roots: children.get(undefined) ?? [] }
}
