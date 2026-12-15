/** Fixed layout order for the resting cluster and the hover pin action. */

import type { SlotName } from '../application/slot-types.ts'

export const PROJECTION_SLOTS: { resting: readonly SlotName[]; action: readonly SlotName[] } = {
  resting: ['resting.status', 'resting.tag', 'resting.comment', 'resting.pinIndicator'],
  action: ['action.pin'],
}
