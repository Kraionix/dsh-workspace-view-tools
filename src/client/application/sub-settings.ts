/** Nested settings that live under a feature switch. */

import type { CommentDisplayMode, PluginSettings } from '../../shared/types.ts'
import type { FeatureId } from './feature-registry.ts'

export type SubSettingToggle =
  | 'featureRootIndicator'
  | 'featureSubagentActivity'
  | 'folderColorGlyph'
  | 'folderColorTitle'
  | 'commentMarkdown'

export type SubSettingSelect = 'commentDisplay'

export type SubSettingId =
  | 'root-indicator'
  | 'subagent-activity'
  | 'color-glyph'
  | 'color-title'
  | 'comment-display'
  | 'comment-markdown'

export interface SubSettingOption {
  readonly value: CommentDisplayMode
  readonly labelKey: string
}

interface SubSettingBase {
  readonly id: SubSettingId
  readonly parent: FeatureId
  readonly labelKey: string
  readonly descriptionKey: string
  /** When true the control is disabled while its parent feature is off. */
  readonly requiresParent: boolean
}

export interface ToggleSubSettingDefinition extends SubSettingBase {
  readonly kind: 'toggle'
  readonly toggle: SubSettingToggle
}

export interface SelectSubSettingDefinition extends SubSettingBase {
  readonly kind: 'select'
  readonly select: SubSettingSelect
  readonly options: readonly SubSettingOption[]
}

export type SubSettingDefinition = ToggleSubSettingDefinition | SelectSubSettingDefinition

/** The single source for the settings UI, mirroring FEATURES. */
export const SUB_SETTINGS: readonly SubSettingDefinition[] = Object.freeze([
  {
    id: 'root-indicator', kind: 'toggle', parent: 'indicators', toggle: 'featureRootIndicator',
    labelKey: 'settings.rootIndicator', descriptionKey: 'settings.rootIndicatorHint', requiresParent: true,
  },
  {
    id: 'subagent-activity', kind: 'toggle', parent: 'indicators', toggle: 'featureSubagentActivity',
    labelKey: 'settings.subagentActivity', descriptionKey: 'settings.subagentActivityHint', requiresParent: true,
  },
  {
    id: 'color-glyph', kind: 'toggle', parent: 'folder-colors', toggle: 'folderColorGlyph',
    labelKey: 'settings.colorGlyph', descriptionKey: 'settings.colorGlyphHint', requiresParent: true,
  },
  {
    id: 'color-title', kind: 'toggle', parent: 'folder-colors', toggle: 'folderColorTitle',
    labelKey: 'settings.colorTitle', descriptionKey: 'settings.colorTitleHint', requiresParent: true,
  },
  {
    id: 'comment-display', kind: 'select', parent: 'comments', select: 'commentDisplay',
    labelKey: 'settings.commentDisplay', descriptionKey: 'settings.commentDisplayHint', requiresParent: true,
    options: [
      { value: 'dialog', labelKey: 'settings.commentDisplayDialog' },
      { value: 'popover', labelKey: 'settings.commentDisplayPopover' },
    ],
  },
  {
    id: 'comment-markdown', kind: 'toggle', parent: 'comments', toggle: 'commentMarkdown',
    labelKey: 'settings.commentMarkdown', descriptionKey: 'settings.commentMarkdownHint', requiresParent: true,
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
