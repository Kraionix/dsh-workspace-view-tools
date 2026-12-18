/** Runtime modules, keyed by the registry's feature ids. */

import type { FeatureModule } from '../application/feature-types.ts'
import { pinsModule } from './pins.tsx'
import { indicatorsModule } from './indicators.tsx'
import { folderColorsModule } from './folder-colors.tsx'
import { folderIconsModule } from './folder-icons.tsx'
import { tagsModule } from './tags.tsx'
import { commentsModule } from './comments.tsx'
import { archiveHidingModule } from './archive-hiding.ts'

export const FEATURE_MODULES: readonly FeatureModule[] = [
  pinsModule,
  indicatorsModule,
  folderColorsModule,
  folderIconsModule,
  tagsModule,
  commentsModule,
  archiveHidingModule,
]
