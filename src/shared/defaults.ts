/** Default settings, limits, and storage keys. Both halves import this file. */

import type { CommentDisplayMode, PaletteEntry, PluginSettings, StatusCollapseMode, StatusDisplayMode, TagEntry, ViewState } from './types.ts'

/** The seven folder colours shipped by 2.2.0, unchanged. */
export const DEFAULT_PALETTE: readonly PaletteEntry[] = Object.freeze([
  { id: 'indigo', label: 'Indigo', light: '#4b4fc4', dark: '#a5b4ff' },
  { id: 'violet', label: 'Violet', light: '#7c3aed', dark: '#c4b5fd' },
  { id: 'teal', label: 'Teal', light: '#0f766e', dark: '#5eead4' },
  { id: 'cyan', label: 'Cyan', light: '#0e7490', dark: '#67e8f9' },
  { id: 'rose', label: 'Rose', light: '#be123c', dark: '#fda4af' },
  { id: 'copper', label: 'Copper', light: '#9a542f', dark: '#e7b08c' },
  { id: 'slate', label: 'Slate', light: '#526273', dark: '#b0bec9' },
])

/** The ten emoji tags shipped by 2.2.0, unchanged. */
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
])

export const DEFAULT_SETTINGS: PluginSettings = Object.freeze({
  featurePins: true,
  featureArchiveHiding: true,
  featureIndicators: true,
  featureRootIndicator: true,
  featureSubagentActivity: true,
  featureFolderColors: true,
  folderColorGlyph: true,
  folderColorTitle: true,
  featureTags: true,
  featureComments: true,
  commentMarkdown: true,
  commentDisplay: 'dialog',
  commentMaxChars: 8192,
  statusDisplay: 'popover',
  statusCollapse: 'subagents',
  palette: DEFAULT_PALETTE,
  tagPalette: DEFAULT_TAGS,
})

export const DEFAULT_VIEW: ViewState = Object.freeze({ groupBy: 'workspace', archivedFilter: 'default' })

/** Local preference keys and the comment-display compatibility cache. */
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
  labelChars: 40,
  statusRows: 50,
})

/** Comment-length bounds; the editing limit itself is a setting. */
export const NOTE_LIMITS = Object.freeze({ min: 256, max: 32768, default: DEFAULT_SETTINGS.commentMaxChars })

/** Settings whose values may be held in the local compatibility cache when a running Host schema predates them. */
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

/** The ordered PluginSettings field list used to build one write batch. */
export const SETTINGS_FIELDS = Object.freeze([
  'featurePins', 'featureArchiveHiding', 'featureIndicators', 'featureRootIndicator',
  'featureSubagentActivity', 'featureFolderColors', 'folderColorGlyph', 'folderColorTitle',
  'featureTags', 'featureComments', 'commentMarkdown', 'commentDisplay', 'commentMaxChars',
  'statusDisplay', 'statusCollapse', 'palette', 'tagPalette',
] as const)
