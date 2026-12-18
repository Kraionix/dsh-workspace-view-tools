/** Declarative synthetic fixtures for each settings preview target. */

import type { Translate } from '../../shared/i18n.ts'
import type { PluginSettings, ViewState } from '../../shared/types.ts'
import type { FeatureId } from './feature-registry.ts'
import type { SubSettingId } from './sub-settings.ts'
import { ROOT_ORDER_KEY } from '../domain/pin-order.ts'
import {
  buildPreviewModel, createPreviewFixture, filterPreviewFixture,
  type PreviewModel,
} from './preview-model.ts'

export type FeaturePreviewId = FeatureId | SubSettingId | 'palette-editor' | 'tags-editor' | 'icons-editor' | 'status-display' | 'status-collapse'

export interface PreviewScenario {
  readonly workspaceIds: readonly string[]
  readonly sessionIds: readonly string[]
  /** Sessions marked archived for this preview only (never native data). */
  readonly archivedSessionIds?: readonly string[]
  readonly archivedFilter?: ViewState['archivedFilter']
  readonly colorByPalette?: boolean
  readonly tagByPalette?: boolean
  readonly iconByPalette?: boolean
  readonly commentPreview?: boolean
  readonly pinActions?: boolean
}

export const PREVIEW_SCENARIOS: Readonly<Record<FeaturePreviewId, PreviewScenario>> = Object.freeze({
  pins: {
    workspaceIds: ['ws-design', 'ws-research'], sessionIds: ['s-polish', 's-plan'], pinActions: true,
  },
  indicators: {
    workspaceIds: ['ws-research'], sessionIds: ['s-plan', 's-interviews'],
  },
  'root-indicator': {
    workspaceIds: ['ws-projects', 'ws-design'], sessionIds: ['s-polish'],
  },
  'subagent-activity': {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish', 's-review'],
  },
  'status-display': {
    workspaceIds: ['ws-projects', 'ws-design'], sessionIds: ['s-polish', 's-review'],
  },
  'status-collapse': {
    workspaceIds: ['ws-projects', 'ws-design'], sessionIds: ['s-polish', 's-review'],
  },
  'folder-colors': {
    workspaceIds: ['ws-design', 'ws-website'], sessionIds: ['s-polish', 's-landing'],
  },
  'folder-icons': {
    workspaceIds: ['ws-design', 'ws-research'], sessionIds: ['s-polish', 's-plan'],
  },
  'folder-icon-color': {
    workspaceIds: ['ws-design', 'ws-website'], sessionIds: ['s-polish', 's-landing'],
  },
  'color-title': {
    workspaceIds: ['ws-design', 'ws-research'], sessionIds: ['s-polish', 's-plan'],
  },
  tags: {
    workspaceIds: ['ws-design', 'ws-research'], sessionIds: ['s-polish', 's-plan'],
  },
  comments: {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish'], commentPreview: true,
  },
  'comment-display': {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish'], commentPreview: true,
  },
  'comment-limit': {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish'], commentPreview: true,
  },
  'comment-markdown': {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish'], commentPreview: true,
  },
  'comment-syntax-highlight': {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish'], commentPreview: true,
  },
  'comment-right-click': {
    workspaceIds: ['ws-design'], sessionIds: ['s-polish'], commentPreview: true,
  },
  'archive-hiding': {
    workspaceIds: ['ws-design', 'ws-old'],
    sessionIds: ['s-polish', 's-review', 's-prototype'],
    archivedSessionIds: ['s-review', 's-prototype'],
    archivedFilter: 'show',
  },
  'palette-editor': {
    workspaceIds: ['ws-design', 'ws-research', 'ws-website'], sessionIds: ['s-polish', 's-plan'],
    colorByPalette: true,
  },
  'tags-editor': {
    workspaceIds: ['ws-design', 'ws-research'], sessionIds: ['s-polish', 's-plan'],
    tagByPalette: true,
  },
  'icons-editor': {
    workspaceIds: ['ws-design', 'ws-research', 'ws-website'], sessionIds: ['s-polish', 's-plan'],
    iconByPalette: true,
  },
})

export function buildScenarioModel(
  id: FeaturePreviewId, draft: PluginSettings, t: Translate, itemIndex?: number,
): { model: PreviewModel; scenario: PreviewScenario; settings: PluginSettings } {
  const scenario = PREVIEW_SCENARIOS[id]
  const full = createPreviewFixture(t)
  let fixture = filterPreviewFixture(full, scenario.workspaceIds, scenario.sessionIds)
  if (scenario.archivedSessionIds !== undefined) {
    const archived = new Set(scenario.archivedSessionIds)
    fixture = {
      workspaces: fixture.workspaces.map(workspace => ({
        ...workspace,
        sessions: workspace.sessions.map(session => archived.has(session.id) ? { ...session, archived: true } : session),
      })),
    }
  }
  let visualIndex: ReadonlyMap<string, number> | undefined
  if (itemIndex !== undefined && (scenario.colorByPalette === true || scenario.tagByPalette === true || scenario.iconByPalette === true)) {
    const base = buildPreviewModel(fixture, draft, scenario.archivedFilter ?? 'default')
    const fixtureOrder = fixture.workspaces.map(workspace => workspace.id)
    const projected = (base.projection.order.get(ROOT_ORDER_KEY) ?? []).filter(workspaceId => fixtureOrder.includes(workspaceId))
    const order = [...projected, ...fixtureOrder.filter(workspaceId => !projected.includes(workspaceId))]
    visualIndex = new Map(order.map((workspaceId, position) => [workspaceId, position]))
  }
  if (scenario.colorByPalette === true) {
    fixture = {
      workspaces: fixture.workspaces.map((workspace, index) => {
        const position = visualIndex?.get(workspace.id) ?? index
        const entryIndex = itemIndex === undefined ? index : itemIndex + position
        const entry = draft.palette.length === 0 ? undefined : draft.palette[entryIndex % draft.palette.length]
        const { colorId: _removed, ...rest } = workspace
        return entry === undefined ? rest : { ...rest, colorId: entry.id }
      }),
    }
  }
  if (scenario.tagByPalette === true) {
    fixture = {
      workspaces: fixture.workspaces.map((workspace, index) => {
        const position = visualIndex?.get(workspace.id) ?? index
        const entryIndex = itemIndex === undefined ? index : itemIndex + position
        const entry = draft.tagPalette.length === 0 ? undefined : draft.tagPalette[entryIndex % draft.tagPalette.length]
        const { tagId: _removed, ...rest } = workspace
        return entry === undefined ? rest : { ...rest, tagId: entry.id }
      }),
    }
  }
  if (scenario.iconByPalette === true) {
    fixture = {
      workspaces: fixture.workspaces.map((workspace, index) => {
        const position = visualIndex?.get(workspace.id) ?? index
        const entryIndex = itemIndex === undefined ? index : itemIndex + position
        const entry = draft.iconPalette.length === 0 ? undefined : draft.iconPalette[entryIndex % draft.iconPalette.length]
        const { iconId: _removed, ...rest } = workspace
        return entry === undefined ? rest : { ...rest, iconId: entry.id }
      }),
    }
  }
  const model = buildPreviewModel(fixture, draft, scenario.archivedFilter ?? 'default')
  return { model, scenario, settings: draft }
}
