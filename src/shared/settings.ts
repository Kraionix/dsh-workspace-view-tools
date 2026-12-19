/** Settings normalization and strict validation shared by Host and Client. */

import { DEFAULT_ICONS, DEFAULT_PALETTE, DEFAULT_SETTINGS, DEFAULT_TAGS, LIMITS, NOTE_LIMITS, SETTINGS_FIELDS, normalizeCompatValue } from './defaults.ts'
import { isIconKey } from './icons.ts'
import { isHexColor, isValidId } from './ids.ts'
import { isSingleEmojiGrapheme } from './text.ts'
import type { CommentDisplayMode, IconEntry, OverlayMovementMode, PaletteEntry, PluginSettings, PreviewDisplayMode, StatusCollapseMode, StatusDisplayMode, TagEntry, ValidationIssue } from './types.ts'

type Raw = Record<string, unknown>

const isRecord = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const bool = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback

const commentDisplay = (value: unknown, fallback: CommentDisplayMode): CommentDisplayMode =>
  value === 'dialog' || value === 'popover' ? value : fallback

const statusDisplay = (value: unknown, fallback: StatusDisplayMode): StatusDisplayMode =>
  value === 'dialog' || value === 'popover' ? value : fallback

const statusCollapse = (value: unknown, fallback: StatusCollapseMode): StatusCollapseMode =>
  value === 'all' || value === 'top-folders' || value === 'subagents' ? value : fallback

const overlayMovement = (value: unknown, fallback: OverlayMovementMode): OverlayMovementMode =>
  value === 'free' || value === 'fixed' ? value : fallback

const previewDisplay = (value: unknown, fallback: PreviewDisplayMode): PreviewDisplayMode =>
  value === 'always' || value === 'hover' ? value : fallback

const commentMaxChars = (value: unknown): number =>
  normalizeCompatValue('commentMaxChars', value) as number | undefined ?? DEFAULT_SETTINGS.commentMaxChars

/** Normalize one colour entry; return undefined when any field is invalid. */
export function normalizePaletteEntry(raw: unknown): PaletteEntry | undefined {
  if (!isRecord(raw)) return undefined
  const { id, label, light, dark } = raw
  if (typeof id !== 'string' || !isValidId(id)) return undefined
  if (typeof label !== 'string') return undefined
  const trimmed = label.trim()
  if (trimmed.length === 0 || trimmed.length > LIMITS.labelChars) return undefined
  if (typeof light !== 'string' || !isHexColor(light)) return undefined
  if (typeof dark !== 'string' || !isHexColor(dark)) return undefined
  return { id, label: trimmed, light: light.toLowerCase(), dark: dark.toLowerCase() }
}

/** Normalize one tag entry; return undefined when any field is invalid. */
export function normalizeTagEntry(raw: unknown): TagEntry | undefined {
  if (!isRecord(raw)) return undefined
  const { id, label, emoji } = raw
  if (typeof id !== 'string' || !isValidId(id)) return undefined
  if (typeof label !== 'string') return undefined
  const trimmed = label.trim()
  if (trimmed.length === 0 || trimmed.length > LIMITS.labelChars) return undefined
  if (typeof emoji !== 'string') return undefined
  const glyph = emoji.trim()
  if (!isSingleEmojiGrapheme(glyph)) return undefined
  return { id, label: trimmed, emoji: glyph }
}

/** Normalize one folder-icon palette entry; return undefined when invalid. */
export function normalizeIconEntry(raw: unknown): IconEntry | undefined {
  if (!isRecord(raw)) return undefined
  const { id, label, icon } = raw
  if (typeof id !== 'string' || !isValidId(id)) return undefined
  if (typeof label !== 'string') return undefined
  const trimmed = label.trim()
  if (trimmed.length === 0 || trimmed.length > LIMITS.labelChars) return undefined
  if (!isIconKey(icon)) return undefined
  return { id, label: trimmed, icon }
}

function normalizeList<T>(
  raw: unknown,
  normalize: (value: unknown) => T | undefined,
  limit: number,
  fallback: readonly T[],
  keepEmpty: boolean,
): readonly T[] {
  if (!Array.isArray(raw)) return fallback
  const seen = new Set<string>()
  const entries: T[] = []
  for (const value of raw) {
    const entry = normalize(value)
    if (entry === undefined) continue
    const id = (entry as { id: string }).id
    if (seen.has(id)) continue
    seen.add(id)
    entries.push(entry)
    if (entries.length >= limit) break
  }
  if (entries.length === 0 && !keepEmpty && raw.length > 0) return fallback
  return entries
}

/**
 * Turn any stored/legacy settings section into valid settings. Never throws: a
 * malformed field falls back to its default instead of blocking the plugin.
 */
export function normalizeSettings(raw: unknown): PluginSettings {
  const source = isRecord(raw) ? raw : {}
  const palette = normalizeList(source.palette, normalizePaletteEntry, LIMITS.paletteEntries, DEFAULT_SETTINGS.palette, false)
  const tagPalette = normalizeList(source.tagPalette, normalizeTagEntry, LIMITS.tagEntries, DEFAULT_SETTINGS.tagPalette, true)
  const iconPalette = normalizeList(source.iconPalette, normalizeIconEntry, LIMITS.iconEntries, DEFAULT_SETTINGS.iconPalette, true)
  return {
    featurePins: bool(source.featurePins, DEFAULT_SETTINGS.featurePins),
    featureArchiveHiding: bool(source.featureArchiveHiding, DEFAULT_SETTINGS.featureArchiveHiding),
    featureIndicators: bool(source.featureIndicators, DEFAULT_SETTINGS.featureIndicators),
    featureRootIndicator: bool(source.featureRootIndicator, DEFAULT_SETTINGS.featureRootIndicator),
    featureSubagentActivity: bool(source.featureSubagentActivity, DEFAULT_SETTINGS.featureSubagentActivity),
    featureFolderColors: bool(source.featureFolderColors, DEFAULT_SETTINGS.featureFolderColors),
    folderColorTitle: bool(source.folderColorTitle, DEFAULT_SETTINGS.folderColorTitle),
    featureFolderIcons: bool(source.featureFolderIcons, DEFAULT_SETTINGS.featureFolderIcons),
    folderIconColor: bool(source.folderIconColor, DEFAULT_SETTINGS.folderIconColor),
    featureTags: bool(source.featureTags, DEFAULT_SETTINGS.featureTags),
    featureComments: bool(source.featureComments, DEFAULT_SETTINGS.featureComments),
    commentMarkdown: bool(source.commentMarkdown, DEFAULT_SETTINGS.commentMarkdown),
    commentDisplay: commentDisplay(source.commentDisplay, DEFAULT_SETTINGS.commentDisplay),
    commentMaxChars: commentMaxChars(source.commentMaxChars),
    commentSyntaxHighlight: bool(source.commentSyntaxHighlight, DEFAULT_SETTINGS.commentSyntaxHighlight),
    commentRightClickEdit: bool(source.commentRightClickEdit, DEFAULT_SETTINGS.commentRightClickEdit),
    statusDisplay: statusDisplay(source.statusDisplay, DEFAULT_SETTINGS.statusDisplay),
    statusCollapse: statusCollapse(source.statusCollapse, DEFAULT_SETTINGS.statusCollapse),
    popoverMovement: overlayMovement(source.popoverMovement, DEFAULT_SETTINGS.popoverMovement),
    settingsPreviews: bool(source.settingsPreviews, DEFAULT_SETTINGS.settingsPreviews),
    previewMode: previewDisplay(source.previewMode, DEFAULT_SETTINGS.previewMode),
    palette,
    tagPalette,
    iconPalette,
  }
}

/** Whether a draft comment limit is a valid integer inside the supported range. */
export function isValidCommentMaxChars(value: number): boolean {
  return Number.isInteger(value) && value >= NOTE_LIMITS.min && value <= NOTE_LIMITS.max
}

export interface PaletteErrors { label?: string; light?: string; dark?: string }
export interface TagErrors { label?: string; emoji?: string }
export interface IconErrors { label?: string; id?: string }

export function validatePaletteDraft(entry: PaletteEntry, others: readonly string[]): PaletteErrors {
  const errors: PaletteErrors = {}
  const label = entry.label.trim()
  if (label.length === 0 || label.length > LIMITS.labelChars) errors.label = 'label'
  if (!isValidId(entry.id) || others.includes(entry.id)) errors.label = 'id'
  if (!isHexColor(entry.light)) errors.light = 'hex'
  if (!isHexColor(entry.dark)) errors.dark = 'hex'
  return errors
}

export function validateTagDraft(entry: TagEntry, others: readonly string[]): TagErrors {
  const errors: TagErrors = {}
  const label = entry.label.trim()
  if (label.length === 0 || label.length > LIMITS.labelChars) errors.label = 'label'
  if (!isValidId(entry.id) || others.includes(entry.id)) errors.label = 'id'
  if (!isSingleEmojiGrapheme(entry.emoji)) errors.emoji = 'emoji'
  return errors
}

export function validateIconDraft(entry: IconEntry, others: readonly string[]): IconErrors {
  const errors: IconErrors = {}
  const label = entry.label.trim()
  if (label.length === 0 || label.length > LIMITS.labelChars) errors.label = 'label'
  if (!isValidId(entry.id)) errors.id = 'id'
  if (others.includes(entry.id)) errors.id = 'duplicate'
  if (!isIconKey(entry.icon)) errors.label = 'icon'
  return errors
}

export type SettingsParseResult =
  | { readonly ok: true; readonly settings: PluginSettings }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] }

const BOOLEAN_FIELDS = [
  'featurePins', 'featureArchiveHiding', 'featureIndicators', 'featureRootIndicator',
  'featureSubagentActivity', 'featureFolderColors', 'folderColorTitle',
  'featureFolderIcons', 'folderIconColor', 'featureTags', 'featureComments', 'commentMarkdown', 'commentSyntaxHighlight',
  'commentRightClickEdit',
  'settingsPreviews',
] as const

const ENUM_FIELDS: readonly { field: 'commentDisplay' | 'statusDisplay' | 'statusCollapse' | 'popoverMovement' | 'previewMode'; values: readonly string[] }[] = [
  { field: 'commentDisplay', values: ['dialog', 'popover'] },
  { field: 'statusDisplay', values: ['dialog', 'popover'] },
  { field: 'statusCollapse', values: ['all', 'top-folders', 'subagents'] },
  { field: 'popoverMovement', values: ['free', 'fixed'] },
  { field: 'previewMode', values: ['always', 'hover'] },
]

const PALETTE_KEYS = ['id', 'label', 'light', 'dark'] as const
const TAG_KEYS = ['id', 'label', 'emoji'] as const
const ICON_KEYS_ALLOWED = ['id', 'label', 'icon'] as const

function checkUnknown(raw: Raw, allowed: readonly string[], path: string, issues: ValidationIssue[]): void {
  for (const key of Object.keys(raw)) {
    if (!allowed.includes(key)) issues.push({ path: path === '' ? key : path + '.' + key, message: 'unknown field' })
  }
}

function validateListStrict<T>(
  raw: unknown,
  path: string,
  max: number,
  allowedKeys: readonly string[],
  validate: (entry: Raw, entryPath: string, seen: Set<string>, issues: ValidationIssue[]) => T | undefined,
  issues: ValidationIssue[],
): T[] | undefined {
  if (!Array.isArray(raw)) {
    issues.push({ path, message: 'expected an array' })
    return undefined
  }
  if (raw.length > max) issues.push({ path, message: 'at most ' + max + ' entries' })
  const seen = new Set<string>()
  const entries: T[] = []
  raw.forEach((value, index) => {
    const entryPath = path + '[' + index + ']'
    if (!isRecord(value)) {
      issues.push({ path: entryPath, message: 'expected an object' })
      return
    }
    checkUnknown(value, allowedKeys, entryPath, issues)
    const entry = validate(value, entryPath, seen, issues)
    if (entry !== undefined) entries.push(entry)
  })
  return entries
}

function readLabel(raw: Raw, path: string, issues: ValidationIssue[]): string | undefined {
  if (typeof raw.label !== 'string') {
    issues.push({ path: path + '.label', message: 'expected a string' })
    return undefined
  }
  const label = raw.label.trim()
  if (label.length === 0 || label.length > LIMITS.labelChars) {
    issues.push({ path: path + '.label', message: 'must be 1-' + LIMITS.labelChars + ' characters' })
    return undefined
  }
  return label
}

function readId(raw: Raw, path: string, seen: Set<string>, issues: ValidationIssue[]): string | undefined {
  if (typeof raw.id !== 'string' || !isValidId(raw.id)) {
    issues.push({ path: path + '.id', message: 'must be a lower-case id' })
    return undefined
  }
  if (seen.has(raw.id)) {
    issues.push({ path: path + '.id', message: 'duplicate id' })
    return undefined
  }
  seen.add(raw.id)
  return raw.id
}

/** Strictly validate a raw settings object (raw JSON editor and state import). */
export function parseSettingsStrict(raw: unknown): SettingsParseResult {
  if (!isRecord(raw)) return { ok: false, issues: [{ path: 'settings', message: 'expected an object' }] }
  const issues: ValidationIssue[] = []
  checkUnknown(raw, SETTINGS_FIELDS, '', issues)
  for (const field of SETTINGS_FIELDS) {
    if (!Object.hasOwn(raw, field)) issues.push({ path: field, message: 'required field is missing' })
  }
  for (const field of BOOLEAN_FIELDS) {
    if (Object.hasOwn(raw, field) && typeof raw[field] !== 'boolean') issues.push({ path: field, message: 'expected a boolean' })
  }
  for (const { field, values } of ENUM_FIELDS) {
    if (Object.hasOwn(raw, field) && (typeof raw[field] !== 'string' || !values.includes(raw[field] as string))) {
      issues.push({ path: field, message: 'expected one of: ' + values.join(', ') })
    }
  }
  if (Object.hasOwn(raw, 'commentMaxChars') && (typeof raw.commentMaxChars !== 'number' || !isValidCommentMaxChars(raw.commentMaxChars))) {
    issues.push({ path: 'commentMaxChars', message: 'expected a whole number from ' + NOTE_LIMITS.min + ' to ' + NOTE_LIMITS.max })
  }
  const palette = validateListStrict<PaletteEntry>(raw.palette, 'palette', LIMITS.paletteEntries, PALETTE_KEYS, (entry, path, seen, list) => {
    const id = readId(entry, path, seen, list)
    const label = readLabel(entry, path, list)
    const light = typeof entry.light === 'string' && isHexColor(entry.light) ? entry.light.toLowerCase() : undefined
    const dark = typeof entry.dark === 'string' && isHexColor(entry.dark) ? entry.dark.toLowerCase() : undefined
    if (light === undefined) list.push({ path: path + '.light', message: 'expected a six-digit hex colour' })
    if (dark === undefined) list.push({ path: path + '.dark', message: 'expected a six-digit hex colour' })
    return id !== undefined && label !== undefined && light !== undefined && dark !== undefined ? { id, label, light, dark } : undefined
  }, issues)
  const tagPalette = validateListStrict<TagEntry>(raw.tagPalette, 'tagPalette', LIMITS.tagEntries, TAG_KEYS, (entry, path, seen, list) => {
    const id = readId(entry, path, seen, list)
    const label = readLabel(entry, path, list)
    let emoji: string | undefined
    if (typeof entry.emoji !== 'string' || !isSingleEmojiGrapheme(entry.emoji)) {
      list.push({ path: path + '.emoji', message: 'expected exactly one emoji' })
    } else emoji = entry.emoji.trim()
    return id !== undefined && label !== undefined && emoji !== undefined ? { id, label, emoji } : undefined
  }, issues)
  const iconPalette = validateListStrict<IconEntry>(raw.iconPalette, 'iconPalette', LIMITS.iconEntries, ICON_KEYS_ALLOWED, (entry, path, seen, list) => {
    const id = readId(entry, path, seen, list)
    const label = readLabel(entry, path, list)
    let icon: IconEntry['icon'] | undefined
    if (!isIconKey(entry.icon)) list.push({ path: path + '.icon', message: 'unknown built-in icon' })
    else icon = entry.icon
    return id !== undefined && label !== undefined && icon !== undefined ? { id, label, icon } : undefined
  }, issues)
  if (issues.length > 0 || palette === undefined || tagPalette === undefined || iconPalette === undefined) {
    return { ok: false, issues }
  }
  return {
    ok: true,
    settings: {
      featurePins: raw.featurePins as boolean,
      featureArchiveHiding: raw.featureArchiveHiding as boolean,
      featureIndicators: raw.featureIndicators as boolean,
      featureRootIndicator: raw.featureRootIndicator as boolean,
      featureSubagentActivity: raw.featureSubagentActivity as boolean,
      featureFolderColors: raw.featureFolderColors as boolean,
      folderColorTitle: raw.folderColorTitle as boolean,
      featureFolderIcons: raw.featureFolderIcons as boolean,
      folderIconColor: raw.folderIconColor as boolean,
      featureTags: raw.featureTags as boolean,
      featureComments: raw.featureComments as boolean,
      commentMarkdown: raw.commentMarkdown as boolean,
      commentDisplay: raw.commentDisplay as CommentDisplayMode,
      commentMaxChars: raw.commentMaxChars as number,
      commentSyntaxHighlight: raw.commentSyntaxHighlight as boolean,
      commentRightClickEdit: raw.commentRightClickEdit as boolean,
      statusDisplay: raw.statusDisplay as StatusDisplayMode,
      statusCollapse: raw.statusCollapse as StatusCollapseMode,
      popoverMovement: raw.popoverMovement as OverlayMovementMode,
      settingsPreviews: raw.settingsPreviews as boolean,
      previewMode: raw.previewMode as PreviewDisplayMode,
      palette,
      tagPalette,
      iconPalette,
    },
  }
}

export { DEFAULT_ICONS, DEFAULT_PALETTE, DEFAULT_TAGS }
