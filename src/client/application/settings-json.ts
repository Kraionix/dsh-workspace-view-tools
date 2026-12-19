/** Pure helpers for the settings JSON editor, diff summary, and full-state import. */

import { parseSettingsStrict } from '../../shared/settings.ts'
import { validateStateDocument } from '../../shared/state.ts'
import type { PluginSettings, PluginStateDocument, ValidationIssue, WorkspaceMetadata } from '../../shared/types.ts'

export type SettingsJsonParse =
  | { readonly ok: true; readonly settings: PluginSettings }
  | { readonly ok: false; readonly parseError: boolean; readonly message: string; readonly line?: number; readonly issues: readonly ValidationIssue[] }

export function formatSettingsJson(settings: PluginSettings): string {
  return JSON.stringify(settings, null, 2) + '\n'
}

export function parseSettingsJson(text: string): SettingsJsonParse {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const position = /position (\d+)/.exec(message)
    const lineMatch = /line (\d+)/.exec(message)
    let line: number | undefined
    if (position !== null) line = text.slice(0, Number(position[1])).split('\n').length
    else if (lineMatch !== null) line = Math.max(1, Number(lineMatch[1]))
    return { ok: false, parseError: true, message, ...(line === undefined ? {} : { line }), issues: [] }
  }
  const result = parseSettingsStrict(raw)
  if (!result.ok) return { ok: false, parseError: false, message: 'invalid settings', issues: result.issues }
  return { ok: true, settings: result.settings }
}

export interface SettingsDiff {
  readonly changedKeys: readonly string[]
  readonly summary: readonly string[]
}

export function diffSettings(before: PluginSettings, after: PluginSettings): SettingsDiff {
  const changedKeys: string[] = []
  const summary: string[] = []
  for (const key of Object.keys(after) as (keyof PluginSettings)[]) {
    const a = before[key]
    const b = after[key]
    if (JSON.stringify(a) === JSON.stringify(b)) continue
    changedKeys.push(key)
    if (Array.isArray(a) && Array.isArray(b)) summary.push(key + ': ' + a.length + ' -> ' + b.length)
    else if (typeof a === 'boolean' && typeof b === 'boolean') summary.push(key + ': ' + a + ' -> ' + b)
    else summary.push(key + ': ' + String(a) + ' -> ' + String(b))
  }
  return { changedKeys, summary }
}

export interface PruneWarning {
  readonly colors: number
  readonly tags: number
  readonly icons: number
  readonly total: number
}

/** Predict workspace metadata references the Host will prune with a settings replace. */
export function predictPrunedReferences(
  workspaces: Readonly<Record<string, WorkspaceMetadata>> | undefined,
  settings: PluginSettings,
): PruneWarning {
  if (workspaces === undefined) return { colors: 0, tags: 0, icons: 0, total: 0 }
  const colors = new Set(settings.palette.map(entry => entry.id))
  const tags = new Set(settings.tagPalette.map(entry => entry.id))
  const icons = new Set(settings.iconPalette.map(entry => entry.id))
  let colorCount = 0
  let tagCount = 0
  let iconCount = 0
  for (const metadata of Object.values(workspaces)) {
    if (metadata.colorId !== undefined && !colors.has(metadata.colorId)) colorCount += 1
    if (metadata.tagId !== undefined && !tags.has(metadata.tagId)) tagCount += 1
    if (metadata.iconId !== undefined && !icons.has(metadata.iconId)) iconCount += 1
  }
  return { colors: colorCount, tags: tagCount, icons: iconCount, total: colorCount + tagCount + iconCount }
}

export type StateImportParse =
  | { readonly ok: true; readonly state: PluginStateDocument }
  | { readonly ok: false; readonly message: string; readonly issues: readonly ValidationIssue[] }

export function parseStateImport(text: string): StateImportParse {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : String(error), issues: [] }
  }
  const validated = validateStateDocument(raw)
  if (!validated.ok) return { ok: false, message: 'invalid state document', issues: validated.issues }
  return { ok: true, state: validated.state }
}

export function stateExportFilename(): string {
  return 'dsh-workspace-view-tools-state.json'
}
