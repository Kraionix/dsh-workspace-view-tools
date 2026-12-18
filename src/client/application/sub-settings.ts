/** Nested settings that live under a feature switch. */

import { NOTE_LIMITS } from '../../shared/defaults.ts'
import type { CommentDisplayMode, PluginSettings, StatusCollapseMode, StatusDisplayMode } from '../../shared/types.ts'
import type { FeatureId } from './feature-registry.ts'

export type SubSettingToggle =
  | 'featureRootIndicator'
  | 'featureSubagentActivity'
  | 'folderColorTitle'
  | 'commentMarkdown'
  | 'commentSyntaxHighlight'
  | 'folderIconColor'
  | 'commentRightClickEdit'

export type SubSettingSelect = 'commentDisplay' | 'statusDisplay' | 'statusCollapse'

export type SubSettingNumber = 'commentMaxChars'

export type SubSettingId =
  | 'root-indicator'
  | 'subagent-activity'
  | 'status-display'
  | 'status-collapse'
  | 'color-title'
  | 'folder-icon-color'
  | 'comment-display'
  | 'comment-limit'
  | 'comment-markdown'
  | 'comment-syntax-highlight'
  | 'comment-right-click'

export interface StatusDisplayOption { readonly value: StatusDisplayMode; readonly labelKey: string }
export interface StatusCollapseOption { readonly value: StatusCollapseMode; readonly labelKey: string }
export interface CommentDisplayOption { readonly value: CommentDisplayMode; readonly labelKey: string }

export const STATUS_DISPLAY_OPTIONS: readonly StatusDisplayOption[] = Object.freeze([
  { value: 'popover', labelKey: 'settings.statusDisplayPopover' },
  { value: 'dialog', labelKey: 'settings.statusDisplayDialog' },
])

export const STATUS_COLLAPSE_OPTIONS: readonly StatusCollapseOption[] = Object.freeze([
  { value: 'subagents', labelKey: 'settings.statusCollapseSubagents' },
  { value: 'top-folders', labelKey: 'settings.statusCollapseTopFolders' },
  { value: 'all', labelKey: 'settings.statusCollapseAll' },
])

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

interface SelectSubSettingBase<K extends SubSettingSelect, V> extends SubSettingBase {
  readonly kind: 'select'
  readonly select: K
  readonly options: readonly { readonly value: V; readonly labelKey: string }[]
}

export type SelectSubSettingDefinition =
  | SelectSubSettingBase<'commentDisplay', CommentDisplayMode>
  | SelectSubSettingBase<'statusDisplay', StatusDisplayMode>
  | SelectSubSettingBase<'statusCollapse', StatusCollapseMode>

export interface NumberSubSettingDefinition extends SubSettingBase {
  readonly kind: 'number'
  readonly number: SubSettingNumber
  readonly min: number
  readonly max: number
}

export type SubSettingDefinition = ToggleSubSettingDefinition | SelectSubSettingDefinition | NumberSubSettingDefinition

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
    id: 'status-display', kind: 'select', parent: 'indicators', select: 'statusDisplay',
    labelKey: 'settings.statusDisplay', descriptionKey: 'settings.statusDisplayHint', requiresParent: true,
    options: STATUS_DISPLAY_OPTIONS,
  },
  {
    id: 'status-collapse', kind: 'select', parent: 'indicators', select: 'statusCollapse',
    labelKey: 'settings.statusCollapse', descriptionKey: 'settings.statusCollapseHint', requiresParent: true,
    options: STATUS_COLLAPSE_OPTIONS,
  },
  {
    id: 'folder-icon-color', kind: 'toggle', parent: 'folder-colors', toggle: 'folderIconColor',
    labelKey: 'settings.folderIconColor', descriptionKey: 'settings.folderIconColorHint', requiresParent: true,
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
  {
    id: 'comment-syntax-highlight', kind: 'toggle', parent: 'comments', toggle: 'commentSyntaxHighlight',
    labelKey: 'settings.commentSyntaxHighlight', descriptionKey: 'settings.commentSyntaxHighlightHint', requiresParent: true,
  },
  {
    id: 'comment-right-click', kind: 'toggle', parent: 'comments', toggle: 'commentRightClickEdit',
    labelKey: 'settings.commentRightClickEdit', descriptionKey: 'settings.commentRightClickEditHint', requiresParent: true,
  },
  {
    id: 'comment-limit', kind: 'number', parent: 'comments', number: 'commentMaxChars',
    labelKey: 'settings.commentMaxChars', descriptionKey: 'settings.commentMaxCharsHint', requiresParent: true,
    min: NOTE_LIMITS.min, max: NOTE_LIMITS.max,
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
