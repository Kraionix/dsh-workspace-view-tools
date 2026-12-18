/** Built-in folder icon glyph renderer. */

import React from 'react'
import { iconDefinition } from '../../shared/icons.ts'

export function FolderIconGlyph(props: { readonly icon: string | undefined; readonly size?: number; readonly className?: string }): React.ReactNode {
  const definition = props.icon === undefined ? undefined : iconDefinition(props.icon)
  if (definition === undefined) return null
  const size = props.size ?? 16
  return (
    <svg
      className={props.className === undefined ? 'wvt-folder-glyph' : 'wvt-folder-glyph ' + props.className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-wvt-icon-glyph={definition.id}
    >
      {definition.paths.map((d, index) => <path key={index} d={d} />)}
    </svg>
  )
}
