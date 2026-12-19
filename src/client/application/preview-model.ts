/** Canonical synthetic Workspace fixture and preview-only controller helpers.
 * React-free and storage-free: production never imports this module. */

import type { Translate } from '../../shared/i18n.ts'
import type {
  Note, Preferences, PluginSettings, RowProjection, SessionProjection, SessionRecord,
  StatusRecord, StatusState, TreeSnapshot, ViewMode, ViewState, WorkspaceRecord,
} from '../../shared/types.ts'
import { projectRows } from '../domain/row-model.ts'

export type PreviewSessionState = StatusState | 'idle'

export interface PreviewNode {
  readonly id: string
  readonly title: string
  readonly state: PreviewSessionState
  readonly archived: boolean
}

export interface PreviewSubagent extends PreviewNode {
  readonly children: readonly PreviewSubagent[]
}

export interface PreviewSession extends PreviewNode {
  readonly subagents: readonly PreviewSubagent[]
  readonly time: string
  /** Preview-only Session pin (the stock sidebar pin, independent of Workspace pins). */
  readonly pinned: boolean
}

export interface PreviewWorkspace {
  readonly id: string
  readonly title: string
  readonly path: string
  readonly pinned: boolean
  readonly colorId?: string
  readonly tagId?: string
  readonly iconId?: string
  readonly note?: Note
  readonly sessions: readonly PreviewSession[]
}

export interface PreviewFixture {
  readonly workspaces: readonly PreviewWorkspace[]
}

export interface PreviewModel {
  readonly fixture: PreviewFixture
  readonly viewMode: ViewMode
  readonly tree: TreeSnapshot
  readonly preferences: Preferences
  readonly projection: RowProjection
  readonly sessionTimes: ReadonlyMap<string, string>
}

export const PREVIEW_STATUS_CYCLE: readonly PreviewSessionState[] = ['ongoing', 'warning', 'done', 'error', 'idle']

function session(
  id: string, titleKey: string, state: PreviewSessionState, time: string,
  options: { subagents?: readonly PreviewSubagent[]; archived?: boolean; pinned?: boolean } = {},
): { id: string; titleKey: string; state: PreviewSessionState; time: string; subagents: readonly PreviewSubagent[]; archived: boolean; pinned: boolean } {
  return {
    id, titleKey, state, time,
    subagents: options.subagents ?? [],
    archived: options.archived ?? false,
    pinned: options.pinned ?? false,
  }
}

function subagent(id: string, title: string, state: PreviewSessionState, children: readonly PreviewSubagent[] = []): PreviewSubagent {
  return { id, title, state, archived: false, children }
}

/** The one synthetic Workspace world used by cards, Interactive preview, and tests. */
export function createPreviewFixture(t: Translate): PreviewFixture {
  const noteText = t('preview.note.raw')
  const workspace = (
    id: string, titleKey: string, path: string, sessions: readonly ReturnType<typeof session>[],
    options: { pinned?: boolean; colorId?: string; tagId?: string; iconId?: string; note?: boolean } = {},
  ): PreviewWorkspace => ({
    id,
    title: t(titleKey),
    path,
    pinned: options.pinned ?? false,
    ...(options.colorId === undefined ? {} : { colorId: options.colorId }),
    ...(options.tagId === undefined ? {} : { tagId: options.tagId }),
    ...(options.iconId === undefined ? {} : { iconId: options.iconId }),
    ...(options.note === true ? { note: { text: noteText, updatedAt: 0 } } : {}),
    sessions: sessions.map(entry => ({
      id: entry.id,
      title: t(entry.titleKey),
      state: entry.state,
      subagents: entry.subagents,
      archived: entry.archived,
      pinned: entry.pinned,
      time: entry.time,
    })),
  })
  return {
    workspaces: [
      workspace('ws-projects', 'preview.row.projects', '/workspace/projects', []),
      workspace('ws-design', 'preview.row.design', '/workspace/projects/design', [
        session('s-polish', 'preview.session.polish', 'ongoing', 'now'),
        session('s-review', 'preview.session.review', 'idle', '5min', {
          subagents: [
            subagent('s-review:sub:1', t('preview.subagent.one'), 'ongoing'),
            subagent('s-review:sub:2', t('preview.subagent.two'), 'ongoing', [
              subagent('s-review:sub:2:1', t('preview.subagent.nested'), 'error'),
            ]),
            subagent('s-review:sub:3', t('preview.subagent.three'), 'done'),
          ],
        }),
      ], { colorId: 'indigo', tagId: 'focus', iconId: 'palette', note: true }),
      workspace('ws-research', 'preview.row.research', '/workspace/projects/research', [
        session('s-plan', 'preview.session.plan', 'warning', '1h'),
        session('s-interviews', 'preview.session.interviews', 'done', '1d'),
      ], { pinned: true, colorId: 'teal', tagId: 'research', iconId: 'book' }),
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

export function previewGroupBy(viewMode: ViewMode): ViewState['groupBy'] {
  if (viewMode === 'flat') return 'flat'
  if (viewMode === 'list') return 'workspace'
  return 'workspace-tree'
}

export function buildPreviewTree(
  fixture: PreviewFixture,
  archivedFilter: ViewState['archivedFilter'] = 'default',
  viewMode: ViewMode = 'tree',
): TreeSnapshot {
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
    const addSubagents = (parentId: string, children: readonly PreviewSubagent[]): void => {
      if (children.length === 0) return
      projections.set(parentId, { subagentIds: children.map(child => child.id) })
      for (const child of children) {
        sessions.set(child.id, {
          id: child.id,
          title: child.title,
          origin: 'subagent',
          running: child.state === 'ongoing',
        })
        const status = previewStatusRecord(child.state)
        if (status !== undefined) statuses.set(child.id, status)
        if (child.archived) archivedSessionIds.add(child.id)
        addSubagents(child.id, child.children)
      }
    }
    for (const entry of workspace.sessions) {
      sessions.set(entry.id, { id: entry.id, title: entry.title, running: entry.state === 'ongoing' })
      const status = previewStatusRecord(entry.state)
      if (status !== undefined) statuses.set(entry.id, status)
      if (entry.archived) archivedSessionIds.add(entry.id)
      addSubagents(entry.id, entry.subagents)
    }
  }
  return {
    workspaces,
    sessions,
    statuses,
    projectionsBySession: projections,
    archivedSessionIds,
    view: { groupBy: previewGroupBy(viewMode), archivedFilter },
  }
}

export function previewPreferences(fixture: PreviewFixture): Preferences {
  const colors: Record<string, string> = {}
  const tags: Record<string, string> = {}
  const icons: Record<string, string> = {}
  const notes: Record<string, Note> = {}
  const pins: string[] = []
  for (const workspace of fixture.workspaces) {
    if (workspace.pinned) pins.push(workspace.id)
    if (workspace.colorId !== undefined) colors[workspace.id] = workspace.colorId
    if (workspace.tagId !== undefined) tags[workspace.id] = workspace.tagId
    if (workspace.iconId !== undefined) icons[workspace.id] = workspace.iconId
    if (workspace.note !== undefined) notes[workspace.id] = workspace.note
  }
  return { pins, colors, tags, icons, notes }
}

export function buildPreviewModel(
  fixture: PreviewFixture,
  settings: PluginSettings,
  archivedFilter: ViewState['archivedFilter'] = 'default',
  viewMode: ViewMode = 'tree',
): PreviewModel {
  const tree = buildPreviewTree(fixture, archivedFilter, viewMode)
  const preferences = previewPreferences(fixture)
  const projection = projectRows({ tree, preferences, settings, active: true })
  const sessionTimes = new Map<string, string>()
  for (const workspace of fixture.workspaces) {
    for (const entry of workspace.sessions) sessionTimes.set(entry.id, entry.time)
  }
  return { fixture, viewMode, tree, preferences, projection, sessionTimes }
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
    folderColorTitle: false,
    folderIconColor: false,
    featureTags: false,
    featureComments: false,
    featureFolderIcons: false,
    commentMarkdown: false,
  }
}

export function updatePreviewWorkspace(
  fixture: PreviewFixture,
  workspaceId: string,
  patch: Partial<Pick<PreviewWorkspace, 'title' | 'pinned' | 'colorId' | 'tagId' | 'iconId' | 'note'>>,
): PreviewFixture {
  return {
    workspaces: fixture.workspaces.map(workspace => workspace.id === workspaceId ? { ...workspace, ...patch } : workspace),
  }
}

export type PreviewNodePatch = Partial<Pick<PreviewNode, 'state' | 'archived' | 'title'>>
export interface PreviewSessionPatch extends PreviewNodePatch {
  readonly pinned?: boolean
}

export interface PreviewSessionLocation {
  readonly workspaceId: string
  readonly node: PreviewNode
  readonly subagent: boolean
}

function findSubagent(nodes: readonly PreviewSubagent[], id: string): PreviewSubagent | undefined {
  for (const node of nodes) {
    if (node.id === id) return node
    const nested = findSubagent(node.children, id)
    if (nested !== undefined) return nested
  }
  return undefined
}

export function findPreviewSession(fixture: PreviewFixture, sessionId: string): PreviewSessionLocation | undefined {
  for (const workspace of fixture.workspaces) {
    const top = workspace.sessions.find(entry => entry.id === sessionId)
    if (top !== undefined) return { workspaceId: workspace.id, node: top, subagent: false }
    for (const session of workspace.sessions) {
      const nested = findSubagent(session.subagents, sessionId)
      if (nested !== undefined) return { workspaceId: workspace.id, node: nested, subagent: true }
    }
  }
  return undefined
}

function updateSubagentTree(nodes: readonly PreviewSubagent[], sessionId: string, patch: PreviewNodePatch): readonly PreviewSubagent[] {
  return nodes.map(node => node.id === sessionId
    ? { ...node, ...patch }
    : { ...node, children: updateSubagentTree(node.children, sessionId, patch) })
}

export function updatePreviewSession(
  fixture: PreviewFixture,
  workspaceId: string,
  sessionId: string,
  patch: PreviewSessionPatch,
): PreviewFixture {
  const { pinned, ...nodePatch } = patch
  return {
    workspaces: fixture.workspaces.map(workspace => workspace.id !== workspaceId
      ? workspace
      : {
          ...workspace,
          sessions: workspace.sessions.map((entry) => {
            const subagents = updateSubagentTree(entry.subagents, sessionId, nodePatch)
            return entry.id === sessionId
              ? { ...entry, ...nodePatch, ...(pinned === undefined ? {} : { pinned }), subagents }
              : { ...entry, subagents }
          }),
        }),
  }
}

export function togglePreviewPin(fixture: PreviewFixture, workspaceId: string): PreviewFixture {
  const workspace = fixture.workspaces.find(entry => entry.id === workspaceId)
  if (workspace === undefined) return fixture
  return updatePreviewWorkspace(fixture, workspaceId, { pinned: !workspace.pinned })
}

export function togglePreviewSessionArchive(fixture: PreviewFixture, workspaceId: string, sessionId: string): PreviewFixture {
  const target = findPreviewSession(fixture, sessionId)
  if (target === undefined || target.workspaceId !== workspaceId) return fixture
  return updatePreviewSession(fixture, workspaceId, sessionId, { archived: !target.node.archived })
}

export function cyclePreviewSessionState(fixture: PreviewFixture, workspaceId: string, sessionId: string): PreviewFixture {
  const target = findPreviewSession(fixture, sessionId)
  if (target === undefined || target.workspaceId !== workspaceId) return fixture
  const index = PREVIEW_STATUS_CYCLE.indexOf(target.node.state)
  const next = PREVIEW_STATUS_CYCLE[(index + 1) % PREVIEW_STATUS_CYCLE.length] ?? 'idle'
  return updatePreviewSession(fixture, workspaceId, sessionId, { state: next })
}

/** Clear only completed-unread preview states, preserving running and pending interactions. */
export function markPreviewSessionRead(fixture: PreviewFixture, sessionId: string): PreviewFixture {
  const target = findPreviewSession(fixture, sessionId)
  if (target === undefined || (target.node.state !== 'done' && target.node.state !== 'error')) return fixture
  return updatePreviewSession(fixture, target.workspaceId, sessionId, { state: 'idle' })
}
/** Return a unique display title by appending a counter to an occupied base name. */
export function uniquePreviewTitle(titles: readonly string[], base: string): string {
  const taken = new Set(titles)
  if (!taken.has(base)) return base
  let index = 2
  while (taken.has(base + ' ' + index)) index += 1
  return base + ' ' + index
}

function allPreviewSessionIds(fixture: PreviewFixture): Set<string> {
  const ids = new Set<string>()
  const collectSubagents = (nodes: readonly PreviewSubagent[]): void => {
    for (const node of nodes) {
      ids.add(node.id)
      collectSubagents(node.children)
    }
  }
  for (const workspace of fixture.workspaces) {
    for (const entry of workspace.sessions) {
      ids.add(entry.id)
      collectSubagents(entry.subagents)
    }
  }
  return ids
}

/** Add a fresh synthetic top-level Workspace at the end of the fixture. */
export function addPreviewWorkspace(
  fixture: PreviewFixture,
  title: string,
  path?: string,
): { fixture: PreviewFixture; workspaceId: string } {
  const takenIds = new Set(fixture.workspaces.map(workspace => workspace.id))
  const takenPaths = new Set(fixture.workspaces.map(workspace => workspace.path))
  let index = 1
  while (takenIds.has('ws-custom-' + index)) index += 1
  const id = 'ws-custom-' + index
  let candidatePath = path ?? '/workspace/custom-' + index
  let pathIndex = index
  while (takenPaths.has(candidatePath)) {
    pathIndex += 1
    candidatePath = '/workspace/custom-' + pathIndex
  }
  const workspace: PreviewWorkspace = {
    id,
    title,
    path: candidatePath,
    pinned: false,
    sessions: [],
  }
  return { fixture: { workspaces: [...fixture.workspaces, workspace] }, workspaceId: id }
}

/** Add one idle top-level Session to an existing synthetic Workspace. */
export function addPreviewSession(
  fixture: PreviewFixture,
  workspaceId: string,
  title: string,
  time = 'now',
): { fixture: PreviewFixture; sessionId: string | undefined } {
  const workspace = fixture.workspaces.find(entry => entry.id === workspaceId)
  if (workspace === undefined) return { fixture, sessionId: undefined }
  const taken = allPreviewSessionIds(fixture)
  let index = 1
  while (taken.has('s-custom-' + index)) index += 1
  const sessionId = 's-custom-' + index
  const entry: PreviewSession = {
    id: sessionId,
    title,
    state: 'idle',
    archived: false,
    pinned: false,
    subagents: [],
    time,
  }
  return {
    fixture: {
      workspaces: fixture.workspaces.map(candidate => candidate.id === workspaceId
        ? { ...candidate, sessions: [...candidate.sessions, entry] }
        : candidate),
    },
    sessionId,
  }
}

export function renamePreviewWorkspace(fixture: PreviewFixture, workspaceId: string, title: string): PreviewFixture {
  if (title.trim() === '' || fixture.workspaces.every(workspace => workspace.id !== workspaceId)) return fixture
  return updatePreviewWorkspace(fixture, workspaceId, { title })
}

export function renamePreviewSession(
  fixture: PreviewFixture,
  workspaceId: string,
  sessionId: string,
  title: string,
): PreviewFixture {
  if (title.trim() === '') return fixture
  const target = findPreviewSession(fixture, sessionId)
  if (target === undefined || target.workspaceId !== workspaceId) return fixture
  return updatePreviewSession(fixture, workspaceId, sessionId, { title })
}

/** Toggle a preview-only Session pin; archived Sessions do not pin. */
export function togglePreviewSessionPin(fixture: PreviewFixture, workspaceId: string, sessionId: string): PreviewFixture {
  const workspace = fixture.workspaces.find(entry => entry.id === workspaceId)
  const entry = workspace?.sessions.find(candidate => candidate.id === sessionId)
  if (workspace === undefined || entry === undefined || entry.archived) return fixture
  return updatePreviewSession(fixture, workspaceId, sessionId, { pinned: !entry.pinned })
}

export function deletePreviewWorkspace(fixture: PreviewFixture, workspaceId: string): PreviewFixture {
  if (fixture.workspaces.every(workspace => workspace.id !== workspaceId)) return fixture
  return { workspaces: fixture.workspaces.filter(workspace => workspace.id !== workspaceId) }
}

/** Archive every Session in one Workspace, nested subagent Sessions included. */
export function archiveAllPreviewSessions(fixture: PreviewFixture, workspaceId: string): PreviewFixture {
  const archiveSubagents = (nodes: readonly PreviewSubagent[]): readonly PreviewSubagent[] =>
    nodes.map(node => ({ ...node, archived: true, children: archiveSubagents(node.children) }))
  return {
    workspaces: fixture.workspaces.map(workspace => workspace.id !== workspaceId
      ? workspace
      : {
          ...workspace,
          sessions: workspace.sessions.map(entry => ({
            ...entry,
            archived: true,
            subagents: archiveSubagents(entry.subagents),
          })),
        }),
  }
}
