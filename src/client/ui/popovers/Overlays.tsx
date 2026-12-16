/** The overlay router: status details (anchored), comment dialog/popover, tag menu. */

import React from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { CommentDisplayMode, PaletteEntry, RowModel, TagEntry } from '../../../shared/types.ts'
import { CommentPopover } from '../CommentPopover.tsx'
import { CommentsDialog } from '../CommentsDialog.tsx'
import { TagMenu } from '../TagMenu.tsx'
import { ColorMenu } from './ColorMenu.tsx'
import { MenuCard } from './MenuCard.tsx'
import { StatusTree } from './StatusTree.tsx'

export type Overlay =
  | { kind: 'status'; workspaceId: string; anchor?: HTMLElement }
  | { kind: 'note'; workspaceId: string; anchor?: HTMLElement; mode?: 'view' | 'edit' }
  | { kind: 'tag'; workspaceId: string; anchor?: HTMLElement }
  | { kind: 'color'; workspaceId: string; anchor?: HTMLElement }

export interface OverlayActions {
  close(): void
  saveNote(workspaceId: string, text: string): void
  deleteNote(workspaceId: string): void
  editNote(workspaceId: string): void
  setTag(workspaceId: string, tagId: string | undefined): void
  setColor(workspaceId: string, colorId: string | undefined): void
  focusWorkspace(id: string): void
  openSession(id: string): void
}

function StatusOverlay(props: {
  overlay: Extract<Overlay, { kind: 'status' }>
  rows: ReadonlyMap<string, RowModel>
  t: Translate
  actions: OverlayActions
}): React.ReactNode {
  const { overlay, rows, t, actions } = props
  const row = rows.get(overlay.workspaceId)
  if (row === undefined) return null
  return (
    <MenuCard
      anchor={overlay.anchor}
      width={340}
      role="dialog"
      ariaLabel={t('status.details')}
      className="wvt-popover-status"
      onClose={actions.close}
    >
      <StatusTree
        root={row}
        rows={rows}
        t={t}
        focusWorkspace={id => { actions.close(); actions.focusWorkspace(id) }}
        openSession={id => { actions.close(); actions.openSession(id) }}
      />
    </MenuCard>
  )
}

export function OverlayLayer(props: {
  overlay: Overlay
  rows: ReadonlyMap<string, RowModel>
  tags: readonly TagEntry[]
  palette: readonly PaletteEntry[]
  markdown: boolean
  commentDisplay: CommentDisplayMode
  t: Translate
  actions: OverlayActions
}): React.ReactNode {
  const { overlay, rows, t, actions } = props
  const row = rows.get(overlay.workspaceId)
  if (row === undefined) return null
  if (overlay.kind === 'note') {
    const editing = overlay.mode === 'edit' || row.note === undefined
    if (!editing && props.commentDisplay === 'popover') {
      return (
        <CommentPopover
          row={row}
          t={t}
          markdown={props.markdown}
          {...(overlay.anchor === undefined ? {} : { anchor: overlay.anchor })}
          onClose={actions.close}
          onEdit={() => { actions.editNote(row.id) }}
          onDelete={() => { actions.deleteNote(row.id); actions.close() }}
        />
      )
    }
    return (
      <CommentsDialog
        row={row}
        t={t}
        markdown={props.markdown}
        initialMode={editing ? 'edit' : 'read'}
        onClose={actions.close}
        onSave={text => actions.saveNote(row.id, text)}
        onDelete={() => actions.deleteNote(row.id)}
      />
    )
  }
  if (overlay.kind === 'tag') {
    return (
      <MenuCard
        anchor={overlay.anchor}
        gap={4}
        role="menu"
        ariaLabel={t('tag.select')}
        className="wvt-popover-tag"
        onClose={actions.close}
      >
        <TagMenu
          row={row}
          tags={props.tags}
          t={t}
          onClose={actions.close}
          onSave={tagId => actions.setTag(row.id, tagId)}
        />
      </MenuCard>
    )
  }
  if (overlay.kind === 'color') {
    return (
      <MenuCard
        anchor={overlay.anchor}
        gap={4}
        role="menu"
        ariaLabel={t('menu.color')}
        className="wvt-popover-tag"
        onClose={actions.close}
      >
        <ColorMenu
          row={row}
          palette={props.palette}
          t={t}
          onClose={actions.close}
          onSave={colorId => actions.setColor(row.id, colorId)}
        />
      </MenuCard>
    )
  }
  return <StatusOverlay overlay={overlay} rows={rows} t={t} actions={actions} />
}
