/** Per-setting live preview cards rendered from the canonical Workspace view. */

import React from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings } from '../../../shared/types.ts'
import type { FeatureActions } from '../../application/actions.ts'
import { buildScenarioModel, type FeaturePreviewId } from '../../application/preview-scenarios.ts'
import { PreviewFrame } from '../workspace/preview-frame.tsx'
import { WorkspacePreview } from '../workspace/workspace-preview.tsx'
import { StatusTree } from '../popovers/StatusTree.tsx'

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
  if (props.id === 'status-display' || props.id === 'status-collapse') {
    const root = model.projection.rows.get('ws-projects') ?? model.projection.rows.get('ws-design')
    if (root !== undefined) {
      return (
        <PreviewFrame
          variant="compact"
          className={'is-status-preview is-' + props.draft.statusDisplay}
          previewId={props.id}
          role="img"
          ariaLabel={ariaLabel}
          muted={props.muted === true}
          inert
        >
          <div
            className={'wvt-status-preview is-' + props.draft.statusDisplay}
            data-status-display={props.draft.statusDisplay}
            data-status-collapse={props.draft.statusCollapse}
          >
            <StatusTree
              root={root}
              rows={model.projection.rows}
              tree={model.tree}
              collapse={props.draft.statusCollapse}
              includeSubagents={props.draft.featureSubagentActivity}
              preview
              t={props.t}
              focusWorkspace={() => {}}
              openSession={() => {}}
            />
          </div>
        </PreviewFrame>
      )
    }
  }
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
