/** The single sticky preview dock; subscribes to the focus store independently of SettingsSection. */

import React from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings } from '../../../shared/types.ts'
import { usePreviewTarget } from './PreviewFocus.tsx'
import { PreviewStage } from './PreviewStage.tsx'

export interface PreviewDockProps {
  readonly draft: PluginSettings
  readonly t: Translate
}

export const PreviewDock = React.memo(function PreviewDock(props: PreviewDockProps): React.ReactNode {
  const target = usePreviewTarget()
  return (
    <div className="wvt-preview-dock" data-wvt-preview-dock>
      <PreviewStage
        targetId={target.id}
        targetLabel={target.itemLabel === undefined
          ? props.t(target.labelKey)
          : props.t(target.labelKey) + ' · ' + target.itemLabel}
        {...(target.itemIndex === undefined ? {} : { itemIndex: target.itemIndex })}
        draft={props.draft}
        t={props.t}
      />
    </div>
  )
})
