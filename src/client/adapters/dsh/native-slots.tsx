/** Native DSH Workspace-row and shell-overlay slots. */

import React, { useSyncExternalStore, type ReactNode } from 'react'
import type { ClientContext } from '../../context.ts'
import type { RowModel } from '../../../shared/types.ts'
import { ROW_ID } from '../../../shared/identity.ts'

/** Lazy read access to the runtime projection behind the native slot components. */
export interface NativeSlotSource {
  readonly subscribe: (listener: () => void) => () => void
  readonly revision: () => number
  readonly getRow: (workspaceId: string) => RowModel | undefined
  readonly renderTrailing: (row: RowModel) => ReactNode
  readonly renderActions: (row: RowModel) => ReactNode
  readonly renderHover: (row: RowModel) => ReactNode
  readonly renderOverlay: () => ReactNode
  readonly getStyles: () => string
  readonly onSlotRegistered: (slotName: string) => void
}

function createComponents(source: NativeSlotSource) {
  function useRevision(): void {
    useSyncExternalStore(source.subscribe, source.revision)
  }

  function WorkspaceRowTrailing({ workspaceId }: { workspaceId?: string }): ReactNode {
    useRevision()
    const row = workspaceId === undefined ? undefined : source.getRow(workspaceId)
    return row === undefined ? null : source.renderTrailing(row)
  }

  function WorkspaceRowActions({ workspaceId }: { workspaceId?: string }): ReactNode {
    useRevision()
    const row = workspaceId === undefined ? undefined : source.getRow(workspaceId)
    return row === undefined ? null : source.renderActions(row)
  }

  function WorkspaceRowHover({ workspaceId }: { workspaceId?: string }): ReactNode {
    useRevision()
    const row = workspaceId === undefined ? undefined : source.getRow(workspaceId)
    return row === undefined ? null : source.renderHover(row)
  }

  function ShellOverlay(): ReactNode {
    useRevision()
    return (
      <>
        <style data-wvt-style="" dangerouslySetInnerHTML={{ __html: source.getStyles() }} />
        {source.renderOverlay()}
      </>
    )
  }

  return { WorkspaceRowTrailing, WorkspaceRowActions, WorkspaceRowHover, ShellOverlay }
}

const ROW_SLOTS = [
  ['sidebar.workspaces.workspace.row.trailing', 'trailing'],
  ['sidebar.workspaces.workspace.row.action', 'action'],
  ['sidebar.workspaces.workspace.row.hover', 'hover'],
] as const

/** Register the plugin's three native Workspace-row entries and one overlay host. */
export function registerNativeSlots(ctx: ClientContext, source: NativeSlotSource): void {
  const components = createComponents(source)
  const componentFor = {
    trailing: components.WorkspaceRowTrailing,
    action: components.WorkspaceRowActions,
    hover: components.WorkspaceRowHover,
  } as const
  for (const [slotName, key] of ROW_SLOTS) {
    ctx.effect(() => ctx.slots.inject(slotName, () => {
      source.onSlotRegistered(slotName)
      return ctx.slots.register({
        name: slotName,
        id: `${ROW_ID}.${key}`,
        order: 100,
      }, componentFor[key] as never)
    }), `wvt: ${slotName}`)
  }
  ctx.effect(() => ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: `${ROW_ID}.overlay`,
    order: 100,
  }, components.ShellOverlay as never)), 'wvt: shell.overlay')
}
