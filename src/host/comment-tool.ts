/** Read-only current-Workspace comment tool for the agent. */

import { readBoundedComment } from '../shared/state.ts'
import type { HostToolDefinition, HostToolRunContext, HostWorkspaceRegistry } from './context.ts'
import type { HostStateStore } from './store.ts'

const COMMENT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['text', 'updatedAt', 'truncated', 'originalGraphemes', 'overLimit'],
  properties: {
    text: { type: 'string' },
    updatedAt: { type: 'number' },
    truncated: { type: 'boolean' },
    originalGraphemes: { type: 'number' },
    overLimit: { type: 'boolean' },
  },
} as const

export function createCommentToolDefinition(
  store: HostStateStore,
  workspaces: HostWorkspaceRegistry,
): HostToolDefinition {
  return {
    name: 'read_workspace_comment',
    description: 'Read the user\'s local comment for the Workspace of the current Session. Returns the comment text bounded by the Workspace comment length limit, its edit timestamp, and truncation flags; returns null when no comment exists. Read-only: never reads Session content and cannot modify state.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['workspaceId', 'workspaceTitle', 'limit', 'comment'],
        properties: {
          workspaceId: { type: 'string' },
          workspaceTitle: { type: 'string' },
          limit: { type: 'number' },
          comment: { oneOf: [{ type: 'null' }, COMMENT_SCHEMA] },
        },
      },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, undefined, 2) }],
    },
    execute: async (_args: unknown, exec: HostToolRunContext) => {
      const agentId = exec.agent?.id
      if (typeof agentId !== 'string' || agentId === '') {
        throw new Error('read_workspace_comment requires a current Session.')
      }
      const ready = await store.whenReady()
      if (!ready.ok) throw new Error(ready.message)
      const list = workspaces.list()
      const workspace = list.find(candidate => Array.isArray(candidate.sessionIds) && candidate.sessionIds.includes(agentId))
      if (workspace === undefined) {
        throw new Error('Cannot resolve the current Session\'s Workspace.')
      }
      return readBoundedComment(ready.state, String(workspace.id), String(workspace.title))
    },
  }
}
