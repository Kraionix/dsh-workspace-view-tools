/** localStorage-backed preferences with the 2.2.0 key shapes. */

import { NOTE_LIMITS, STORAGE_KEYS } from '../../shared/defaults.ts'
import type { Note, Preferences } from '../../shared/types.ts'
import type { PreferencePort } from '../ports/preference-port.ts'

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function readJson(storage: StorageLike, key: string): unknown {
  try {
    const raw = storage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

function writeJson(storage: StorageLike, key: string, value: unknown): void {
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage may be full or disabled; the in-memory snapshot stays authoritative.
  }
}

function readPins(storage: StorageLike): string[] {
  const raw = readJson(storage, STORAGE_KEYS.pins)
  if (raw === null || typeof raw !== 'object') return []
  const order = (raw as { order?: unknown }).order
  if (!Array.isArray(order)) return []
  const seen = new Set<string>()
  const pins: string[] = []
  for (const value of order) {
    if (typeof value !== 'string' || value === '' || seen.has(value)) continue
    seen.add(value)
    pins.push(value)
  }
  return pins
}

function readColors(storage: StorageLike): Record<string, string> {
  const raw = readJson(storage, STORAGE_KEYS.colors)
  if (raw === null || typeof raw !== 'object') return {}
  const colors = (raw as { colors?: unknown }).colors
  if (colors === null || typeof colors !== 'object' || Array.isArray(colors)) return {}
  const result: Record<string, string> = {}
  for (const [workspaceId, colorId] of Object.entries(colors)) {
    if (workspaceId === '' || typeof colorId !== 'string' || colorId === '') continue
    result[workspaceId] = colorId
  }
  return result
}

function readTags(storage: StorageLike): Record<string, string> {
  const raw = readJson(storage, STORAGE_KEYS.tags)
  if (raw === null || typeof raw !== 'object') return {}
  const tags = (raw as { tags?: unknown }).tags
  if (tags === null || typeof tags !== 'object' || Array.isArray(tags)) return {}
  const result: Record<string, string> = {}
  for (const [workspaceId, tagId] of Object.entries(tags)) {
    if (workspaceId === '' || typeof tagId !== 'string' || tagId === '') continue
    result[workspaceId] = tagId
  }
  return result
}

function readNotes(storage: StorageLike): Record<string, Note> {
  const raw = readJson(storage, STORAGE_KEYS.notes)
  if (raw === null || typeof raw !== 'object') return {}
  const notes = (raw as { notes?: unknown }).notes
  if (notes === null || typeof notes !== 'object' || Array.isArray(notes)) return {}
  const result: Record<string, Note> = {}
  for (const [workspaceId, value] of Object.entries(notes)) {
    if (workspaceId === '' || value === null || typeof value !== 'object') continue
    const note = value as { text?: unknown; updatedAt?: unknown }
    if (typeof note.text !== 'string') continue
    const text = note.text.trim()
    if (text === '') continue
    result[workspaceId] = {
      text: text.slice(0, NOTE_LIMITS.max),
      updatedAt: typeof note.updatedAt === 'number' && Number.isFinite(note.updatedAt) ? note.updatedAt : 0,
    }
  }
  return result
}

function sameJson(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

/** Read once per change, write only the keys that moved. */
export class LocalPreferencePort implements PreferencePort {
  private readonly listeners = new Set<() => void>()
  private readonly storage: StorageLike
  private cached?: Preferences
  private readonly onStorage = (event: StorageEvent): void => {
    const key = event.key
    if (key === null) return
    if (key !== STORAGE_KEYS.pins && key !== STORAGE_KEYS.colors && key !== STORAGE_KEYS.tags && key !== STORAGE_KEYS.notes) return
    this.cached = undefined
    this.emit()
  }

  constructor(storage: StorageLike = localStorage) {
    this.storage = storage
    window.addEventListener('storage', this.onStorage)
  }

  read(): Preferences {
    if (this.cached === undefined) {
      this.cached = {
        pins: readPins(this.storage),
        colors: readColors(this.storage),
        tags: readTags(this.storage),
        notes: readNotes(this.storage),
      }
    }
    return this.cached
  }

  update(mutator: (current: Preferences) => Preferences): void {
    const current = this.read()
    const next = mutator(current)
    if (!sameJson(current.pins, next.pins)) writeJson(this.storage, STORAGE_KEYS.pins, { version: 1, order: next.pins })
    if (!sameJson(current.colors, next.colors)) writeJson(this.storage, STORAGE_KEYS.colors, { version: 1, colors: next.colors })
    if (!sameJson(current.tags, next.tags)) writeJson(this.storage, STORAGE_KEYS.tags, { version: 1, tags: next.tags })
    if (!sameJson(current.notes, next.notes)) writeJson(this.storage, STORAGE_KEYS.notes, { version: 1, notes: next.notes })
    this.cached = next
    this.emit()
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  dispose(): void {
    window.removeEventListener('storage', this.onStorage)
    this.listeners.clear()
  }

  private emit(): void {
    for (const listener of this.listeners) listener()
  }
}
