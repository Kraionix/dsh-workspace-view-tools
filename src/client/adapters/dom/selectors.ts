/** Every shipped-DOM selector the plugin depends on lives here. */

export const TREE_SELECTOR = '[role="tree"]'
export const ROW_KEY_PREFIX = 'workspace:'
export const ROW_SELECTOR = '[data-row-key^="workspace:"][role="treeitem"]'
export const ROW_ACTIONS_SELECTOR = '[class*="rowActions"]'
export const FOLDER_SLOT_SELECTOR = ':scope > span[class*="slot"][class*="folder"]'
export const SECTION_SELECTOR = '[class*="groupSection"]'
export const HOVER_CONTENT_SELECTOR = '[class*="hoverContent"]'
export const HOVER_ANCHOR_SELECTOR = 'span[style*="anchor-name"]'

export interface SurfaceContract {
  readonly tree: HTMLElement
  readonly rows: number
}

export type SurfaceProbe =
  | { readonly ok: true; readonly contract: SurfaceContract }
  | { readonly ok: false; readonly ready: boolean; readonly reason: string }

/**
 * Verify the shipped row contract once per mount. A tree without rows is
 * "not ready" rather than a contract failure, because DSH paints rows after
 * the stores become ready.
 */
export function probeSurfaceContract(root: ParentNode = document, options: { requireFolderSlot?: boolean } = {}): SurfaceProbe {
  const candidate = root instanceof HTMLElement && root.matches(TREE_SELECTOR) ? root : root.querySelector(TREE_SELECTOR)
  const tree = candidate
  if (!(tree instanceof HTMLElement)) return { ok: false, ready: false, reason: 'workspace tree is absent' }
  const rows = [...tree.querySelectorAll(ROW_SELECTOR)]
  if (rows.length === 0) return { ok: false, ready: false, reason: 'workspace rows are not painted yet' }
  for (const row of rows) {
    if (rowActionsOf(row) === undefined || row.querySelectorAll(`:scope > ${ROW_ACTIONS_SELECTOR}`).length !== 1) {
      return { ok: false, ready: true, reason: 'workspace row has no single direct rowActions child' }
    }
    if (row.closest(SECTION_SELECTOR) === null) {
      return { ok: false, ready: true, reason: 'workspace row is not inside a groupSection' }
    }
    if (options.requireFolderSlot === true && folderSlotOf(row) === undefined) {
      return { ok: false, ready: true, reason: 'workspace row has no folder slot' }
    }
  }
  return { ok: true, contract: { tree, rows: rows.length } }
}

/** The shipped folder glyph slot: a direct child span carrying slot and folder classes. */
export function folderSlotOf(row: Element): HTMLElement | undefined {
  const folder = row.querySelector(FOLDER_SLOT_SELECTOR)
  return folder instanceof HTMLElement ? folder : undefined
}

export function workspaceIdOf(row: Element): string | undefined {
  const key = row.getAttribute('data-row-key')
  if (key === null || !key.startsWith(ROW_KEY_PREFIX)) return undefined
  const id = key.slice(ROW_KEY_PREFIX.length)
  return id === '' ? undefined : id
}

export function rowActionsOf(row: Element): HTMLElement | undefined {
  const actions = row.querySelector(`:scope > ${ROW_ACTIONS_SELECTOR}`)
  return actions instanceof HTMLElement ? actions : undefined
}

export function sectionOf(row: Element): HTMLElement | undefined {
  const section = row.closest(SECTION_SELECTOR) ?? row.parentElement
  return section instanceof HTMLElement ? section : undefined
}

/** Find the injected comment control inside a Workspace row for menu-opened overlays. */
export function commentAnchorOf(workspaceId: string, root: ParentNode = document): HTMLElement | undefined {
  for (const anchor of root.querySelectorAll<HTMLElement>('[data-wvt-anchor="comment"]')) {
    const row = anchor.closest<HTMLElement>('[data-row-key]')
    if (row?.getAttribute('data-row-key') === ROW_KEY_PREFIX + workspaceId) return anchor
  }
  return undefined
}
