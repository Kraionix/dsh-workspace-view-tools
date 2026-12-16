/** Per-setting live preview cards rendered from the canonical Workspace view. */

import React from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings } from '../../../shared/types.ts'
import type { FeatureActions } from '../../application/actions.ts'
import { buildScenarioModel, type FeaturePreviewId } from '../../application/preview-scenarios.ts'
import { PreviewFrame } from '../workspace/preview-frame.tsx'
import { WorkspacePreview } from '../workspace/workspace-preview.tsx'

export type SettingsPreviewId = FeaturePreviewId

export interface SettingsPreviewProps {
  readonly id: SettingsPreviewId
  readonly draft: PluginSettings
  readonly label: string
  readonly t: Translate
  readonly muted?: boolean
}

const STATIC_ACTIONS: FeatureActions = {
  togglePin() {},
  setColor() {},
  setTag() {},
  openTag() {},
  openStatus() {},
  openNote() {},
  focusWorkspace() {},
  openSession() {},
}

export function SettingsPreview(props: SettingsPreviewProps): React.ReactNode {
  const { model, scenario, settings } = buildScenarioModel(props.id, props.draft, props.t)
  const ariaLabel = props.t('settings.previewAria', { label: props.label })
  return (
    <PreviewFrame
      variant="compact"
      className={scenario.commentPreview === true ? 'is-comment-preview' : undefined}
      previewId={props.id}
      role="img"
      ariaLabel={ariaLabel}
      muted={props.muted === true}
      inert
    >
      <WorkspacePreview
        model={model}
        settings={settings}
        t={props.t}
        actions={STATIC_ACTIONS}
        commentPreview={scenario.commentPreview === true}
        calloutSubagents={scenario.subagentCallout === true}
      />
    </PreviewFrame>
  )
}
