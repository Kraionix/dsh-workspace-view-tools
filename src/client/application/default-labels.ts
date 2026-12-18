/** Display-only localization for untouched built-in library labels. */

import { DEFAULT_ICONS, DEFAULT_PALETTE, DEFAULT_TAGS } from '../../shared/defaults.ts'
import type { Translate } from '../../shared/i18n.ts'
import type { IconEntry, PaletteEntry, TagEntry } from '../../shared/types.ts'

function lookup(defaultLabel: string, key: string, storedLabel: string, t: Translate): string {
  if (storedLabel !== defaultLabel) return storedLabel
  const translated = t(key)
  return translated === key ? storedLabel : translated
}

export function colorLabel(entry: PaletteEntry, t: Translate): string {
  const builtIn = DEFAULT_PALETTE.find(candidate => candidate.id === entry.id)
  return builtIn === undefined ? entry.label : lookup(builtIn.label, 'default.color.' + entry.id, entry.label, t)
}

export function tagLabel(entry: TagEntry, t: Translate): string {
  const builtIn = DEFAULT_TAGS.find(candidate => candidate.id === entry.id)
  return builtIn === undefined ? entry.label : lookup(builtIn.label, 'default.tag.' + entry.id, entry.label, t)
}

export function iconLabel(entry: IconEntry, t: Translate): string {
  const builtIn = DEFAULT_ICONS.find(candidate => candidate.id === entry.id)
  return builtIn === undefined ? entry.label : lookup(builtIn.label, 'default.icon.' + entry.id, entry.label, t)
}
