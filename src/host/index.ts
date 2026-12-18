/** Host half: state service, authenticated route, read-only comment tool, and generated-page suppression. */

import { createCommentToolDefinition } from './comment-tool.ts'
import type { HostContext, HostScope } from './context.ts'
import { createStateRoute } from './http.ts'
import { HostStateStore } from './store.ts'
import { Config } from './config.ts'

export { Config }

/**
 * Mount durable plugin state, the owner-only state route, the agent comment
 * reader, and suppress the generated Config settings page (the Client owns the
 * Settings section).
 */
export function apply(ctx: HostContext, config?: unknown): void {
  const store = new HostStateStore(config, ctx.logger)

  ctx.inject(['storageDomain'], (scope: HostScope) => {
    const storageDomain = scope.storageDomain
    if (storageDomain === undefined) return
    scope.effect(() => {
      store.start(storageDomain)
      return () => { void store.close() }
    }, 'wvt: state storage')
  })

  ctx.inject(['connection'], (scope: HostScope) => {
    const connection = scope.connection
    if (connection === undefined) return
    scope.effect(() => connection.fetch.register(createStateRoute(store)), 'wvt: state route')
  })

  ctx.inject(['tools', 'workspaceRegistry'], (scope: HostScope) => {
    const tools = scope.tools
    const workspaces = scope.workspaceRegistry
    if (tools === undefined || workspaces === undefined) return
    scope.effect(() => tools.register(createCommentToolDefinition(store, workspaces)), 'wvt: comment tool')
  })

  ctx.inject(['settings'], (scope: HostScope) => {
    const settings = scope.settings
    if (settings === undefined) return
    scope.effect(() => settings.configure({ auto: false }, ctx.fiber), 'wvt: auto page')
  })
}
