/** Declarative fixtures and effective settings for each settings preview card. */

import type { Translate } from '../../shared/i18n.ts'
import type { PluginSettings, ViewState } from '../../shared/types.ts'
import type { FeatureId } from './feature-registry.ts'
import type { SubSettingId } from './sub-settings.ts'
import {
  buildPreviewModel, createPreviewFixture, filterPreviewFixture,
  type PreviewModel,
} from './preview-model.ts'

export type FeaturePreviewId = FeatureId | SubSettingId | 'palette-editor' | 'tags-editor' | 'status-display' | 'status-collapse'

type OverridableSetting =
  | 'featurePins' | 'featureArchiveHiding' | 'featureIndicators' | 'featureRootIndicator'
  | 'featureSubagentActivity' | 'featureFolderColors' | 'folderColorGlyph' | 'folderColorTitle'
  | 'featureTags' | 'featureComments' | 'commentMarkdown' | 'commentDisplay' | 'commentMaxChars'
  | 'statusDisplay' | 'statusCollapse'

export interface PreviewScenario {
  readonly workspaceIds: readonly string[]
  readonly sessionIds: readonly string[]
  readonly archivedFilter?: ViewState['archivedFilter']
  readonly enable: Partial<Pick<PluginSettings, OverridableSetting>>
  readonly colorByPalette?: boolean
  readonly tagByPalette?: boolean
  readonly commentPreview?: boolean
  readonly subagentCallout?: boolean
}

export const PREVIEW_SCENARIOS: Readonly<Record<FeaturePreviewId, PreviewScenario>> = Object.freeze({
  pins: {
    workspaceIds: ['ws-research', 'ws-design'], sessionIds: ['s-plan', 's-polish'], enable: { featurePins: true },
  },
  indicators: {
    workspaceIds: ['ws-research'], sessionIds: ['s-plan', 's-interviews'], enable: { featureIndicators: true },
  },
  'root-indicator': {
    workspaceIds: ['ws-projects', 'ws-design'], sessionIds: ['s-polish'], enable: { featureIndicators: true },
  },
  'subagent-activity': {
    workspaceIds: ['ws-design'], sessionIds: ['s-review'], enable: { featureIndicators: true }, subagentCallout: true,
  },
  'status-display': {
    workspaceIds: ['ws-projects', 'ws-design'], sessionIds: ['s-polish', 's-review'],
    enable: { featureIndicators: true, featureSubagentActivity: true },
  },
  'status-collapse': {
    workspaceIds: ['ws-projects', 'ws-design'], sessionIds: ['s-polish', 's-review'],
    enable: { featureIndicators: true, featureSubagentActivity: true },
  },
  'folder-colors': {
    workspaceIds: ['ws-design', 'ws-research'], sessionIds: ['s-polish', 's-plan'], enable: { featureFolderColors: true },
  },
  'color-glyph': {
    workspaceIds: ['ws-design', 'ws-research'], sessionIds: ['s-polish', 's-plan'], enable: { featureFolderColors: true, folderColorTitle: false },
  },
  'color-title': {
    workspaceIds: ['ws-design', 'ws-research'], sessionIds: ['s-polish', 's-plan'], enable: { featureFolderColors: true, folderColorGlyph: false },
  },
  tags: {
    workspaceIds: ['ws-design', 'ws-research'], sessionIds: ['s-polish', 's-plan'], enable: { featureTags: true },
  },
  comments: {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish'], enable: { featureComments: true }, commentPreview: true,
  },
  'comment-display': {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish'], enable: { featureComments: true }, commentPreview: true,
  },
  'comment-limit': {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish'], enable: { featureComments: true }, commentPreview: true,
  },
  'comment-markdown': {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish'], enable: { featureComments: true }, commentPreview: true,
  },
  'archive-hiding': {
    workspaceIds: ['ws-design', 'ws-old'], sessionIds: ['s-polish', 's-prototype'], archivedFilter: 'show',
    enable: { featureArchiveHiding: true },
  },
  'palette-editor': {
    workspaceIds: ['ws-design', 'ws-research', 'ws-website'], sessionIds: ['s-polish', 's-plan'],
    enable: { featureFolderColors: true }, colorByPalette: true,
  },
  'tags-editor': {
    workspaceIds: ['ws-design', 'ws-research'], sessionIds: ['s-polish', 's-plan'],
    enable: { featureTags: true }, tagByPalette: true,
  },
})

export function scenarioSettings(id: FeaturePreviewId, draft: PluginSettings): PluginSettings {
  return { ...draft, ...PREVIEW_SCENARIOS[id].enable }
}

export function buildScenarioModel(id: FeaturePreviewId, draft: PluginSettings, t: Translate): { model: PreviewModel; scenario: PreviewScenario; settings: PluginSettings } {
  const scenario = PREVIEW_SCENARIOS[id]
  const full = createPreviewFixture(t)
  let fixture = filterPreviewFixture(full, scenario.workspaceIds, scenario.sessionIds)
  if (scenario.colorByPalette === true) {
    fixture = {
      workspaces: fixture.workspaces.map((workspace, index) => {
        const entry = draft.palette[index]
        const { colorId: _removed, ...rest } = workspace
        return entry === undefined ? rest : { ...rest, colorId: entry.id }
      }),
    }
  }
  if (scenario.tagByPalette === true) {
    fixture = {
      workspaces: fixture.workspaces.map((workspace, index) => {
        const entry = draft.tagPalette[index]
        const { tagId: _removed, ...rest } = workspace
        return entry === undefined ? rest : { ...rest, tagId: entry.id }
      }),
    }
  }
  const settings = scenarioSettings(id, draft)
  const model = buildPreviewModel(fixture, settings, scenario.archivedFilter ?? 'default')
  return { model, scenario, settings }
}
