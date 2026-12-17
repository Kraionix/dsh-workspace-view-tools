/** Canonical synthetic Workspace fixture and preview-only controller helpers.
 * React-free and storage-free: production never imports this module. */

import type { Translate } from '../../shared/i18n.ts'
import type {
  Note, Preferences, PluginSettings, RowProjection, SessionProjection, SessionRecord,
  StatusRecord, StatusState, TreeSnapshot, ViewState, WorkspaceRecord,
} from '../../shared/types.ts'
import { projectRows } from '../domain/row-model.ts'

export type PreviewSessionState = StatusState | 'idle'

export interface PreviewSession {
  readonly id: string
  readonly title: string
  readonly state: PreviewSessionState
  readonly subagents: number
  readonly archived: boolean
  readonly time: string
}

export interface PreviewWorkspace {
  readonly id: string
  readonly title: string
  readonly path: string
  readonly pinned: boolean
  readonly colorId?: string
  readonly tagId?: string
  readonly note?: Note
  readonly sessions: readonly PreviewSession[]
}

export interface PreviewFixture {
  readonly workspaces: readonly PreviewWorkspace[]
}

export interface PreviewModel {
  readonly fixture: PreviewFixture
  readonly tree: TreeSnapshot
  readonly preferences: Preferences
  readonly projection: RowProjection
  readonly sessionTimes: ReadonlyMap<string, string>
}

export const PREVIEW_STATUS_CYCLE: readonly PreviewSessionState[] = ['ongoing', 'warning', 'done', 'error', 'idle']

function session(
  id: string, titleKey: string, state: PreviewSessionState, time: string,
  options: { subagents?: number; archived?: boolean } = {},
): { id: string; titleKey: string; state: PreviewSessionState; time: string; subagents: number; archived: boolean } {
  return { id, titleKey, state, time, subagents: options.subagents ?? 0, archived: options.archived ?? false }
}

/** The one synthetic Workspace world used by cards, Interactive preview, and tests. */
export function createPreviewFixture(t: Translate): PreviewFixture {
  const noteText = t('preview.note.raw')
  const workspace = (
    id: string, titleKey: string, path: string, sessions: readonly ReturnType<typeof session>[],
    options: { pinned?: boolean; colorId?: string; tagId?: string; note?: boolean } = {},
  ): PreviewWorkspace => ({
    id,
    title: t(titleKey),
    path,
    pinned: options.pinned ?? false,
    ...(options.colorId === undefined ? {} : { colorId: options.colorId }),
    ...(options.tagId === undefined ? {} : { tagId: options.tagId }),
    ...(options.note === true ? { note: { text: noteText, updatedAt: 0 } } : {}),
    sessions: sessions.map(entry => ({
      id: entry.id,
      title: t(entry.titleKey),
      state: entry.state,
      subagents: entry.subagents,
      archived: entry.archived,
      time: entry.time,
    })),
  })
  return {
    workspaces: [
      workspace('ws-projects', 'preview.row.projects', '/workspace/projects', []),
      workspace('ws-design', 'preview.row.design', '/workspace/projects/design', [
        session('s-polish', 'preview.session.polish', 'ongoing', 'now'),
        session('s-review', 'preview.session.review', 'idle', '5min', { subagents: 2 }),
      ], { colorId: 'indigo', tagId: 'focus', note: true }),
      workspace('ws-research', 'preview.row.research', '/workspace/projects/research', [
        session('s-plan', 'preview.session.plan', 'warning', '1h'),
        session('s-interviews', 'preview.session.interviews', 'done', '1d'),
      ], { pinned: true, colorId: 'teal', tagId: 'research' }),
      workspace('ws-website', 'preview.row.website', '/workspace/projects/website', [
        session('s-landing', 'preview.session.landing', 'ongoing', 'now'),
        session('s-accessibility', 'preview.session.accessibility', 'error', '2h'),
      ], { colorId: 'violet', tagId: 'design' }),
      workspace('ws-mobile', 'preview.row.mobile', '/workspace/projects/mobile', [
        session('s-navigation', 'preview.session.navigation', 'done', '1d'),
      ], { colorId: 'cyan', tagId: 'build' }),
      workspace('ws-docs', 'preview.row.docs', '/workspace/projects/docs', [
        session('s-api-guide', 'preview.session.apiGuide', 'done', '2d'),
      ], { colorId: 'slate', tagId: 'longterm' }),
      workspace('ws-lab', 'preview.row.lab', '/workspace/lab', [
        session('s-benchmark', 'preview.session.benchmark', 'ongoing', 'now'),
        session('s-spike', 'preview.session.spike', 'done', '5min'),
      ], { colorId: 'rose', tagId: 'experiment' }),
      workspace('ws-old', 'preview.row.archived', '/workspace/old-prototype', [
        session('s-prototype', 'preview.session.prototype', 'done', '10d', { archived: true }),
      ]),
    ],
  }
}

export function previewStatusRecord(state: PreviewSessionState): StatusRecord | undefined {
  switch (state) {
    case 'ongoing': return { running: true }
    case 'warning': return { pendingInteraction: { kind: 'approval' } }
    case 'done': return { completionUnread: true }
    case 'error': return { completionUnread: true, completionFailed: true }
    case 'idle': return undefined
  }
}

export function buildPreviewTree(fixture: PreviewFixture, archivedFilter: ViewState['archivedFilter'] = 'default'): TreeSnapshot {
  const workspaces: WorkspaceRecord[] = []
  const sessions = new Map<string, SessionRecord>()
  const statuses = new Map<string, StatusRecord>()
  const projections = new Map<string, SessionProjection>()
  const archivedSessionIds = new Set<string>()
  for (const workspace of fixture.workspaces) {
    workspaces.push({
      workspaceId: workspace.id,
      title: workspace.title,
      path: workspace.path,
      sessionIds: workspace.sessions.map(entry => entry.id),
    })
    for (const entry of workspace.sessions) {
      sessions.set(entry.id, { id: entry.id, title: entry.title, running: entry.state === 'ongoing' })
      const status = previewStatusRecord(entry.state)
      if (status !== undefined) statuses.set(entry.id, status)
      if (entry.archived) archivedSessionIds.add(entry.id)
      if (entry.subagents > 0) {
        const agentIds = Array.from({ length: entry.subagents }, (_, index) => `${entry.id}:sub:${index + 1}`)
        for (const agentId of agentIds) {
          sessions.set(agentId, { id: agentId, title: `${entry.title} subagent ${agentIds.indexOf(agentId) + 1}`, origin: 'subagent', running: true })
          statuses.set(agentId, { running: true })
        }
        projections.set(entry.id, { subagentIds: agentIds })
      }
    }
  }
  return {
    workspaces,
    sessions,
    statuses,
    projectionsBySession: projections,
    archivedSessionIds,
    view: { groupBy: 'workspace-tree', archivedFilter },
  }
}

export function previewPreferences(fixture: PreviewFixture): Preferences {
  const colors: Record<string, string> = {}
  const tags: Record<string, string> = {}
  const notes: Record<string, Note> = {}
  const pins: string[] = []
  for (const workspace of fixture.workspaces) {
    if (workspace.pinned) pins.push(workspace.id)
    if (workspace.colorId !== undefined) colors[workspace.id] = workspace.colorId
    if (workspace.tagId !== undefined) tags[workspace.id] = workspace.tagId
    if (workspace.note !== undefined) notes[workspace.id] = workspace.note
  }
  return { pins, colors, tags, notes }
}

export function buildPreviewModel(
  fixture: PreviewFixture,
  settings: PluginSettings,
  archivedFilter: ViewState['archivedFilter'] = 'default',
): PreviewModel {
  const tree = buildPreviewTree(fixture, archivedFilter)
  const preferences = previewPreferences(fixture)
  const projection = projectRows({ tree, preferences, settings, active: true })
  const sessionTimes = new Map<string, string>()
  for (const workspace of fixture.workspaces) {
    for (const entry of workspace.sessions) sessionTimes.set(entry.id, entry.time)
  }
  return { fixture, tree, preferences, projection, sessionTimes }
}

export function filterPreviewFixture(
  fixture: PreviewFixture,
  workspaceIds: readonly string[],
  sessionIds: readonly string[],
): PreviewFixture {
  const wantedSessions = new Set(sessionIds)
  const byId = new Map(fixture.workspaces.map(workspace => [workspace.id, workspace]))
  const workspaces: PreviewWorkspace[] = []
  for (const id of workspaceIds) {
    const workspace = byId.get(id)
    if (workspace === undefined) continue
    workspaces.push({
      ...workspace,
      sessions: workspace.sessions.filter(entry => wantedSessions.has(entry.id)),
    })
  }
  return { workspaces }
}

/** Turn every feature off for the local Interactive preview without touching the draft. */
export function allPreviewFeaturesOff(settings: PluginSettings): PluginSettings {
  return {
    ...settings,
    featurePins: false,
    featureArchiveHiding: false,
    featureIndicators: false,
    featureRootIndicator: false,
    featureSubagentActivity: false,
    featureFolderColors: false,
    folderColorGlyph: false,
    folderColorTitle: false,
    featureTags: false,
    featureComments: false,
    commentMarkdown: false,
  }
}

export function updatePreviewWorkspace(
  fixture: PreviewFixture,
  workspaceId: string,
  patch: Partial<Pick<PreviewWorkspace, 'pinned' | 'colorId' | 'tagId' | 'note'>>,
): PreviewFixture {
  return {
    workspaces: fixture.workspaces.map(workspace => workspace.id === workspaceId ? { ...workspace, ...patch } : workspace),
  }
}

export function updatePreviewSession(
  fixture: PreviewFixture,
  workspaceId: string,
  sessionId: string,
  patch: Partial<Pick<PreviewSession, 'state' | 'archived' | 'subagents'>>,
): PreviewFixture {
  return {
    workspaces: fixture.workspaces.map(workspace => workspace.id !== workspaceId
      ? workspace
      : {
          ...workspace,
          sessions: workspace.sessions.map(entry => entry.id === sessionId ? { ...entry, ...patch } : entry),
        }),
  }
}

export function togglePreviewPin(fixture: PreviewFixture, workspaceId: string): PreviewFixture {
  const workspace = fixture.workspaces.find(entry => entry.id === workspaceId)
  if (workspace === undefined) return fixture
  return updatePreviewWorkspace(fixture, workspaceId, { pinned: !workspace.pinned })
}

export function togglePreviewSessionArchive(fixture: PreviewFixture, workspaceId: string, sessionId: string): PreviewFixture {
  const workspace = fixture.workspaces.find(entry => entry.id === workspaceId)
  const target = workspace?.sessions.find(entry => entry.id === sessionId)
  if (target === undefined) return fixture
  return updatePreviewSession(fixture, workspaceId, sessionId, { archived: !target.archived })
}

export function cyclePreviewSessionState(fixture: PreviewFixture, workspaceId: string, sessionId: string): PreviewFixture {
  const workspace = fixture.workspaces.find(entry => entry.id === workspaceId)
  const target = workspace?.sessions.find(entry => entry.id === sessionId)
  if (target === undefined) return fixture
  const index = PREVIEW_STATUS_CYCLE.indexOf(target.state)
  const next = PREVIEW_STATUS_CYCLE[(index + 1) % PREVIEW_STATUS_CYCLE.length] ?? 'idle'
  return updatePreviewSession(fixture, workspaceId, sessionId, { state: next })
}
