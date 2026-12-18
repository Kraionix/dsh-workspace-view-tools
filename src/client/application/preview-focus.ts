/** Focus-driven settings preview target shared by the preview dock and settings rows. */

import type { FeaturePreviewId } from './preview-scenarios.ts'

export interface PreviewTarget {
  readonly id: FeaturePreviewId
  readonly labelKey: string
  readonly itemIndex?: number
  readonly itemLabel?: string
}

export interface PreviewTargetUpdate {
  readonly id: FeaturePreviewId
  readonly labelKey: string
  readonly itemIndex?: number
  readonly itemLabel?: string
}

export const DEFAULT_PREVIEW_TARGET: PreviewTarget = Object.freeze({ id: 'pins', labelKey: 'settings.pins' })

/**
 * Minimal external store for the settings preview focus. Hovering or focusing a
 * settings row updates only the subscribers that care about the target, so the
 * whole settings page is not re-rendered on every pointer move.
 */
export class PreviewFocusStore {
  private target: PreviewTarget = DEFAULT_PREVIEW_TARGET
  private readonly listeners = new Set<() => void>()

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  readonly getSnapshot = (): PreviewTarget => this.target

  readonly set = (next: PreviewTargetUpdate): void => {
    const current = this.target
    if (
      current.id === next.id
      && current.labelKey === next.labelKey
      && current.itemIndex === next.itemIndex
      && current.itemLabel === next.itemLabel
    ) return
    this.target = {
      id: next.id,
      labelKey: next.labelKey,
      ...(next.itemIndex === undefined ? {} : { itemIndex: next.itemIndex }),
      ...(next.itemLabel === undefined ? {} : { itemLabel: next.itemLabel }),
    }
    for (const listener of [...this.listeners]) listener()
  }
}

export function createPreviewFocusStore(): PreviewFocusStore {
  return new PreviewFocusStore()
}
