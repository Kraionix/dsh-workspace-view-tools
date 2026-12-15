/** Nested settings that live under a feature switch. */

import type { PluginSettings } from '../../shared/types.ts'
import type { FeatureId } from './feature-registry.ts'

export type SubSettingToggle =
  | 'featureRootIndicator'
  | 'featureSubagentActivity'
  | 'folderColorGlyph'
  | 'folderColorTitle'
  | 'commentMarkdown'

export type SubSettingId =
  | 'root-indicator'
  | 'subagent-activity'
  | 'color-glyph'
  | 'color-title'
  | 'comment-markdown'

export interface SubSettingDefinition {
  readonly id: SubSettingId
  readonly parent: FeatureId
  readonly toggle: SubSettingToggle
  readonly labelKey: string
  readonly descriptionKey: string
  /** When true the control is disabled while its parent feature is off. */
  readonly requiresParent: boolean
}

/** The single source for the settings UI, mirroring FEATURES. */
export const SUB_SETTINGS: readonly SubSettingDefinition[] = Object.freeze([
  {
    id: 'root-indicator',
    parent: 'indicators',
    toggle: 'featureRootIndicator',
    labelKey: 'settings.rootIndicator',
    descriptionKey: 'settings.rootIndicatorHint',
    requiresParent: true,
  },
  {
    id: 'subagent-activity',
    parent: 'indicators',
    toggle: 'featureSubagentActivity',
    labelKey: 'settings.subagentActivity',
    descriptionKey: 'settings.subagentActivityHint',
    requiresParent: true,
  },
  {
    id: 'color-glyph',
    parent: 'folder-colors',
    toggle: 'folderColorGlyph',
    labelKey: 'settings.colorGlyph',
    descriptionKey: 'settings.colorGlyphHint',
    requiresParent: true,
  },
  {
    id: 'color-title',
    parent: 'folder-colors',
    toggle: 'folderColorTitle',
    labelKey: 'settings.colorTitle',
    descriptionKey: 'settings.colorTitleHint',
    requiresParent: true,
  },
  {
    id: 'comment-markdown',
    parent: 'comments',
    toggle: 'commentMarkdown',
    labelKey: 'settings.commentMarkdown',
    descriptionKey: 'settings.commentMarkdownHint',
    requiresParent: true,
  },
])

export function subSettingsOf(parent: FeatureId): readonly SubSettingDefinition[] {
  return SUB_SETTINGS.filter(entry => entry.parent === parent)
}

/** Whether a sub-setting is usable with the current draft. */
export function subSettingEnabled(
  definition: SubSettingDefinition,
  settings: PluginSettings,
  parentToggle: keyof PluginSettings,
): boolean {
  return definition.requiresParent ? settings[parentToggle] === true : true
}
