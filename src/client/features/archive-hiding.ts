/** Archive-aware row hiding and dimming is projected in row-model; this module owns its toggle lifetime. */

import type { FeatureModule } from '../application/feature-types.ts'

export const archiveHidingModule: FeatureModule = {
  id: 'archive-hiding',
  apply() {
    return () => {}
  },
}
