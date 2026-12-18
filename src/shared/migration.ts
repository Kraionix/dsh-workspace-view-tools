/** Version-1 browser/Config migration helpers. */

import { DEFAULT_PALETTE, DEFAULT_TAGS, normalizeCompatValue, type CompatSetting } from './defaults.ts'
import { normalizePaletteEntry, normalizeTagEntry } from './settings.ts'
import type { PaletteEntry, PluginSettings, TagEntry } from './types.ts'

/** The palette shipped through 0.1.4, upgraded only when untouched. */
export const LEGACY_DEFAULT_PALETTE: readonly PaletteEntry[] = Object.freeze([
  { id: 'indigo', label: 'Indigo', light: '#4b4fc4', dark: '#a5b4ff' },
  { id: 'violet', label: 'Violet', light: '#7c3aed', dark: '#c4b5fd' },
  { id: 'teal', label: 'Teal', light: '#0f766e', dark: '#5eead4' },
  { id: 'cyan', label: 'Cyan', light: '#0e7490', dark: '#67e8f9' },
  { id: 'rose', label: 'Rose', light: '#be123c', dark: '#fda4af' },
  { id: 'copper', label: 'Copper', light: '#9a542f', dark: '#e7b08c' },
  { id: 'slate', label: 'Slate', light: '#526273', dark: '#b0bec9' },
])

/** The tag palette shipped through 0.1.4, upgraded only when untouched. */
export const LEGACY_DEFAULT_TAGS: readonly TagEntry[] = Object.freeze([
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

function sameEntries<T extends { id: string; label: string }>(left: readonly T[], right: readonly T[]): boolean {
  return left.length === right.length && left.every((entry, index) => {
    const other = right[index]
    if (other === undefined || entry.id !== other.id) return false
    const a = entry as unknown as Record<string, unknown>
    const b = other as unknown as Record<string, unknown>
    return Object.keys(a).every(key => a[key] === b[key])
  })
}

export function isLegacyDefaultPalette(raw: unknown): boolean {
  if (!Array.isArray(raw)) return false
  const normalized = raw.map(normalizePaletteEntry)
  return normalized.every((entry): entry is PaletteEntry => entry !== undefined)
    && sameEntries(normalized, LEGACY_DEFAULT_PALETTE)
}

export function isLegacyDefaultTags(raw: unknown): boolean {
  if (!Array.isArray(raw)) return false
  const normalized = raw.map(normalizeTagEntry)
  return normalized.every((entry): entry is TagEntry => entry !== undefined)
    && sameEntries(normalized, LEGACY_DEFAULT_TAGS)
}

/** Upgrade untouched old default libraries; custom libraries are preserved verbatim. */
export function upgradeLegacyDefaults(settings: PluginSettings, raw: { palette?: unknown; tagPalette?: unknown }): PluginSettings {
  return {
    ...settings,
    palette: isLegacyDefaultPalette(raw.palette) ? DEFAULT_PALETTE.map(entry => ({ ...entry })) : settings.palette,
    tagPalette: isLegacyDefaultTags(raw.tagPalette) ? DEFAULT_TAGS.map(entry => ({ ...entry })) : settings.tagPalette,
  }
}

/** Apply validated 0.1.x compatibility-cache values over migrated settings. */
export function applyCompatSettings(settings: PluginSettings, compat: unknown): PluginSettings {
  if (compat === null || typeof compat !== 'object' || Array.isArray(compat)) return settings
  const source = compat as Record<string, unknown>
  const next = { ...settings }
  for (const field of ['commentDisplay', 'statusDisplay', 'statusCollapse', 'commentMaxChars'] as const satisfies readonly CompatSetting[]) {
    const value = normalizeCompatValue(field, source[field])
    if (value !== undefined) (next as unknown as Record<string, unknown>)[field] = value
  }
  return next
}
