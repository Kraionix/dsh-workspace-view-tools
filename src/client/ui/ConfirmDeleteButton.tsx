/** Two-step inline confirmation for deleting a comment. */

import React, { useEffect, useRef, useState } from 'react'
import type { Translate } from '../../shared/i18n.ts'
import { Button } from './stock/Button.tsx'

export interface ConfirmDeleteButtonProps {
  readonly t: Translate
  onConfirm(): void | Promise<void | boolean>
  readonly tabIndex?: number
}

export function ConfirmDeleteButton(props: ConfirmDeleteButtonProps): React.ReactNode {
  const { t, onConfirm } = props
  const [confirming, setConfirming] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const deleteRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (confirming) cancelRef.current?.focus()
    else if (restoreFocus.current) {
      restoreFocus.current = false
      deleteRef.current?.focus()
    }
  }, [confirming])

  useEffect(() => {
    if (!confirming) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      restoreFocus.current = true
      setConfirming(false)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [confirming])

  if (!confirming) {
    return (
      <Button
        ref={deleteRef}
        variant="danger"
        size="sm"
        tabIndex={props.tabIndex}
        onClick={() => setConfirming(true)}
      >{t('note.delete')}</Button>
    )
  }
  return (
    <span className="wvt-confirm-delete" role="group" aria-label={t('note.deleteConfirm')}>
      <span className="wvt-confirm-text">{t('note.deleteConfirm')}</span>
      <Button
        ref={cancelRef}
        variant="ghost"
        size="sm"
        tabIndex={props.tabIndex}
        onClick={() => { restoreFocus.current = true; setConfirming(false) }}
      >{t('note.cancel')}</Button>
      <Button
        variant="danger"
        size="sm"
        tabIndex={props.tabIndex}
        onClick={() => { void onConfirm() }}
      >{t('note.delete')}</Button>
    </span>
  )
}
