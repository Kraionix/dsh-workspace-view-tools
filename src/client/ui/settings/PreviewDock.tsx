/** The single sticky preview dock; subscribes to the focus store independently of SettingsSection. */

import React, { useEffect, useLayoutEffect, useRef } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings } from '../../../shared/types.ts'
import { usePreviewFocusStore, usePreviewTarget } from './PreviewFocus.tsx'
import { PreviewStage } from './PreviewStage.tsx'

export interface PreviewDockProps {
  readonly draft: PluginSettings
  readonly t: Translate
}

function scrollParent(element: HTMLElement): HTMLElement | null {
  let node = element.parentElement
  while (node !== null) {
    const style = getComputedStyle(node)
    if ((style.overflowY === 'auto' || style.overflowY === 'scroll' || style.overflowY === 'overlay')
      && node.scrollHeight > node.clientHeight) return node
    node = node.parentElement
  }
  return null
}

export const PreviewDock = React.memo(function PreviewDock(props: PreviewDockProps): React.ReactNode {
  const focus = usePreviewFocusStore()
  const target = usePreviewTarget()
  const dock = useRef<HTMLDivElement | null>(null)
  const height = useRef(0)
  const keepRowsStill = (): void => {
    const element = dock.current
    if (element === null) return
    const next = element.getBoundingClientRect().height
    const previous = height.current
    if (previous > 0 && next !== previous) {
      // The settings page opts out of native scroll anchoring (see BASE_CSS) so
      // this single compensation is the only scroll offset change on resize.
      const scroller = scrollParent(element)
      if (scroller !== null) scroller.scrollTop += next - previous
    }
    height.current = next
  }
  useLayoutEffect(keepRowsStill)
  useEffect(() => {
    const element = dock.current
    if (element === null || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(keepRowsStill)
    observer.observe(element)
    return () => { observer.disconnect() }
  }, [])
  return (
    <div
      className="wvt-preview-dock"
      data-wvt-preview-dock
      ref={dock}
      onMouseEnter={target === null ? undefined : () => {
        focus.hoverEnter({
          id: target.id,
          labelKey: target.labelKey,
          ...(target.itemIndex === undefined ? {} : { itemIndex: target.itemIndex }),
          ...(target.itemLabel === undefined ? {} : { itemLabel: target.itemLabel }),
        })
      }}
      onMouseLeave={target === null ? undefined : () => { focus.hoverLeave(target.id) }}
    >
      {target === null
        ? (
            <div className="wvt-preview-stage is-idle" data-wvt-preview-stage="settings" data-preview-idle="true">
              <div className="wvt-preview-stage-head">
                <span className="wvt-preview-stage-label">{props.t('settings.preview')}</span>
              </div>
              <div className="wvt-preview-stage-body is-idle">
                <span className="wvt-preview-stage-hint">{props.t('settings.previewIdle')}</span>
              </div>
            </div>
          )
        : (
            <PreviewStage
              targetId={target.id}
              targetLabel={target.itemLabel === undefined
                ? props.t(target.labelKey)
                : props.t(target.labelKey) + ' · ' + target.itemLabel}
              {...(target.itemIndex === undefined ? {} : { itemIndex: target.itemIndex })}
              draft={props.draft}
              t={props.t}
            />
          )}
    </div>
  )
})
