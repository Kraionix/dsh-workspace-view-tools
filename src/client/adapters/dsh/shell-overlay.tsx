/** Public shell overlay slot: plugin stylesheet and popovers. */

import React, { useSyncExternalStore, type ReactNode } from 'react'
import type { ClientContext } from '../../context.ts'
import { ROW_ID } from '../../../shared/identity.ts'

export interface ShellOverlaySource {
  readonly subscribe: (listener: () => void) => () => void
  readonly revision: () => number
  readonly renderOverlay: () => ReactNode
  readonly getStyles: () => string
}

function createShellOverlay(source: ShellOverlaySource) {
  function ShellOverlay(): ReactNode {
    useSyncExternalStore(source.subscribe, source.revision)
    return (
      <>
        <style data-wvt-style="" dangerouslySetInnerHTML={{ __html: source.getStyles() }} />
        {source.renderOverlay()}
      </>
    )
  }
  return { ShellOverlay }
}

/** Register the plugin's stylesheet and overlay host in the stock shell slot. */
export function registerShellOverlay(ctx: ClientContext, source: ShellOverlaySource): void {
  const { ShellOverlay } = createShellOverlay(source)
  ctx.effect(() => ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: `${ROW_ID}.overlay`,
    order: 100,
  }, ShellOverlay as never)), 'wvt: shell.overlay')
}
