/** A small curated emoji grid for the tag editor. */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Translate } from '../../../shared/i18n.ts'

const EMOJI = [
  '🎯', '🧪', '📚', '💡', '🛠', '🎨', '🧩', '🔥',
  '🚧', '🌱', '⭐', '⚙️', '📌', '🧭', '🗂', '✅',
  '🧠', '🔬', '📝', '🚀', '🐛', '🔒', '💬', '☕',
] as const

export function TagEmojiPicker(props: { anchor: HTMLElement; t: Translate; onPick(emoji: string): void; onClose(): void }): React.ReactNode {
  const panel = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ left: 8, top: 8 })

  useLayoutEffect(() => {
    const rect = props.anchor.getBoundingClientRect()
    const width = 280
    const height = panel.current?.offsetHeight ?? 140
    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 8))
    const below = rect.bottom + 6
    const top = below + height > window.innerHeight - 8 ? Math.max(8, rect.top - height - 6) : below
    setPosition({ left, top })
  }, [props.anchor])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape') { event.preventDefault(); props.onClose() } }
    const onPointer = (event: PointerEvent): void => {
      if (panel.current !== null && event.target instanceof Node && !panel.current.contains(event.target) && !props.anchor.contains(event.target)) props.onClose()
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
    }
  }, [props])

  return (
    <div ref={panel} className="wvt-emoji-pop" role="dialog" aria-label={props.t('settings.emoji')} style={{ left: position.left, top: position.top }}>
      {EMOJI.map(emoji => (
        <button
          key={emoji}
          type="button"
          className="wvt-emoji-cell"
          aria-label={emoji}
          onClick={() => { props.onPick(emoji); props.onClose() }}
        >{emoji}</button>
      ))}
    </div>
  )
}
