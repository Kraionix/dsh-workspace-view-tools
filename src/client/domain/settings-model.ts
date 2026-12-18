/** Client-facing re-exports of the shared settings model. */

export {
  DEFAULT_ICONS, DEFAULT_PALETTE, DEFAULT_TAGS, isValidCommentMaxChars, normalizeIconEntry,
  normalizePaletteEntry, normalizeSettings, normalizeTagEntry, parseSettingsStrict,
  validateIconDraft, validatePaletteDraft, validateTagDraft,
} from '../../shared/settings.ts'
export type { IconErrors, PaletteErrors, TagErrors, SettingsParseResult } from '../../shared/settings.ts'
