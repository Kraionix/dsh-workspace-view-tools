/** Curated emoji grid plus free single-emoji input for the tag editor. */

import React, { useEffect, useState } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import { isSingleEmojiGrapheme } from '../../../shared/text.ts'
import { useAnchoredPosition } from '../overlay/useAnchoredPosition.ts'
import type { AnchorInput } from '../overlay/anchor.ts'

const EMOJI = [
  '🎯', '🧪', '📚', '💡', '🛠', '🎨', '🧩', '🔥',
  '🚧', '🌱', '⭐', '⚙️', '📌', '🧭', '🗂', '✅',
  '🧠', '🔬', '📝', '🚀', '🐛', '🔒', '💬', '☕',
  '🏷', '📦', '🔖', '📊', '🗓', '🔔', '💎', '🌟',
] as const

export function TagEmojiPicker(props: { anchor: AnchorInput; t: Translate; draggable?: boolean; onPick(emoji: string): void; onClose(): void }): React.ReactNode {
  const position = useAnchoredPosition({ anchor: props.anchor, placement: 'below-start', gap: 6, width: 300, draggable: props.draggable !== false })
  const [custom, setCustom] = useState('')
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape') { event.preventDefault(); props.onClose() } }
    const anchorElement = position.snapshot?.element
    const onPointer = (event: PointerEvent): void => {
      if (position.ref.current !== null && event.target instanceof Node && !position.ref.current.contains(event.target) && !anchorElement?.contains(event.target)) props.onClose()
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
    }
  }, [props, position.ref, position.snapshot])

  const submitCustom = (): void => {
    const value = custom.trim()
    if (!isSingleEmojiGrapheme(value)) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    props.onPick(value)
    props.onClose()
  }

  return (
    <div
      ref={position.ref}
      className={'wvt-emoji-pop' + (position.dragging ? ' is-dragging' : '')}
      role="dialog"
      aria-label={props.t('settings.emoji')}
      style={position.style}
      data-wvt-drag-handle={props.draggable === false ? undefined : ''}
      onPointerDown={(event) => {
        if (props.draggable === false) return
        if (event.button !== 0) return
        const target = event.target instanceof Element ? event.target : null
        if (target === null || target.closest('button, input, textarea, select') !== null) return
        position.startDrag(event)
      }}
    >
      <div className="wvt-emoji-grid">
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
      <div className="wvt-emoji-custom">
        <input
          className={'wvt-input wvt-emoji-input' + (invalid ? ' invalid' : '')}
          value={custom}
          aria-label={props.t('settings.customEmoji')}
          placeholder={props.t('settings.customEmojiPlaceholder')}
          onChange={(event) => { setCustom(event.target.value); setInvalid(false) }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              submitCustom()
            }
          }}
        />
        <button
          type="button"
          className="wvt-btn wvt-btn-outline wvt-btn-sm"
          onClick={submitCustom}
        >{props.t('settings.emojiUse')}</button>
      </div>
      {invalid ? <div className="wvt-comment-error" role="alert">{props.t('settings.emojiInvalid')}</div> : null}
    </div>
  )
}
