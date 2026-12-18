/** The single sticky preview frame rendered above the settings groups. */

import React from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings } from '../../../shared/types.ts'
import type { FeaturePreviewId } from '../../application/preview-scenarios.ts'
import { SettingsPreview } from './SettingsPreview.tsx'

export interface PreviewStageProps {
  readonly targetId: FeaturePreviewId
  readonly targetLabel: string
  readonly itemIndex?: number
  readonly draft: PluginSettings
  readonly t: Translate
}

export function PreviewStage(props: PreviewStageProps): React.ReactNode {
  return (
    <div
      className="wvt-preview-stage"
      data-wvt-preview-stage="settings"
      data-preview-focus={props.targetId}
    >
      <div className="wvt-preview-stage-head">
        <span className="wvt-preview-stage-label">{props.t('settings.preview')}</span>
        <span className="wvt-preview-stage-target">{props.targetLabel}</span>
      </div>
      <div className="wvt-preview-stage-body">
        <SettingsPreview id={props.targetId} draft={props.draft} label={props.targetLabel} {...(props.itemIndex === undefined ? {} : { itemIndex: props.itemIndex })} t={props.t} />
      </div>
    </div>
  )
}
