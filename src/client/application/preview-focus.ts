/** Hover/focus-driven settings preview target shared by the preview dock and settings rows. */

import type { FeaturePreviewId } from './preview-scenarios.ts'
import type { PreviewDisplayMode } from '../../shared/types.ts'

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

export interface PreviewFocusTimings {
  readonly showDelayMs?: number
  readonly hideDelayMs?: number
  readonly mode?: PreviewDisplayMode
}

/** Default hover-intent delays: brief show delay avoids preview flicker while crossing rows. */
export const PREVIEW_SHOW_DELAY_MS = 30
export const PREVIEW_HIDE_DELAY_MS = 100
export const DEFAULT_PREVIEW_TARGET: PreviewTarget = Object.freeze({ id: 'pins', labelKey: 'settings.pins' })

type Timer = ReturnType<typeof setTimeout>

function toTarget(next: PreviewTargetUpdate): PreviewTarget {
  return {
    id: next.id,
    labelKey: next.labelKey,
    ...(next.itemIndex === undefined ? {} : { itemIndex: next.itemIndex }),
    ...(next.itemLabel === undefined ? {} : { itemLabel: next.itemLabel }),
  }
}

function sameTarget(a: PreviewTarget | null, b: PreviewTarget | null): boolean {
  if (a === b) return true
  if (a === null || b === null) return false
  return a.id === b.id
    && a.labelKey === b.labelKey
    && a.itemIndex === b.itemIndex
    && a.itemLabel === b.itemLabel
}

/**
 * Minimal external store for the settings preview focus. Hovering or keyboard
 * focusing a settings row updates only the subscribers that care about the
 * target, so the whole settings page is not re-rendered on every pointer move.
 * Pointer clicks and lingering focus never latch the preview: highlights and
 * the dock exist only while the pointer rests on a setting or keyboard focus is
 * inside it.
 */
export class PreviewFocusStore {
  private target: PreviewTarget | null = null
  private hoverTarget: PreviewTarget | null = null
  private pendingHover: PreviewTarget | null = null
  private focusTarget: PreviewTarget | null = null
  private showTimer: Timer | undefined
  private hideTimer: Timer | undefined
  private focusTimer: Timer | undefined
  private keyboard = false
  private mode: PreviewDisplayMode
  private fallbackTarget: PreviewTarget = DEFAULT_PREVIEW_TARGET
  private readonly showDelayMs: number
  private readonly hideDelayMs: number
  private readonly listeners = new Set<() => void>()

  constructor(options: PreviewFocusTimings = {}) {
    this.showDelayMs = options.showDelayMs ?? PREVIEW_SHOW_DELAY_MS
    this.hideDelayMs = options.hideDelayMs ?? PREVIEW_HIDE_DELAY_MS
    this.mode = options.mode ?? 'hover'
    if (this.mode === 'always') this.target = this.fallbackTarget
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  readonly getSnapshot = (): PreviewTarget | null => this.target

  readonly setPointerMode = (): void => {
    this.keyboard = false
    this.clearFocusTimer()
    if (this.focusTarget === null) return
    this.focusTarget = null
    this.sync()
  }

  readonly setKeyboardMode = (): void => {
    this.keyboard = true
  }

  /** Switch between the persistent preview and the hover/focus-only preview. */
  readonly setMode = (mode: PreviewDisplayMode): void => {
    if (this.mode === mode) return
    this.mode = mode
    if (mode === 'always') {
      this.fallbackTarget = this.hoverTarget ?? this.focusTarget ?? this.fallbackTarget
    }
    this.sync()
  }

  /** General region/row hover; entering the same region again keeps any precise item index. */
  readonly hoverEnter = (next: PreviewTargetUpdate): void => {
    this.queueHover(toTarget(next), false)
  }

  /** Precise library-row hover; updates a same-target preview immediately without re-arming timers. */
  readonly hoverItem = (next: PreviewTargetUpdate): void => {
    this.queueHover(toTarget(next), true)
  }

  readonly hoverLeave = (id?: FeaturePreviewId): void => {
    const activeId = this.pendingHover?.id ?? this.hoverTarget?.id
    if (id !== undefined && activeId !== undefined && activeId !== id) return
    this.clearShowTimer()
    this.pendingHover = null
    if (this.hoverTarget === null) return
    if (this.mode === 'always') {
      this.hoverTarget = null
      this.sync()
      return
    }
    this.clearHideTimer()
    this.hideTimer = setTimeout(() => {
      this.hideTimer = undefined
      this.hoverTarget = null
      this.sync()
    }, this.hideDelayMs)
  }

  /** Keyboard-driven focus preview; ignored for mouse focus so clicks never latch. */
  readonly focusEnter = (next: PreviewTargetUpdate): void => {
    if (!this.keyboard) return
    const target = toTarget(next)
    this.clearShowTimer()
    this.clearHideTimer()
    this.clearFocusTimer()
    this.pendingHover = null
    const hoverChanged = this.hoverTarget !== null
    this.hoverTarget = null
    if (sameTarget(this.focusTarget, target)) {
      if (hoverChanged) this.sync()
      return
    }
    this.focusTarget = target
    this.sync()
  }

  readonly focusLeave = (id?: FeaturePreviewId): void => {
    if (this.focusTarget === null) return
    if (id !== undefined && this.focusTarget.id !== id) return
    if (this.mode === 'always') {
      this.clearFocusTimer()
      this.focusTarget = null
      this.sync()
      return
    }
    this.clearFocusTimer()
    this.focusTimer = setTimeout(() => {
      this.focusTimer = undefined
      this.focusTarget = null
      this.sync()
    }, this.hideDelayMs)
  }

  /** Drop a target that became disabled or unmounted while it was active. */
  readonly release = (id: FeaturePreviewId): void => {
    let changed = false
    if (this.hoverTarget?.id === id || this.pendingHover?.id === id) {
      this.clearShowTimer()
      this.clearHideTimer()
      this.pendingHover = null
      this.hoverTarget = null
      changed = true
    }
    if (this.focusTarget?.id === id) {
      this.clearFocusTimer()
      this.focusTarget = null
      changed = true
    }
    if (this.fallbackTarget.id === id) {
      this.fallbackTarget = DEFAULT_PREVIEW_TARGET
      changed = true
    }
    if (changed) this.sync()
  }

  readonly clear = (): void => {
    this.clearShowTimer()
    this.clearHideTimer()
    this.clearFocusTimer()
    this.pendingHover = null
    const changed = this.hoverTarget !== null || this.focusTarget !== null || this.target !== null
    this.hoverTarget = null
    this.focusTarget = null
    this.fallbackTarget = DEFAULT_PREVIEW_TARGET
    if (changed) this.sync()
  }

  dispose(): void {
    this.clearShowTimer()
    this.clearHideTimer()
    this.clearFocusTimer()
    this.pendingHover = null
    this.hoverTarget = null
    this.focusTarget = null
    this.target = null
    this.fallbackTarget = DEFAULT_PREVIEW_TARGET
  }

  private queueHover(target: PreviewTarget, precise: boolean): void {
    this.clearFocusTimer()
    this.focusTarget = null
    this.clearHideTimer()
    if (this.showTimer !== undefined) {
      const pending = this.pendingHover
      if (pending === null) {
        this.pendingHover = target
      } else if (pending.id === target.id) {
        if (precise && !sameTarget(pending, target)) this.pendingHover = target
      } else {
        this.pendingHover = target
      }
      return
    }
    if (this.hoverTarget !== null && this.hoverTarget.id === target.id) {
      if (precise && !sameTarget(this.hoverTarget, target)) {
        this.hoverTarget = target
        this.sync()
      }
      return
    }
    this.pendingHover = target
    this.showTimer = setTimeout(() => {
      this.showTimer = undefined
      const pending = this.pendingHover
      this.pendingHover = null
      if (pending === null) return
      this.hoverTarget = pending
      this.sync()
    }, this.showDelayMs)
  }

  private sync(): void {
    const active = this.hoverTarget ?? this.focusTarget
    if (active !== null && this.mode === 'always') this.fallbackTarget = active
    const next = active ?? (this.mode === 'always' ? this.fallbackTarget : null)
    if (sameTarget(this.target, next)) return
    this.target = next
    for (const listener of [...this.listeners]) listener()
  }

  private clearShowTimer(): void {
    if (this.showTimer === undefined) return
    clearTimeout(this.showTimer)
    this.showTimer = undefined
  }

  private clearHideTimer(): void {
    if (this.hideTimer === undefined) return
    clearTimeout(this.hideTimer)
    this.hideTimer = undefined
  }

  private clearFocusTimer(): void {
    if (this.focusTimer === undefined) return
    clearTimeout(this.focusTimer)
    this.focusTimer = undefined
  }
}

export function createPreviewFocusStore(options: PreviewFocusTimings = {}): PreviewFocusStore {
  return new PreviewFocusStore(options)
}
