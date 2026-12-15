/** Contracts feature modules implement. */

import type { PluginSettings, RowModel } from '../../shared/types.ts'
import type { Translate } from '../../shared/i18n.ts'
import type { PreferencePort } from '../ports/preference-port.ts'
import type { FeatureActions } from './actions.ts'
import type { FeatureId } from './feature-registry.ts'
import type { MenuPort, SlotRegistryPort } from './slot-types.ts'

/** Feature id re-exported for module authors. */
export type { FeatureId }

export interface FeatureContext {
  readonly settings: PluginSettings
  readonly preferences: PreferencePort
  readonly t: Translate
  readonly slots: SlotRegistryPort
  readonly menus: MenuPort
  readonly actions: FeatureActions
  /** Current projection row, for menus that resolve after the last render. */
  getRow(workspaceId: string): RowModel | undefined
}

export interface FeatureModule {
  readonly id: FeatureId
  apply(context: FeatureContext): () => void
}
