/** The single source of truth for feature switches. */

import type { PluginSettings } from '../../shared/types.ts'

export type FeatureId = 'pins' | 'archive-hiding' | 'indicators' | 'folder-colors' | 'folder-icons' | 'tags' | 'comments'

export type ToggleKey = 'featurePins' | 'featureArchiveHiding' | 'featureIndicators' | 'featureFolderColors' | 'featureFolderIcons' | 'featureTags' | 'featureComments'

export interface FeatureDefinition {
  readonly id: FeatureId
  readonly toggle: ToggleKey
  readonly requires?: readonly FeatureId[]
  readonly labelKey: string
  readonly descriptionKey: string
}

/** Runtime order is also the start order. */
export const FEATURES: readonly FeatureDefinition[] = Object.freeze([
  { id: 'pins', toggle: 'featurePins', labelKey: 'settings.pins', descriptionKey: 'settings.pinsHint' },
  { id: 'indicators', toggle: 'featureIndicators', labelKey: 'settings.indicators', descriptionKey: 'settings.indicatorsHint' },
  { id: 'folder-colors', toggle: 'featureFolderColors', labelKey: 'settings.colors', descriptionKey: 'settings.colorsHint' },
  { id: 'folder-icons', toggle: 'featureFolderIcons', labelKey: 'settings.icons', descriptionKey: 'settings.iconsHint' },
  { id: 'tags', toggle: 'featureTags', labelKey: 'settings.tags', descriptionKey: 'settings.tagsHint' },
  { id: 'comments', toggle: 'featureComments', labelKey: 'settings.comments', descriptionKey: 'settings.commentsHint' },
  { id: 'archive-hiding', toggle: 'featureArchiveHiding', labelKey: 'settings.archive', descriptionKey: 'settings.archiveHint' },
])

/** Features whose toggle is on, dependencies satisfied, in registry order. */
export function enabledFeatures(settings: PluginSettings): readonly FeatureId[] {
  const enabled = new Set<FeatureId>()
  for (const feature of FEATURES) {
    if (settings[feature.toggle] !== true) continue
    if ((feature.requires ?? []).some(id => !enabled.has(id))) continue
    enabled.add(feature.id)
  }
  return [...enabled]
}
