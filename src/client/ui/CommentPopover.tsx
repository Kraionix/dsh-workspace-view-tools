/** Compact read-only comment popover anchored to the row comment control. */

import React from 'react'
import type { Translate } from '../../shared/i18n.ts'
import type { RowModel } from '../../shared/types.ts'
import type { LayoutPort } from '../ports/layout-port.ts'
import { CommentCard } from './CommentCard.tsx'
import { MenuCard } from './popovers/MenuCard.tsx'

export interface CommentPopoverProps {
  readonly row: RowModel
  readonly t: Translate
  readonly markdown: boolean
  readonly anchor?: import('./overlay/anchor.ts').AnchorInput
  readonly layout?: Pick<LayoutPort, 'read' | 'write'>
  readonly contextEdit?: boolean
  readonly draggable?: boolean
  onClose(): void
  onEdit(): void
  onDelete(): boolean | void | Promise<boolean | void>
  onDownload?(): void
}

export function CommentPopover(props: CommentPopoverProps): React.ReactNode {
  const { row, t, markdown, anchor, layout, onClose, onEdit, onDelete } = props
  return (
    <MenuCard
      anchor={anchor}
      gap={6}
      role="dialog"
      ariaLabel={t('note.title')}
      className="wvt-popover-comment"
      draggable={props.draggable !== false}
      resizable
      surfaceId="comment-popover"
      {...(layout === undefined ? {} : { layout })}
      defaultSize={{ width: 340, height: 280 }}
      minWidth={240}
      minHeight={180}
      resizeLabel={t('common.resize')}
      onClose={onClose}
    >
      <CommentCard
        row={row}
        t={t}
        markdown={markdown}
        variant="popover"
        contextEdit={props.contextEdit === true}
        draggable={props.draggable !== false}
        onEdit={onEdit}
        onDelete={onDelete}
        {...(props.onDownload === undefined ? {} : { onDownload: props.onDownload })}
        onClose={onClose}
      />
    </MenuCard>
  )
}
