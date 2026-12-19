/** Default settings, limits, and storage keys. Both halves import this file. */

import { ICON_CATALOG, type IconKey } from './icons.ts'
import type { CommentDisplayMode, IconEntry, PaletteEntry, PluginSettings, PreviewDisplayMode, StatusCollapseMode, StatusDisplayMode, TagEntry, ViewState } from './types.ts'

/** Color Science default palette: 12 OKLCH hue families plus 2 neutrals (14 entries). */
export const DEFAULT_PALETTE: readonly PaletteEntry[] = Object.freeze([
  { id: 'rose', label: 'Rose', light: '#871459', dark: '#e57db1' },
  { id: 'copper', label: 'Copper', light: '#901600', dark: '#ee8266' },
  { id: 'amber', label: 'Amber', light: '#813400', dark: '#dc932e' },
  { id: 'yellow', label: 'Yellow', light: '#634b00', dark: '#b9a624' },
  { id: 'lime', label: 'Lime', light: '#2d5c00', dark: '#87b651' },
  { id: 'green', label: 'Green', light: '#00641f', dark: '#4ebe7d' },
  { id: 'teal', label: 'Teal', light: '#006650', dark: '#00c0a8' },
  { id: 'cyan', label: 'Cyan', light: '#00636f', dark: '#00bec7' },
  { id: 'sky', label: 'Sky', light: '#00598d', dark: '#00b6e6' },
  { id: 'indigo', label: 'Indigo', light: '#2043a3', dark: '#79a1fc' },
  { id: 'violet', label: 'Violet', light: '#563199', dark: '#ab91f2' },
  { id: 'magenta', label: 'Magenta', light: '#791f75', dark: '#d582ce' },
  { id: 'stone', label: 'Stone', light: '#5d5449', dark: '#c6bcb0' },
  { id: 'slate', label: 'Slate', light: '#4d5660', dark: '#b4bfca' },
])

/** Sixteen emoji tags: the original ten plus six workflow tags. */
export const DEFAULT_TAGS: readonly TagEntry[] = Object.freeze([
  { id: 'focus', label: 'Focus', emoji: '🎯' },
  { id: 'experiment', label: 'Experiment', emoji: '🧪' },
  { id: 'research', label: 'Research', emoji: '📚' },
  { id: 'idea', label: 'Idea', emoji: '💡' },
  { id: 'build', label: 'Build', emoji: '🛠' },
  { id: 'design', label: 'Design', emoji: '🎨' },
  { id: 'integration', label: 'Integration', emoji: '🧩' },
  { id: 'urgent', label: 'Urgent', emoji: '🔥' },
  { id: 'progress', label: 'In progress', emoji: '🚧' },
  { id: 'longterm', label: 'Long term', emoji: '🌱' },
  { id: 'review', label: 'Review', emoji: '👀' },
  { id: 'docs', label: 'Docs', emoji: '📄' },
  { id: 'bug', label: 'Bug', emoji: '🐞' },
  { id: 'release', label: 'Release', emoji: '📦' },
  { id: 'blocked', label: 'Blocked', emoji: '⛔' },
  { id: 'shipped', label: 'Shipped', emoji: '✅' },
])

function defaultIcons(): readonly IconEntry[] {
  return [
    { id: 'star', label: 'Star', icon: 'star' },
    { id: 'briefcase', label: 'Briefcase', icon: 'briefcase' },
    { id: 'book', label: 'Book', icon: 'book' },
    { id: 'code', label: 'Code', icon: 'code' },
    { id: 'flask', label: 'Flask', icon: 'flask' },
    { id: 'palette', label: 'Palette', icon: 'palette' },
    { id: 'rocket', label: 'Rocket', icon: 'rocket' },
    { id: 'flag', label: 'Flag', icon: 'flag' },
    { id: 'heart', label: 'Heart', icon: 'heart' },
    { id: 'sparkles', label: 'Sparkles', icon: 'sparkles' },
  ]
}

export const DEFAULT_ICONS: readonly IconEntry[] = Object.freeze(defaultIcons())

export const DEFAULT_SETTINGS: PluginSettings = Object.freeze({
  featurePins: true,
  featureArchiveHiding: true,
  featureIndicators: true,
  featureRootIndicator: true,
  featureSubagentActivity: true,
  featureFolderColors: true,
  folderColorTitle: true,
  featureFolderIcons: true,
  folderIconColor: true,
  featureTags: true,
  featureComments: true,
  commentMarkdown: true,
  commentDisplay: 'dialog',
  commentMaxChars: 8192,
  commentSyntaxHighlight: true,
  commentRightClickEdit: true,
  statusDisplay: 'popover',
  statusCollapse: 'subagents',
  popoverMovement: 'free',
  settingsPreviews: true,
  previewMode: 'hover',
  palette: DEFAULT_PALETTE,
  tagPalette: DEFAULT_TAGS,
  iconPalette: DEFAULT_ICONS,
})

export const DEFAULT_VIEW: ViewState = Object.freeze({ groupBy: 'workspace', archivedFilter: 'default' })

/** Legacy local-storage keys (read once for migration) plus the device-local layout key and the shipped view key prefix. */
export const STORAGE_KEYS = Object.freeze({
  pins: 'dsh.workspace.pins.v1',
  colors: 'dsh.workspace.colors.v1',
  tags: 'dsh.workspace.tags.v1',
  notes: 'dsh.workspace.notes.v1',
  viewPrefix: 'dsh.workspace.view.',
  commentDisplay: 'dsh.workspace.commentDisplay.v1',
  settingsCompat: 'dsh.workspace.settings-compat.v1',
  layout: 'dsh.workspace.layout.v1',
})

export const LIMITS = Object.freeze({
  paletteEntries: 24,
  tagEntries: 32,
  iconEntries: 24,
  labelChars: 40,
  statusRows: 50,
  pinEntries: 500,
  workspaceIdChars: 256,
})

/** Comment-length bounds; the editing limit itself is a setting. */
export const NOTE_LIMITS = Object.freeze({ min: 256, max: 32768, default: DEFAULT_SETTINGS.commentMaxChars })

/** Legacy 0.1.x fields whose values could live in the local compatibility cache. */
export const COMPAT_SETTINGS = Object.freeze([
  'commentDisplay', 'statusDisplay', 'statusCollapse', 'commentMaxChars',
] as const)

export type CompatSetting = typeof COMPAT_SETTINGS[number]

/** Host-schema-independent validation for values written to the compatibility cache. */
export function normalizeCompatValue(field: CompatSetting, value: unknown): unknown {
  switch (field) {
    case 'commentDisplay':
      return value === 'dialog' || value === 'popover' ? (value as CommentDisplayMode) : undefined
    case 'statusDisplay':
      return value === 'dialog' || value === 'popover' ? (value as StatusDisplayMode) : undefined
    case 'statusCollapse':
      return value === 'all' || value === 'top-folders' || value === 'subagents' ? (value as StatusCollapseMode) : undefined
    case 'commentMaxChars':
      return typeof value === 'number' && Number.isInteger(value) && value >= NOTE_LIMITS.min && value <= NOTE_LIMITS.max
        ? value
        : undefined
  }
}

/** The ordered PluginSettings field list used for schema completeness checks and tests. */
export const SETTINGS_FIELDS = Object.freeze([
  'featurePins', 'featureArchiveHiding', 'featureIndicators', 'featureRootIndicator',
  'featureSubagentActivity', 'featureFolderColors', 'folderColorTitle',
  'featureFolderIcons', 'folderIconColor', 'featureTags', 'featureComments', 'commentMarkdown', 'commentDisplay',
  'commentMaxChars', 'commentSyntaxHighlight', 'commentRightClickEdit', 'statusDisplay', 'statusCollapse', 'popoverMovement', 'settingsPreviews', 'previewMode',
  'palette', 'tagPalette', 'iconPalette',
] as const)

export const DEFAULT_ICON_KEYS: readonly IconKey[] = ICON_CATALOG.map(entry => entry.id)
