/** One-time read of 0.1.x browser preference keys; never writes. */

import { NOTE_LIMITS, STORAGE_KEYS, COMPAT_SETTINGS, normalizeCompatValue, type CompatSetting } from '../../shared/defaults.ts'
import { validateCommentText } from '../../shared/text.ts'
import type { LegacyCompatSettings, LegacyImportPayload, Note } from '../../shared/types.ts'

type StorageLike = Pick<Storage, 'getItem'>

function readJson(storage: StorageLike, key: string): unknown {
  try {
    const raw = storage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

function readPins(storage: StorageLike): string[] {
  const raw = readJson(storage, STORAGE_KEYS.pins)
  if (raw === null || typeof raw !== 'object' || raw === undefined) return []
  const order = (raw as { order?: unknown }).order
  if (!Array.isArray(order)) return []
  const seen = new Set<string>()
  const pins: string[] = []
  for (const value of order) {
    if (typeof value !== 'string' || value === '' || value.length > 256 || seen.has(value)) continue
    seen.add(value)
    pins.push(value)
  }
  return pins
}

function readRecord(storage: StorageLike, key: string, field: 'colors' | 'tags'): Record<string, string> {
  const raw = readJson(storage, key)
  if (raw === null || typeof raw !== 'object' || raw === undefined) return {}
  const entries = (raw as Record<string, unknown>)[field]
  if (entries === null || typeof entries !== 'object' || Array.isArray(entries) || entries === undefined) return {}
  const result: Record<string, string> = {}
  for (const [workspaceId, value] of Object.entries(entries)) {
    if (workspaceId === '' || workspaceId.length > 256 || typeof value !== 'string' || value === '') continue
    result[workspaceId] = value
  }
  return result
}

function readNotes(storage: StorageLike): Record<string, Note> {
  const raw = readJson(storage, STORAGE_KEYS.notes)
  if (raw === null || typeof raw !== 'object' || raw === undefined) return {}
  const entries = (raw as { notes?: unknown }).notes
  if (entries === null || typeof entries !== 'object' || Array.isArray(entries) || entries === undefined) return {}
  const result: Record<string, Note> = {}
  for (const [workspaceId, value] of Object.entries(entries)) {
    if (workspaceId === '' || workspaceId.length > 256 || value === null || typeof value !== 'object') continue
    const note = value as { text?: unknown; updatedAt?: unknown }
    if (typeof note.text !== 'string') continue
    const validation = validateCommentText(note.text, NOTE_LIMITS.max)
    if (!validation.ok) continue
    result[workspaceId] = {
      text: validation.value,
      updatedAt: typeof note.updatedAt === 'number' && Number.isFinite(note.updatedAt) && note.updatedAt >= 0 ? Math.floor(note.updatedAt) : 0,
    }
  }
  return result
}

function readCompat(storage: StorageLike): LegacyCompatSettings {
  const result: Record<string, unknown> = {}
  const parsed = readJson(storage, STORAGE_KEYS.settingsCompat)
  if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const values = (parsed as { values?: unknown }).values
    if (values !== null && typeof values === 'object' && !Array.isArray(values)) {
      for (const field of COMPAT_SETTINGS) {
        const value = normalizeCompatValue(field, (values as Record<string, unknown>)[field])
        if (value !== undefined) result[field] = value
      }
    }
  }
  if (result.commentDisplay === undefined) {
    const legacy = readJson(storage, STORAGE_KEYS.commentDisplay)
    const value = legacy !== null && typeof legacy === 'object' && !Array.isArray(legacy)
      ? (legacy as { value?: unknown }).value
      : legacy
    const normalized = normalizeCompatValue('commentDisplay', value)
    if (normalized !== undefined) result.commentDisplay = normalized
  }
  return result as LegacyCompatSettings
}

/** Build the migration payload from old local keys; malformed values are dropped. */
export function readLegacyImportPayload(storage: StorageLike | undefined): LegacyImportPayload {
  if (storage === undefined) return { pins: [], colors: {}, tags: {}, notes: {} }
  try {
    return {
      pins: readPins(storage),
      colors: readRecord(storage, STORAGE_KEYS.colors, 'colors'),
      tags: readRecord(storage, STORAGE_KEYS.tags, 'tags'),
      notes: readNotes(storage),
      settingsCompat: readCompat(storage),
    }
  } catch {
    return { pins: [], colors: {}, tags: {}, notes: {} }
  }
}
