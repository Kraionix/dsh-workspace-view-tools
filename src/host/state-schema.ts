/** Zod adapter for storageDomain; delegates to the single shared state validator. */

import { createInitialState, upgradeStoredStateDocument, validateStateDocument } from '../shared/state.ts'
import type { PluginStateDocument } from '../shared/types.ts'
import { z } from 'zod'

const stateSchema = z.custom<PluginStateDocument>(
  value => validateStateDocument(upgradeStoredStateDocument(value)).ok,
  { message: 'Invalid workspace view tools state document' },
)

/** One domain, one global record; names match storage UNIT_NAME_RE. */
export const STATE_DOMAIN_SPEC = Object.freeze({
  name: 'workspace_view_tools_state',
  version: 1,
  tables: {},
  global: {
    schema: stateSchema,
    initial: createInitialState(),
  },
})
