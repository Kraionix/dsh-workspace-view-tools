/** Authoritative Host state v2 validation and pure mutation semantics. */

import { DEFAULT_SETTINGS, LIMITS, NOTE_LIMITS, normalizeCompatValue } from './defaults.ts'
import { isIconKey } from './icons.ts'
import { isValidId } from './ids.ts'
import { applyCompatSettings } from './migration.ts'
import { parseSettingsStrict, normalizePaletteEntry, normalizeTagEntry, normalizeIconEntry } from './settings.ts'
import { truncateGraphemes, validateCommentText } from './text.ts'
import type {
  LegacyImportPayload, MutationApplyResult, Note, PluginSettings, PluginStateDocument, Preferences,
  PrunedReferences, StateMeta, StateMutation, ValidationIssue, WorkspaceId, WorkspaceMetadata, WorkspacePatch,
} from './types.ts'

type Raw = Record<string, unknown>

const isRecord = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function isWorkspaceId(value: unknown): value is WorkspaceId {
  return typeof value === 'string' && value.length > 0 && value.length <= LIMITS.workspaceIdChars && !/[\u0000-\u001f\u007f]/.test(value)
}

function cloneSettings(settings: PluginSettings): PluginSettings {
  return {
    ...settings,
    palette: settings.palette.map(entry => ({ ...entry })),
    tagPalette: settings.tagPalette.map(entry => ({ ...entry })),
    iconPalette: settings.iconPalette.map(entry => ({ ...entry })),
  }
}

function cloneMetadata(metadata: WorkspaceMetadata): WorkspaceMetadata {
  return {
    ...(metadata.colorId === undefined ? {} : { colorId: metadata.colorId }),
    ...(metadata.tagId === undefined ? {} : { tagId: metadata.tagId }),
    ...(metadata.iconId === undefined ? {} : { iconId: metadata.iconId }),
    ...(metadata.note === undefined ? {} : { note: { ...metadata.note } }),
  }
}

function cloneState(state: PluginStateDocument): PluginStateDocument {
  const workspaces: Record<string, WorkspaceMetadata> = {}
  for (const [id, metadata] of Object.entries(state.workspaces)) workspaces[id] = cloneMetadata(metadata)
  return {
    schemaVersion: 2,
    revision: state.revision,
    settings: cloneSettings(state.settings),
    pins: [...state.pins],
    workspaces,
    meta: { ...state.meta },
  }
}

/** State before the first persisted write; `meta.legacyLocalStorageMigrated` stays false until migration. */
export function createInitialState(settings: PluginSettings = DEFAULT_SETTINGS): PluginStateDocument {
  return {
    schemaVersion: 2,
    revision: 0,
    settings: cloneSettings(settings),
    pins: [],
    workspaces: {},
    meta: { legacyLocalStorageMigrated: false },
  }
}

/**
 * Fill fields introduced after the first 0.2.0 preview build when reading a
 * durable state document. Forward migration only; strict import stays strict.
 */
export function upgradeStoredStateDocument(raw: unknown): unknown {
  if (!isRecord(raw) || raw.schemaVersion !== 2 || !isRecord(raw.settings)) return raw
  const settings = raw.settings
  let migrated: Raw | undefined
  if (Object.hasOwn(settings, 'folderColorGlyph')) {
    migrated = { ...settings }
    const legacyGlyph = settings.folderColorGlyph
    delete migrated.folderColorGlyph
    if (!Object.hasOwn(settings, 'folderIconColor') && typeof legacyGlyph === 'boolean') {
      migrated.folderIconColor = legacyGlyph
    }
  }
  for (const field of ['folderIconColor', 'commentRightClickEdit', 'popoverMovement', 'previewMode'] as const) {
    if (Object.hasOwn(migrated ?? settings, field)) continue
    migrated ??= { ...settings }
    migrated[field] = DEFAULT_SETTINGS[field]
  }
  return migrated === undefined ? raw : { ...raw, settings: migrated }
}

function validateStoredNote(raw: unknown, path: string, issues: ValidationIssue[]): Note | undefined {
  if (!isRecord(raw)) {
    issues.push({ path, message: 'expected a comment object' })
    return undefined
  }
  for (const key of Object.keys(raw)) {
    if (key !== 'text' && key !== 'updatedAt') issues.push({ path: path + '.' + key, message: 'unknown field' })
  }
  if (typeof raw.text !== 'string') {
    issues.push({ path: path + '.text', message: 'expected a string' })
    return undefined
  }
  const validation = validateCommentText(raw.text, NOTE_LIMITS.max)
  if (!validation.ok) {
    for (const issue of validation.issues) issues.push({ path: path + '.text', message: issue })
  }
  if (typeof raw.updatedAt !== 'number' || !Number.isFinite(raw.updatedAt) || raw.updatedAt < 0) {
    issues.push({ path: path + '.updatedAt', message: 'expected a non-negative timestamp' })
  }
  if (!validation.ok || typeof raw.updatedAt !== 'number' || !Number.isFinite(raw.updatedAt) || raw.updatedAt < 0) return undefined
  return { text: validation.value, updatedAt: Math.floor(raw.updatedAt) }
}

function validateMeta(raw: unknown, issues: ValidationIssue[]): StateMeta | undefined {
  if (!isRecord(raw)) {
    issues.push({ path: 'meta', message: 'expected an object' })
    return undefined
  }
  for (const key of Object.keys(raw)) {
    if (key !== 'legacyLocalStorageMigrated' && key !== 'createdAt' && key !== 'updatedAt') {
      issues.push({ path: 'meta.' + key, message: 'unknown field' })
    }
  }
  if (typeof raw.legacyLocalStorageMigrated !== 'boolean') {
    issues.push({ path: 'meta.legacyLocalStorageMigrated', message: 'expected a boolean' })
  }
  for (const key of ['createdAt', 'updatedAt'] as const) {
    if (raw[key] !== undefined && (typeof raw[key] !== 'number' || !Number.isFinite(raw[key]) || raw[key] < 0)) {
      issues.push({ path: 'meta.' + key, message: 'expected a non-negative timestamp' })
    }
  }
  if (typeof raw.legacyLocalStorageMigrated !== 'boolean') return undefined
  return {
    legacyLocalStorageMigrated: raw.legacyLocalStorageMigrated,
    ...(typeof raw.createdAt === 'number' ? { createdAt: Math.floor(raw.createdAt) } : {}),
    ...(typeof raw.updatedAt === 'number' ? { updatedAt: Math.floor(raw.updatedAt) } : {}),
  }
}

function validatePins(raw: unknown, issues: ValidationIssue[]): string[] | undefined {
  if (!Array.isArray(raw)) {
    issues.push({ path: 'pins', message: 'expected an array' })
    return undefined
  }
  if (raw.length > LIMITS.pinEntries) issues.push({ path: 'pins', message: 'at most ' + LIMITS.pinEntries + ' entries' })
  const seen = new Set<string>()
  const pins: string[] = []
  raw.forEach((value, index) => {
    const path = 'pins[' + index + ']'
    if (!isWorkspaceId(value)) issues.push({ path, message: 'expected a Workspace id' })
    else if (seen.has(value)) issues.push({ path, message: 'duplicate Workspace id' })
    else {
      seen.add(value)
      pins.push(value)
    }
  })
  return pins
}

function validateWorkspaces(
  raw: unknown,
  settings: PluginSettings,
  issues: ValidationIssue[],
): Record<string, WorkspaceMetadata> | undefined {
  if (!isRecord(raw)) {
    issues.push({ path: 'workspaces', message: 'expected an object' })
    return undefined
  }
  const colors = new Set(settings.palette.map(entry => entry.id))
  const tags = new Set(settings.tagPalette.map(entry => entry.id))
  const icons = new Set(settings.iconPalette.map(entry => entry.id))
  const workspaces: Record<string, WorkspaceMetadata> = {}
  for (const [id, value] of Object.entries(raw)) {
    const path = 'workspaces.' + id
    if (!isWorkspaceId(id)) {
      issues.push({ path, message: 'invalid Workspace id' })
      continue
    }
    if (!isRecord(value)) {
      issues.push({ path, message: 'expected an object' })
      continue
    }
    for (const key of Object.keys(value)) {
      if (key !== 'colorId' && key !== 'tagId' && key !== 'iconId' && key !== 'note') {
        issues.push({ path: path + '.' + key, message: 'unknown field' })
      }
    }
    const metadata: WorkspaceMetadata = {}
    if (value.colorId !== undefined) {
      if (typeof value.colorId !== 'string' || !isValidId(value.colorId) || !colors.has(value.colorId)) {
        issues.push({ path: path + '.colorId', message: 'unknown colour' })
      } else metadata.colorId = value.colorId
    }
    if (value.tagId !== undefined) {
      if (typeof value.tagId !== 'string' || !isValidId(value.tagId) || !tags.has(value.tagId)) {
        issues.push({ path: path + '.tagId', message: 'unknown tag' })
      } else metadata.tagId = value.tagId
    }
    if (value.iconId !== undefined) {
      if (typeof value.iconId !== 'string' || !isValidId(value.iconId) || !icons.has(value.iconId)) {
        issues.push({ path: path + '.iconId', message: 'unknown icon' })
      } else metadata.iconId = value.iconId
    }
    if (value.note !== undefined) {
      const note = validateStoredNote(value.note, path + '.note', issues)
      if (note !== undefined) metadata.note = note
    }
    workspaces[id] = metadata
  }
  return workspaces
}

/** Strictly validate a complete state document (durable storage and full import). */
export function validateStateDocument(raw: unknown): MutationApplyResult {
  const issues: ValidationIssue[] = []
  if (!isRecord(raw)) return { ok: false, issues: [{ path: 'state', message: 'expected an object' }] }
  for (const key of ['schemaVersion', 'revision', 'settings', 'pins', 'workspaces', 'meta']) {
    if (!Object.hasOwn(raw, key)) issues.push({ path: key, message: 'required field is missing' })
  }
  for (const key of Object.keys(raw)) {
    if (!['schemaVersion', 'revision', 'settings', 'pins', 'workspaces', 'meta'].includes(key)) {
      issues.push({ path: key, message: 'unknown field' })
    }
  }
  if (raw.schemaVersion !== 2) issues.push({ path: 'schemaVersion', message: 'expected 2' })
  if (typeof raw.revision !== 'number' || !Number.isInteger(raw.revision) || raw.revision < 0) {
    issues.push({ path: 'revision', message: 'expected a non-negative integer' })
  }
  const settingsResult = parseSettingsStrict(raw.settings)
  if (!settingsResult.ok) {
    for (const issue of settingsResult.issues) issues.push({ path: 'settings.' + issue.path, message: issue.message })
  }
  const meta = validateMeta(raw.meta, issues)
  const pins = validatePins(raw.pins, issues)
  const workspaces = settingsResult.ok ? validateWorkspaces(raw.workspaces, settingsResult.settings, issues) : undefined
  if (issues.length > 0 || !settingsResult.ok || meta === undefined || pins === undefined || workspaces === undefined) {
    return { ok: false, issues }
  }
  return {
    ok: true,
    changed: true,
    state: {
      schemaVersion: 2,
      revision: raw.revision as number,
      settings: settingsResult.settings,
      pins,
      workspaces,
      meta,
    },
  }
}

/** Derive the row-projection preference view from Host state. */
export function preferencesOfState(state: PluginStateDocument): Preferences {
  const colors: Record<string, string> = {}
  const tags: Record<string, string> = {}
  const icons: Record<string, string> = {}
  const notes: Record<string, Note> = {}
  for (const [id, metadata] of Object.entries(state.workspaces)) {
    if (metadata.colorId !== undefined) colors[id] = metadata.colorId
    if (metadata.tagId !== undefined) tags[id] = metadata.tagId
    if (metadata.iconId !== undefined) icons[id] = metadata.iconId
    if (metadata.note !== undefined) notes[id] = { ...metadata.note }
  }
  return { pins: [...state.pins], colors, tags, icons, notes }
}

function pruneReferences(state: PluginStateDocument): PrunedReferences {
  const colors = new Set(state.settings.palette.map(entry => entry.id))
  const tags = new Set(state.settings.tagPalette.map(entry => entry.id))
  const icons = new Set(state.settings.iconPalette.map(entry => entry.id))
  const pruned = { colors: 0, tags: 0, icons: 0 }
  for (const [id, metadata] of Object.entries(state.workspaces)) {
    const next = cloneMetadata(metadata)
    if (next.colorId !== undefined && !colors.has(next.colorId)) {
      delete next.colorId
      pruned.colors += 1
    }
    if (next.tagId !== undefined && !tags.has(next.tagId)) {
      delete next.tagId
      pruned.tags += 1
    }
    if (next.iconId !== undefined && !icons.has(next.iconId)) {
      delete next.iconId
      pruned.icons += 1
    }
    if (Object.keys(next).length === 0) delete state.workspaces[id]
    else state.workspaces[id] = next
  }
  return pruned
}

function applyWorkspacePatch(
  state: PluginStateDocument,
  workspaceId: unknown,
  rawPatch: unknown,
  now: number,
  issues: ValidationIssue[],
): boolean {
  if (!isWorkspaceId(workspaceId)) {
    issues.push({ path: 'workspaceId', message: 'expected a Workspace id' })
    return false
  }
  if (!isRecord(rawPatch)) {
    issues.push({ path: 'patch', message: 'expected an object' })
    return false
  }
  for (const key of Object.keys(rawPatch)) {
    if (!['colorId', 'tagId', 'iconId', 'note'].includes(key)) {
      issues.push({ path: 'patch.' + key, message: 'unknown field' })
    }
  }
  const current = state.workspaces[workspaceId]
  const next = current === undefined ? {} : cloneMetadata(current)
  let changed = false
  const colors = new Set(state.settings.palette.map(entry => entry.id))
  const tags = new Set(state.settings.tagPalette.map(entry => entry.id))
  const icons = new Set(state.settings.iconPalette.map(entry => entry.id))
  const refs = [
    ['colorId', colors, 'colour'],
    ['tagId', tags, 'tag'],
    ['iconId', icons, 'icon'],
  ] as const
  for (const [field, library, label] of refs) {
    if (!Object.hasOwn(rawPatch, field)) continue
    const value = rawPatch[field]
    if (value === null) {
      if (next[field] !== undefined) { delete next[field]; changed = true }
    } else if (typeof value !== 'string' || !isValidId(value) || !library.has(value)) {
      issues.push({ path: 'patch.' + field, message: 'unknown ' + label })
    } else if (next[field] !== value) {
      next[field] = value
      changed = true
    }
  }
  if (Object.hasOwn(rawPatch, 'note')) {
    const value = rawPatch.note
    if (value === null) {
      if (next.note !== undefined) { delete next.note; changed = true }
    } else if (!isRecord(value) || typeof value.text !== 'string') {
      issues.push({ path: 'patch.note', message: 'expected { text } or null' })
    } else {
      for (const key of Object.keys(value)) {
        if (key !== 'text') issues.push({ path: 'patch.note.' + key, message: 'unknown field' })
      }
      const validation = validateCommentText(value.text, state.settings.commentMaxChars)
      if (!validation.ok) {
        for (const issue of validation.issues) issues.push({ path: 'patch.note.text', message: issue })
      } else {
        next.note = { text: validation.value, updatedAt: now }
        changed = true
      }
    }
  }
  if (issues.length > 0) return false
  if (!changed) return false
  if (Object.keys(next).length === 0) delete state.workspaces[workspaceId]
  else state.workspaces[workspaceId] = next
  return true
}

function applyLegacyImport(
  state: PluginStateDocument,
  rawLegacy: unknown,
  now: number,
  issues: ValidationIssue[],
): { changed: boolean } {
  if (!isRecord(rawLegacy)) {
    issues.push({ path: 'legacy', message: 'expected an object' })
    return { changed: false }
  }
  if (state.meta.legacyLocalStorageMigrated) return { changed: false }
  const colors = new Set(state.settings.palette.map(entry => entry.id))
  const tags = new Set(state.settings.tagPalette.map(entry => entry.id))
  const addPin = new Set(state.pins)
  if (Array.isArray(rawLegacy.pins)) {
    for (const value of rawLegacy.pins) {
      if (addPin.size >= LIMITS.pinEntries) break
      if (!isWorkspaceId(value) || addPin.has(value)) continue
      addPin.add(value)
      state.pins = [...state.pins, value]
    }
  }
  const metadataFor = (id: string): WorkspaceMetadata => {
    state.workspaces[id] ??= {}
    return state.workspaces[id]!
  }
  if (isRecord(rawLegacy.colors)) {
    for (const [id, value] of Object.entries(rawLegacy.colors)) {
      if (!isWorkspaceId(id) || typeof value !== 'string' || !colors.has(value)) continue
      const metadata = metadataFor(id)
      if (metadata.colorId === undefined) metadata.colorId = value
    }
  }
  if (isRecord(rawLegacy.tags)) {
    for (const [id, value] of Object.entries(rawLegacy.tags)) {
      if (!isWorkspaceId(id) || typeof value !== 'string' || !tags.has(value)) continue
      const metadata = metadataFor(id)
      if (metadata.tagId === undefined) metadata.tagId = value
    }
  }
  if (isRecord(rawLegacy.notes)) {
    for (const [id, value] of Object.entries(rawLegacy.notes)) {
      if (!isWorkspaceId(id) || !isRecord(value) || typeof value.text !== 'string') continue
      const validation = validateCommentText(value.text, NOTE_LIMITS.max)
      if (!validation.ok) continue
      const metadata = metadataFor(id)
      if (metadata.note !== undefined) continue
      const updatedAt = typeof value.updatedAt === 'number' && Number.isFinite(value.updatedAt) && value.updatedAt >= 0
        ? Math.floor(value.updatedAt)
        : 0
      metadata.note = { text: validation.value, updatedAt }
    }
  }
  // Drop metadata entries created with no surviving fields.
  for (const [id, metadata] of Object.entries(state.workspaces)) {
    if (Object.keys(metadata).length === 0) delete state.workspaces[id]
  }
  state.settings = applyCompatSettings(state.settings, rawLegacy.settingsCompat)
  state.meta = { ...state.meta, legacyLocalStorageMigrated: true }
  return { changed: true }
}

/**
 * Apply one mutation at a Host-provided slot. Never mutates the input state.
 * The Host serializes calls and fences writes by revision before invoking this.
 */
export function applyStateMutation(
  current: PluginStateDocument,
  mutation: StateMutation,
  now: number = Date.now(),
): MutationApplyResult {
  if (!isRecord(mutation) || typeof mutation.kind !== 'string') {
    return { ok: false, issues: [{ path: 'mutation', message: 'expected a mutation object' }] }
  }
  const issues: ValidationIssue[] = []
  const state = cloneState(current)
  let changed = true
  let pruned: PrunedReferences | undefined
  switch (mutation.kind) {
    case 'settings.replace': {
      const parsed = parseSettingsStrict(mutation.settings)
      if (!parsed.ok) return { ok: false, issues: parsed.issues }
      state.settings = parsed.settings
      pruned = pruneReferences(state)
      if (pruned.colors + pruned.tags + pruned.icons > 0) {
        // references were cleared atomically with the settings replacement
      }
      break
    }
    case 'workspace.patch': {
      const done = applyWorkspacePatch(state, mutation.workspaceId, mutation.patch, now, issues)
      if (issues.length > 0) return { ok: false, issues }
      changed = done
      break
    }
    case 'pins.replace': {
      const pins = validatePins(mutation.pins, issues)
      if (!pins || issues.length > 0) return { ok: false, issues }
      changed = JSON.stringify(pins) !== JSON.stringify(state.pins)
      state.pins = pins
      break
    }
    case 'legacy.import': {
      const result = applyLegacyImport(state, mutation.legacy, now, issues)
      if (issues.length > 0) return { ok: false, issues }
      changed = result.changed
      break
    }
    case 'state.import': {
      const parsed = validateStateDocument(mutation.state)
      if (!parsed.ok) return { ok: false, issues: parsed.issues }
      if (parsed.state.schemaVersion !== 2) return { ok: false, issues: [{ path: 'schemaVersion', message: 'unsupported schema version' }] }
      state.settings = parsed.state.settings
      state.pins = [...parsed.state.pins]
      state.workspaces = {}
      for (const [id, metadata] of Object.entries(parsed.state.workspaces)) state.workspaces[id] = cloneMetadata(metadata)
      state.meta = {
        ...parsed.state.meta,
        legacyLocalStorageMigrated: true,
        ...(parsed.state.meta.createdAt === undefined && state.meta.createdAt !== undefined ? { createdAt: state.meta.createdAt } : {}),
      }
      break
    }
    default:
      return { ok: false, issues: [{ path: 'kind', message: 'unknown mutation kind' }] }
  }
  if (!changed) return { ok: true, state: current, changed: false, ...(pruned === undefined ? {} : { pruned }) }
  state.revision = current.revision + 1
  state.meta = { ...state.meta, ...(state.meta.createdAt === undefined ? { createdAt: now } : {}), updatedAt: now }
  return { ok: true, state, changed: true, ...(pruned === undefined ? {} : { pruned }) }
}

/** Bounded read model used by the read-only agent tool. */
export interface BoundedComment {
  readonly workspaceId: string
  readonly workspaceTitle: string
  readonly comment: {
    readonly text: string
    readonly updatedAt: number
    readonly truncated: boolean
    readonly originalGraphemes: number
    readonly overLimit: boolean
  } | null
  readonly limit: number
}

export function readBoundedComment(
  state: PluginStateDocument,
  workspaceId: string,
  workspaceTitle: string,
): BoundedComment {
  const note = state.workspaces[workspaceId]?.note
  if (note === undefined) return { workspaceId, workspaceTitle, comment: null, limit: state.settings.commentMaxChars }
  const validation = validateCommentText(note.text, NOTE_LIMITS.max)
  const text = validation.ok ? validation.value : note.text.trim()
  const count = validation.graphemes
  const limit = state.settings.commentMaxChars
  const overLimit = count > limit
  const bounded = overLimit ? truncateGraphemes(text, limit) : text
  return {
    workspaceId,
    workspaceTitle,
    limit,
    comment: {
      text: bounded,
      updatedAt: note.updatedAt,
      truncated: overLimit,
      originalGraphemes: count,
      overLimit,
    },
  }
}

export type { LegacyImportPayload, PluginStateDocument, StateMutation, WorkspacePatch }
