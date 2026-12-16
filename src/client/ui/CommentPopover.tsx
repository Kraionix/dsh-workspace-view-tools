/** Compact read-only comment popover anchored to the row comment control. */

import React from 'react'
import type { Translate } from '../../shared/i18n.ts'
import type { RowModel } from '../../shared/types.ts'
import { CommentCard } from './CommentCard.tsx'
import { MenuCard } from './popovers/MenuCard.tsx'

export interface CommentPopoverProps {
  readonly row: RowModel
  readonly t: Translate
  readonly markdown: boolean
  readonly anchor?: HTMLElement
  onClose(): void
  onEdit(): void
  onDelete(): void
}

export function CommentPopover(props: CommentPopoverProps): React.ReactNode {
  const { row, t, markdown, anchor, onClose, onEdit, onDelete } = props
  return (
    <MenuCard
      anchor={anchor}
      gap={6}
      role="dialog"
      ariaLabel={t('note.title')}
      className="wvt-popover-comment"
      onClose={onClose}
    >
      <CommentCard
        row={row}
        t={t}
        markdown={markdown}
        variant="popover"
        onEdit={onEdit}
        onDelete={onDelete}
        onClose={onClose}
      />
    </MenuCard>
  )
}
