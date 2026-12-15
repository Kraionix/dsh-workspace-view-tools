/** Client entry: create one runtime for the client plugin's lifetime. */

import type { ClientContext } from './context.ts'
import { Runtime } from './composition/runtime.tsx'

export const inject = ['slots', 'locale', 'configForms', 'contextMenus', 'workspaces', 'sessions', 'uiSession', 'uiSession.sessionStatus', 'uiWorkspace', 'modules']

export function apply(ctx: ClientContext): void {
  const runtime = new Runtime(ctx)
  runtime.start()
  ctx.effect(() => () => runtime.dispose(), 'wvt: runtime')
}
