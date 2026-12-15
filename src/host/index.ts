/** Host half: the Config schema and the auto-page suppression. */

import { Config } from './config.ts'

export { Config }

interface SettingsScope {
  settings: { configure(presentation: { auto?: boolean }, owner?: unknown): () => void }
  effect(run: () => () => void, label?: string): void
}

interface HostContext {
  readonly fiber: unknown
  inject(services: readonly string[], callback: (scope: SettingsScope) => void): void
}

/**
 * Suppress the generated settings page; the Client registers its own section
 * in the Settings shell (`settings.section`). This is the only Host work the
 * plugin needs.
 */
export function apply(ctx: HostContext): void {
  ctx.inject(['settings'], (scope) => {
    scope.effect(() => scope.settings.configure({ auto: false }, ctx.fiber))
  })
}
