/** The overlay router: status details (anchored or dialog), comment dialog/popover, tag menu. */

import React, { useMemo, useState } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type {
  CommentDisplayMode, IconEntry, OverlayMovementMode, PaletteEntry, RowModel, StatusCollapseMode, StatusDisplayMode, TagEntry, TreeSnapshot,
} from '../../../shared/types.ts'
import { buildStatusTree, collectUnreadSessionIds } from '../../domain/status-tree.ts'
import type { LayoutPort } from '../../ports/layout-port.ts'
import type { AnchorInput } from '../overlay/anchor.ts'
import { CommentPopover } from '../CommentPopover.tsx'
import { CommentsDialog } from '../CommentsDialog.tsx'
import { TagMenu } from '../TagMenu.tsx'
import { IconMenu } from '../IconMenu.tsx'
import { Button } from '../stock/Button.tsx'
import { ColorMenu } from './ColorMenu.tsx'
import { MenuCard } from './MenuCard.tsx'
import { StatusTree } from './StatusTree.tsx'
import { DialogShell } from '../DialogShell.tsx'

export type Overlay =
  | { kind: 'status'; workspaceId: string; anchor?: AnchorInput }
  | { kind: 'note'; workspaceId: string; anchor?: AnchorInput; mode?: 'view' | 'edit' }
  | { kind: 'tag'; workspaceId: string; anchor?: AnchorInput }
  | { kind: 'color'; workspaceId: string; anchor?: AnchorInput }
  | { kind: 'icon'; workspaceId: string; anchor?: AnchorInput }

export interface OverlayActions {
  close(): void
  saveNote(workspaceId: string, text: string): void | Promise<boolean>
  deleteNote(workspaceId: string): void | Promise<boolean>
  editNote(workspaceId: string): void
  downloadNote(workspaceId: string): void
  setTag(workspaceId: string, tagId: string | undefined): void | Promise<boolean>
  setColor(workspaceId: string, colorId: string | undefined): void | Promise<boolean>
  setIcon(workspaceId: string, iconId: string | undefined): void | Promise<boolean>
  focusWorkspace(id: string): void
  openSession(id: string): void
  markRead(sessionId: string): Promise<void>
}

interface StatusDetailsProps {
  readonly overlay: Extract<Overlay, { kind: 'status' }>
  readonly rows: ReadonlyMap<string, RowModel>
  readonly tree?: TreeSnapshot
  readonly display: StatusDisplayMode
  readonly collapse: StatusCollapseMode
  readonly includeSubagents: boolean
  readonly t: Translate
  readonly actions: OverlayActions
  readonly layout?: Pick<LayoutPort, 'read' | 'write'>
  readonly draggable: boolean
}

function StatusDetailsBody(props: {
  readonly root: RowModel
  readonly rows: ReadonlyMap<string, RowModel>
  readonly tree?: TreeSnapshot
  readonly collapse: StatusCollapseMode
  readonly includeSubagents: boolean
  readonly t: Translate
  readonly actions: OverlayActions
  readonly draggable: boolean
}): React.ReactNode {
  const { root, rows, tree, collapse, includeSubagents, t, actions } = props
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const details = useMemo(
    () => buildStatusTree(root.id, rows, tree === undefined ? undefined : { tree, includeSubagents }),
    [root.id, rows, tree, includeSubagents],
  )
  const unread = useMemo(
    () => (details === undefined || tree === undefined
      ? []
      : collectUnreadSessionIds(details, tree.statuses, tree.archivedSessionIds)),
    [details, tree],
  )
  const markAll = async (): Promise<void> => {
    if (busy || unread.length === 0) return
    setBusy(true)
    setFailed(false)
    const results = await Promise.allSettled(unread.map(id => actions.markRead(id)))
    if (results.some(result => result.status === 'rejected')) setFailed(true)
    setBusy(false)
  }
  return (
    <>
      <StatusTree
        root={root}
        rows={rows}
        {...(tree === undefined ? {} : { tree })}
        collapse={collapse}
        includeSubagents={includeSubagents}
        draggable={props.draggable}
        t={t}
        focusWorkspace={id => { actions.close(); actions.focusWorkspace(id) }}
        openSession={id => { actions.close(); actions.openSession(id) }}
      />
      <div className="wvt-status-actions">
        <Button
          variant="outline"
          size="sm"
          disabled={busy || unread.length === 0}
          onClick={() => { void markAll() }}
        >
          {busy
            ? t('status.markingRead')
            : t('status.markAllReadWithCount', { count: unread.length })}
        </Button>
        {failed ? <span className="wvt-status-error" role="status">{t('status.markReadFailed')}</span> : null}
      </div>
    </>
  )
}

function StatusOverlay(props: StatusDetailsProps): React.ReactNode {
  const { overlay, rows, tree, display, collapse, includeSubagents, t, actions, layout, draggable } = props
  const row = rows.get(overlay.workspaceId)
  if (row === undefined) return null
  const body = (
    <StatusDetailsBody
      root={row}
      rows={rows}
      {...(tree === undefined ? {} : { tree })}
      collapse={collapse}
      includeSubagents={includeSubagents}
      t={t}
      actions={actions}
      draggable={draggable}
    />
  )
  if (display === 'dialog') {
    return (
      <DialogShell
        title={t('status.details')}
        closeLabel={t('common.close')}
        onClose={actions.close}
        className="wvt-status-dialog"
        draggable={draggable}
        resizable
        surfaceId="status-dialog"
        {...(layout === undefined ? {} : { layout })}
        defaultSize={{ width: 480, height: 520 }}
        minWidth={320}
        minHeight={260}
        resizeLabel={t('common.resize')}
      >
        {body}
      </DialogShell>
    )
  }
  return (
    <MenuCard
      anchor={overlay.anchor}
      role="dialog"
      ariaLabel={t('status.details')}
      className="wvt-popover-status"
      draggable={draggable}
      resizable
      surfaceId="status-popover"
      {...(layout === undefined ? {} : { layout })}
      defaultSize={{ width: 360, height: 420 }}
      minWidth={260}
      minHeight={220}
      resizeLabel={t('common.resize')}
      onClose={actions.close}
    >
      {body}
    </MenuCard>
  )
}

export function OverlayLayer(props: {
  overlay: Overlay
  rows: ReadonlyMap<string, RowModel>
  tags: readonly TagEntry[]
  palette: readonly PaletteEntry[]
  icons?: readonly IconEntry[]
  markdown: boolean
  commentDisplay: CommentDisplayMode
  commentMaxChars: number
  syntaxHighlight?: boolean
  commentRightClickEdit?: boolean
  statusDisplay: StatusDisplayMode
  statusCollapse: StatusCollapseMode
  popoverMovement?: OverlayMovementMode
  includeSubagents: boolean
  tree?: TreeSnapshot
  layout?: Pick<LayoutPort, 'read' | 'write'>
  t: Translate
  actions: OverlayActions
}): React.ReactNode {
  const { overlay, rows, t, actions } = props
  const draggable = props.popoverMovement !== 'fixed'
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
          {...(props.layout === undefined ? {} : { layout: props.layout })}
          onClose={actions.close}
          onEdit={() => { actions.editNote(row.id) }}
          onDelete={async () => {
            const result = await actions.deleteNote(row.id)
            if (result === false) return false
            actions.close()
            return true
          }}
          onDownload={() => { actions.downloadNote(row.id) }}
          contextEdit={props.commentRightClickEdit ?? true}
          draggable={draggable}
        />
      )
    }
    return (
      <CommentsDialog
        row={row}
        t={t}
        markdown={props.markdown}
        maxChars={props.commentMaxChars}
        syntaxHighlight={props.syntaxHighlight ?? true}
        initialMode={editing ? 'edit' : 'read'}
        {...(props.layout === undefined ? {} : { layout: props.layout })}
        onClose={actions.close}
        onSave={text => actions.saveNote(row.id, text)}
        onDelete={() => actions.deleteNote(row.id)}
        onDownload={() => { actions.downloadNote(row.id) }}
        draggable={draggable}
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
        draggable={draggable}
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
        draggable={draggable}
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
  if (overlay.kind === 'icon') {
    return (
      <MenuCard
        anchor={overlay.anchor}
        gap={4}
        role="menu"
        ariaLabel={t('icon.select')}
        className="wvt-popover-tag"
        draggable={draggable}
        onClose={actions.close}
      >
        <IconMenu
          row={row}
          icons={props.icons ?? []}
          t={t}
          onClose={actions.close}
          onSave={iconId => actions.setIcon(row.id, iconId)}
        />
      </MenuCard>
    )
  }
  return (
    <StatusOverlay
      overlay={overlay}
      rows={rows}
      {...(props.tree === undefined ? {} : { tree: props.tree })}
      display={props.statusDisplay}
      collapse={props.statusCollapse}
      includeSubagents={props.includeSubagents}
      t={t}
      actions={actions}
      {...(props.layout === undefined ? {} : { layout: props.layout })}
      draggable={draggable}
    />
  )
}
