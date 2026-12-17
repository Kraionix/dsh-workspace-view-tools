/** Normalization and field validation for the plugin settings. */

import { DEFAULT_SETTINGS, LIMITS, NOTE_LIMITS, normalizeCompatValue } from '../../shared/defaults.ts'
import { isHexColor, isValidId } from '../../shared/ids.ts'
import type { CommentDisplayMode, PaletteEntry, PluginSettings, StatusCollapseMode, StatusDisplayMode, TagEntry } from '../../shared/types.ts'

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
  const codepoints = [...glyph]
  if (codepoints.length === 0 || codepoints.length > 8 || /\s/.test(glyph)) return undefined
  return { id, label: trimmed, emoji: glyph }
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
 * Turn any Host-provided section into valid settings. Never throws: a
 * malformed field falls back to its default instead of blocking the plugin.
 */
export function normalizeSettings(raw: unknown): PluginSettings {
  const source = isRecord(raw) ? raw : {}
  const palette = normalizeList(source.palette, normalizePaletteEntry, LIMITS.paletteEntries, DEFAULT_SETTINGS.palette, false)
  const tagPalette = normalizeList(source.tagPalette, normalizeTagEntry, LIMITS.tagEntries, DEFAULT_SETTINGS.tagPalette, true)
  return {
    featurePins: bool(source.featurePins, DEFAULT_SETTINGS.featurePins),
    featureArchiveHiding: bool(source.featureArchiveHiding, DEFAULT_SETTINGS.featureArchiveHiding),
    featureIndicators: bool(source.featureIndicators, DEFAULT_SETTINGS.featureIndicators),
    featureRootIndicator: bool(source.featureRootIndicator, DEFAULT_SETTINGS.featureRootIndicator),
    featureSubagentActivity: bool(source.featureSubagentActivity, DEFAULT_SETTINGS.featureSubagentActivity),
    featureFolderColors: bool(source.featureFolderColors, DEFAULT_SETTINGS.featureFolderColors),
    folderColorGlyph: bool(source.folderColorGlyph, DEFAULT_SETTINGS.folderColorGlyph),
    folderColorTitle: bool(source.folderColorTitle, DEFAULT_SETTINGS.folderColorTitle),
    featureTags: bool(source.featureTags, DEFAULT_SETTINGS.featureTags),
    featureComments: bool(source.featureComments, DEFAULT_SETTINGS.featureComments),
    commentMarkdown: bool(source.commentMarkdown, DEFAULT_SETTINGS.commentMarkdown),
    commentDisplay: commentDisplay(source.commentDisplay, DEFAULT_SETTINGS.commentDisplay),
    commentMaxChars: commentMaxChars(source.commentMaxChars),
    statusDisplay: statusDisplay(source.statusDisplay, DEFAULT_SETTINGS.statusDisplay),
    statusCollapse: statusCollapse(source.statusCollapse, DEFAULT_SETTINGS.statusCollapse),
    palette,
    tagPalette,
  }
}

/** Field errors for the page; empty object means the entry may be saved. */
export interface PaletteErrors { label?: string; light?: string; dark?: string }
export interface TagErrors { label?: string; emoji?: string }

/** Whether a draft comment limit is a valid integer inside the supported range. */
export function isValidCommentMaxChars(value: number): boolean {
  return Number.isInteger(value) && value >= NOTE_LIMITS.min && value <= NOTE_LIMITS.max
}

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
  const glyph = entry.emoji.trim()
  if ([...glyph].length === 0 || [...glyph].length > 8 || /\s/.test(glyph)) errors.emoji = 'emoji'
  return errors
}
