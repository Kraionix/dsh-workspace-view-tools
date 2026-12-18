/** Owner-only exact Fetch route for the plugin state document. */

import { validateStateDocument } from '../shared/state.ts'
import type { StateMutation } from '../shared/types.ts'
import type { HostFetchRoute } from './context.ts'
import type { HostMutationResult, HostStateStore } from './store.ts'

export const STATE_ROUTE_PATH = '/api/workspace-view-tools/state'
const MAX_BODY_BYTES = 2 * 1024 * 1024

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function unavailable(message: string): Response {
  return json(503, { ok: false, error: 'unavailable', message })
}

function validBaseRevision(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

export function createStateRoute(store: HostStateStore): HostFetchRoute {
  return {
    path: STATE_ROUTE_PATH,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: async (request: Request): Promise<Response> => {
      if (request.method === 'GET') {
        const ready = await store.whenReady()
        if (!ready.ok) return unavailable(ready.message)
        return json(200, { ok: true, state: ready.state })
      }
      if (request.method !== 'POST') return json(405, { ok: false, error: 'method' })
      const text = await request.text()
      if (text.length > MAX_BODY_BYTES) return json(413, { ok: false, error: 'invalid', issues: [{ path: 'body', message: 'request body is too large' }] })
      let parsed: unknown
      try {
        parsed = JSON.parse(text) as unknown
      } catch {
        return json(400, { ok: false, error: 'invalid', issues: [{ path: 'body', message: 'invalid JSON' }] })
      }
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return json(400, { ok: false, error: 'invalid', issues: [{ path: 'body', message: 'expected an object' }] })
      }
      const payload = parsed as { baseRevision?: unknown; mutation?: unknown }
      if (!validBaseRevision(payload.baseRevision)) {
        return json(400, { ok: false, error: 'invalid', issues: [{ path: 'baseRevision', message: 'expected a non-negative integer' }] })
      }
      if (payload.mutation === null || typeof payload.mutation !== 'object' || Array.isArray(payload.mutation)) {
        return json(400, { ok: false, error: 'invalid', issues: [{ path: 'mutation', message: 'expected an object' }] })
      }
      const result: HostMutationResult = await store.mutate(payload.baseRevision, payload.mutation as StateMutation)
      if (result.ok) {
        return json(200, {
          ok: true,
          changed: result.changed,
          ...(result.pruned === undefined ? {} : { pruned: result.pruned }),
          state: result.state,
        })
      }
      if (result.error === 'conflict') return json(409, { ok: false, error: 'conflict', state: result.state })
      if (result.error === 'invalid') return json(400, { ok: false, error: 'invalid', issues: result.issues })
      return unavailable(result.message)
    },
  }
}

export { validateStateDocument }
