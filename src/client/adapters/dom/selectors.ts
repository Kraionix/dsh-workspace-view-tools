/** The only selectors for shipped Workspace-row presentation hooks. */

export const ROW_SELECTOR = '[data-row-key^="workspace:"][role="treeitem"]'
export const SECTION_SELECTOR = '[class*="groupSection"]'
export const ROW_KEY_PREFIX = 'workspace:'

export function rowWorkspaceId(row: Element): string | undefined {
  const key = row.getAttribute('data-row-key')
  if (key === null || !key.startsWith(ROW_KEY_PREFIX)) return undefined
  const id = key.slice(ROW_KEY_PREFIX.length)
  return id === '' ? undefined : id
}

export function sectionOf(row: Element): HTMLElement | undefined {
  return row.closest<HTMLElement>(SECTION_SELECTOR) ?? undefined
}
