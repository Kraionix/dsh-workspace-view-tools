/** React bindings for the settings preview focus store. */

import React, { createContext, useContext, useEffect, useSyncExternalStore } from 'react'
import type { PreviewFocusStore, PreviewTarget } from '../../application/preview-focus.ts'
import type { FeaturePreviewId } from '../../application/preview-scenarios.ts'

const PreviewFocusContext = createContext<PreviewFocusStore | undefined>(undefined)

export interface PreviewFocusProviderProps {
  readonly store: PreviewFocusStore
  readonly children: React.ReactNode
}

export function PreviewFocusProvider(props: PreviewFocusProviderProps): React.ReactNode {
  return <PreviewFocusContext.Provider value={props.store}>{props.children}</PreviewFocusContext.Provider>
}

export function usePreviewFocusStore(): PreviewFocusStore {
  const store = useContext(PreviewFocusContext)
  if (store === undefined) throw new Error('PreviewFocusStore is missing its provider')
  return store
}

export function usePreviewTarget(): PreviewTarget | null {
  const store = usePreviewFocusStore()
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}

/** Active entry index for one library editor, or undefined when another target owns the preview. */
export function usePreviewIndex(targetId: FeaturePreviewId): number | undefined {
  const store = usePreviewFocusStore()
  return useSyncExternalStore(
    store.subscribe,
    () => {
      const target = store.getSnapshot()
      return target?.id === targetId ? target.itemIndex : undefined
    },
    () => undefined,
  )
}

function usePreviewActive(targetId: FeaturePreviewId): boolean {
  const store = usePreviewFocusStore()
  return useSyncExternalStore(
    store.subscribe,
    () => store.getSnapshot()?.id === targetId,
    () => false,
  )
}

function leavesElement(event: React.FocusEvent<HTMLElement>): boolean {
  const related = event.relatedTarget
  return !(related instanceof Node) || !event.currentTarget.contains(related)
}

export interface PreviewTargetRowProps {
  readonly targetId: FeaturePreviewId
  readonly labelKey: string
  readonly previewable?: boolean
  readonly previewsEnabled?: boolean
  readonly className?: string
  readonly children: React.ReactNode
}

/** Settings row that claims the preview while hovered or keyboard-focused. */
export function PreviewTargetRow(props: PreviewTargetRowProps): React.ReactNode {
  const store = usePreviewFocusStore()
  const active = usePreviewActive(props.targetId)
  const previewable = props.previewable !== false
  const enabled = previewable && props.previewsEnabled !== false
  useEffect(() => {
    if (!enabled) store.release(props.targetId)
  }, [enabled, store, props.targetId])
  const target = { id: props.targetId, labelKey: props.labelKey }
  const highlight = enabled && active ? ' is-preview-target' : ''
  return (
    <div
      className={'wvt-settings-row'
        + (props.className === undefined ? '' : ' ' + props.className)
        + highlight}
      data-preview-target={props.targetId}
      onMouseEnter={enabled ? () => { store.hoverEnter(target) } : undefined}
      onMouseLeave={enabled ? () => { store.hoverLeave(props.targetId) } : undefined}
      onFocusCapture={enabled ? () => { store.focusEnter(target) } : undefined}
      onBlur={enabled
        ? (event) => { if (leavesElement(event)) store.focusLeave(props.targetId) }
        : undefined}
    >
      {props.children}
    </div>
  )
}

export interface PreviewEditorTargetProps {
  readonly targetId: FeaturePreviewId
  readonly labelKey: string
  readonly previewable?: boolean
  readonly previewsEnabled?: boolean
  readonly children: React.ReactNode
}

/** Editor wrapper that claims the preview while hovered or keyboard-focused without resetting the hovered library entry. */
export function PreviewEditorTarget(props: PreviewEditorTargetProps): React.ReactNode {
  const store = usePreviewFocusStore()
  const previewable = props.previewable !== false
  const enabled = previewable && props.previewsEnabled !== false
  useEffect(() => {
    if (!enabled) store.release(props.targetId)
  }, [enabled, store, props.targetId])
  const target = { id: props.targetId, labelKey: props.labelKey, itemIndex: 0 }
  return (
    <div
      className="wvt-editor-target"
      data-preview-target={props.targetId}
      onMouseEnter={enabled ? () => { store.hoverEnter(target) } : undefined}
      onMouseLeave={enabled ? () => { store.hoverLeave(props.targetId) } : undefined}
      onFocusCapture={enabled ? () => { store.focusEnter(target) } : undefined}
      onBlur={enabled
        ? (event) => { if (leavesElement(event)) store.focusLeave(props.targetId) }
        : undefined}
    >
      {props.children}
    </div>
  )
}
