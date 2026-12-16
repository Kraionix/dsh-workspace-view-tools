/** Small 16px glyphs used by menus and row buttons. */

import React from 'react'
import { PinIcon } from './stock/pin.tsx'

export function PinMenuIcon(): React.ReactNode { return <PinIcon filled size={16} /> }

/** The settings navigation glyph: a folder outline with one Workspace row (status dot and title bar). */
export function IconWorkspaceViewTools(props: { size?: number }): React.ReactNode {
  const size = props.size ?? 16
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M2.75 6.3c0-.88.72-1.6 1.6-1.6H7.5c.46 0 .9.19 1.2.52l1.28 1.38h5.67c.88 0 1.6.72 1.6 1.6v6.45c0 .88-.72 1.6-1.6 1.6H4.35c-.88 0-1.6-.72-1.6-1.6V6.3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="13.9" cy="11.4" r="1.55" fill="currentColor" />
      <path d="M7.4 11.4h3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/** A 16px stroked disclosure chevron; rotate it with the `open` prop. */
export function ChevronIcon(props: { open: boolean; size?: number }): React.ReactNode {
  const size = props.size ?? 16
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true"
      style={{ transform: props.open ? 'rotate(90deg)' : undefined, transition: 'transform 160ms ease' }}>
      <path d="m6 3.5 4.5 4.5L6 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A 16px downward chevron for select-like controls. */
export function ChevronDownIcon(props: { size?: number }): React.ReactNode {
  const size = props.size ?? 16
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function StatusIcon(): React.ReactNode {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.2" />
      <path d="M8 1.4v2.1M8 12.5v2.1M1.4 8h2.1M12.5 8h2.1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

export function CommentIcon(): React.ReactNode {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.2 3.2h9.6c.7 0 1.2.5 1.2 1.2v5.2c0 .7-.5 1.2-1.2 1.2H7.1l-2.8 2v-2H3.2c-.7 0-1.2-.5-1.2-1.2V4.4c0-.7.5-1.2 1.2-1.2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

export function TagIcon(): React.ReactNode {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.4 7.3V3.6c0-.7.5-1.2 1.2-1.2h3.7c.3 0 .6.1.8.3l5 5c.4.4.4 1.1 0 1.6l-3.6 3.6c-.4.4-1.1.4-1.6 0l-5-5a1.1 1.1 0 0 1-.5-.6Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="5.6" cy="5.6" r=".9" fill="currentColor" />
    </svg>
  )
}

export function PaletteIcon(): React.ReactNode {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="5.4" cy="6.2" r="1" fill="currentColor" />
      <circle cx="10.6" cy="6.2" r="1" fill="currentColor" />
      <circle cx="8" cy="10.2" r="1" fill="currentColor" />
    </svg>
  )
}

export function Swatch(props: { light: string; dark?: string }): React.ReactNode {
  return <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: props.dark ?? props.light }} />
}

export function EmojiGlyph(props: { emoji: string }): React.ReactNode {
  return <span style={{ fontSize: 13, lineHeight: '16px' }}>{props.emoji}</span>
}
