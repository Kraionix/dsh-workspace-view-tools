/** One live preview host for every settings target. */

import React, { useMemo } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings } from '../../../shared/types.ts'
import type { FeatureActions } from '../../application/actions.ts'
import { buildScenarioModel, type FeaturePreviewId } from '../../application/preview-scenarios.ts'
import { CommentSettingPreview, type CommentSettingPreviewId } from './CommentSettingPreview.tsx'
import { PreviewFrame } from '../workspace/preview-frame.tsx'
import { WorkspacePreview } from '../workspace/workspace-preview.tsx'
import { StatusTree } from '../popovers/StatusTree.tsx'

export type SettingsPreviewId = FeaturePreviewId

export interface SettingsPreviewProps {
  readonly id: SettingsPreviewId
  readonly draft: PluginSettings
  readonly label: string
  readonly itemIndex?: number
  readonly t: Translate
}

const STATIC_ACTIONS: FeatureActions = {
  togglePin() {},
  setColor() {},
  setTag() {},
  setIcon() {},
  openTag() {},
  openIcon() {},
  openStatus() {},
  openNote() {},
  editNote() {},
  focusWorkspace() {},
  openSession() {},
}

const COMMENT_SETTINGS: ReadonlySet<string> = new Set<CommentSettingPreviewId>([
  'comment-display', 'comment-limit', 'comment-markdown', 'comment-syntax-highlight', 'comment-right-click',
])

function isCommentSetting(id: FeaturePreviewId): id is CommentSettingPreviewId {
  return COMMENT_SETTINGS.has(id)
}

export const SettingsPreview = React.memo(function SettingsPreview(props: SettingsPreviewProps): React.ReactNode {
  const { model, scenario, settings } = useMemo(
    () => buildScenarioModel(props.id, props.draft, props.t, props.itemIndex),
    [props.id, props.draft, props.t, props.itemIndex],
  )
  const ariaLabel = props.t('settings.previewAria', { label: props.label })
  const workspaceFrame = (className?: string): React.ReactNode => (
    <PreviewFrame
      variant="compact"
      {...(className === undefined ? {} : { className })}
      previewId={props.id}
      role="img"
      ariaLabel={ariaLabel}
      inert
    >
      <WorkspacePreview
        model={model}
        settings={settings}
        t={props.t}
        actions={STATIC_ACTIONS}
        commentPreview={scenario.commentPreview === true}
        previewActions={scenario.pinActions === true}
      />
    </PreviewFrame>
  )

  if (isCommentSetting(props.id) && settings.featureComments) {
    return <CommentSettingPreview id={props.id} draft={settings} model={model} label={props.label} t={props.t} />
  }

  if ((props.id === 'status-display' || props.id === 'status-collapse' || props.id === 'subagent-activity') && settings.featureIndicators) {
    const root = model.projection.rows.get('ws-projects') ?? model.projection.rows.get('ws-design')
    if (root?.status !== undefined) {
      const display = settings.statusDisplay
      const subagentPreview = props.id === 'subagent-activity'
      const collapse = subagentPreview ? 'top-folders' : settings.statusCollapse
      return (
        <PreviewFrame
          variant="compact"
          className={'is-status-preview is-' + display}
          previewId={props.id}
          role="img"
          ariaLabel={ariaLabel}
          inert
        >
          <div
            className={'wvt-status-preview is-' + display}
            data-status-display={display}
            data-status-collapse={collapse}
          >
            {display === 'dialog'
              ? <div className="wvt-status-preview-dialog-title">{props.t('status.details')}</div>
              : null}
            <StatusTree
              root={root}
              rows={model.projection.rows}
              tree={model.tree}
              collapse={collapse}
              includeSubagents={settings.featureSubagentActivity}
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

  if (isCommentSetting(props.id) && !settings.featureComments) return workspaceFrame('is-comments-off-preview')
  return workspaceFrame(
    props.id === 'archive-hiding'
      ? 'is-archive-preview'
      : scenario.commentPreview === true
        ? 'is-comment-preview'
        : undefined,
  )
})
