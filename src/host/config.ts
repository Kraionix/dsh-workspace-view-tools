/** Host-side Config schema: flat, every field volatile so the Client sees it. */

import Schema from '@deepseek-ai/schemastery'
import { DEFAULT_PALETTE, DEFAULT_SETTINGS, DEFAULT_TAGS } from '../shared/defaults.ts'
import type { CommentDisplayMode, PaletteEntry, StatusCollapseMode, StatusDisplayMode, TagEntry } from '../shared/types.ts'

/** The live plugin settings as the Host stores them. */
export interface Config {
  featurePins: boolean
  featureArchiveHiding: boolean
  featureIndicators: boolean
  featureRootIndicator: boolean
  featureSubagentActivity: boolean
  featureFolderColors: boolean
  folderColorGlyph: boolean
  folderColorTitle: boolean
  featureTags: boolean
  featureComments: boolean
  commentMarkdown: boolean
  commentDisplay: CommentDisplayMode
  commentMaxChars: number
  statusDisplay: StatusDisplayMode
  statusCollapse: StatusCollapseMode
  palette: PaletteEntry[]
  tagPalette: TagEntry[]
}

/**
 * Types and defaults only. Semantic rules live in the Client's
 * `normalizeSettings`, so a hand-edited entry cannot stop the row from
 * activating; the Client drops it and falls back instead.
 */
export const Config = Schema.object({
  featurePins: Schema.boolean().default(true).volatile(),
  featureArchiveHiding: Schema.boolean().default(true).volatile(),
  featureIndicators: Schema.boolean().default(true).volatile(),
  featureRootIndicator: Schema.boolean().default(true).volatile(),
  featureSubagentActivity: Schema.boolean().default(true).volatile(),
  featureFolderColors: Schema.boolean().default(true).volatile(),
  folderColorGlyph: Schema.boolean().default(true).volatile(),
  folderColorTitle: Schema.boolean().default(true).volatile(),
  featureTags: Schema.boolean().default(true).volatile(),
  featureComments: Schema.boolean().default(true).volatile(),
  commentMarkdown: Schema.boolean().default(true).volatile(),
  commentDisplay: Schema.union([Schema.const('dialog'), Schema.const('popover')]).default('dialog').volatile(),
  commentMaxChars: Schema.number().default(DEFAULT_SETTINGS.commentMaxChars).volatile(),
  statusDisplay: Schema.union([Schema.const('dialog'), Schema.const('popover')]).default('popover').volatile(),
  statusCollapse: Schema.union([Schema.const('all'), Schema.const('top-folders'), Schema.const('subagents')]).default('subagents').volatile(),
  palette: Schema.array(Schema.object({
    id: Schema.string(),
    label: Schema.string(),
    light: Schema.string(),
    dark: Schema.string(),
  })).default(DEFAULT_PALETTE.map(entry => ({ ...entry }))).volatile(),
  tagPalette: Schema.array(Schema.object({
    id: Schema.string(),
    label: Schema.string(),
    emoji: Schema.string(),
  })).default(DEFAULT_TAGS.map(entry => ({ ...entry }))).volatile(),
})
