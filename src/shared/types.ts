/** Public value types shared by the Host and the Client halves. */

export type WorkspaceId = string
export type SessionId = string

/** The four rollup states, in the order that decides the primary state. */
export type StatusState = 'warning' | 'error' | 'done' | 'ongoing'
export const STATUS_STATES: readonly StatusState[] = ['warning', 'error', 'done', 'ongoing']

/** One user-defined folder colour. */
export interface PaletteEntry {
  id: string
  label: string
  light: string
  dark: string
}

/** One user-defined emoji tag. */
export interface TagEntry {
  id: string
  label: string
  emoji: string
}

/** Where a saved comment opens when its row control or menu item is used. */
export type CommentDisplayMode = 'dialog' | 'popover'

/** Where Status details opens from the row status control or menu item. */
export type StatusDisplayMode = 'dialog' | 'popover'

/** Which groups Status details collapses when it opens. */
export type StatusCollapseMode = 'all' | 'top-folders' | 'subagents'

/** The normalized plugin settings; every field is a top-level Config field. */
export interface PluginSettings {
  featurePins: boolean
  featureArchiveHiding: boolean
  featureIndicators: boolean
  featureRootIndicator: boolean
  featureSubagentActivity: boolean
  featureFolderColors: boolean
  folderColorGlyph: boolean
  folderColorTitle: boolean
  featureTags: boolean
  featureComments: boolean
  /** Render the read view of a comment as Markdown. */
  commentMarkdown: boolean
  /** Present a saved comment in the modal dialog or the compact popover. */
  commentDisplay: CommentDisplayMode
  /** Maximum number of characters accepted when editing a comment. */
  commentMaxChars: number
  /** Present Status details in the modal dialog or the compact popover. */
  statusDisplay: StatusDisplayMode
  /** Initial collapsed groups in Status details. */
  statusCollapse: StatusCollapseMode
  palette: readonly PaletteEntry[]
  tagPalette: readonly TagEntry[]
}

/** One local note. */
export interface Note {
  text: string
  updatedAt: number
}

/** Browser-local view preferences, one object per storage key. */
export interface Preferences {
  pins: readonly WorkspaceId[]
  colors: Readonly<Record<WorkspaceId, string>>
  tags: Readonly<Record<WorkspaceId, string>>
  notes: Readonly<Record<WorkspaceId, Note>>
}

/** The sidebar view state read from the shipped archive key. */
export interface ViewState {
  groupBy: 'workspace' | 'workspace-tree' | 'flat'
  archivedFilter: 'default' | 'show' | 'only'
}

/** A Workspace as the application sees it. */
export interface WorkspaceRecord {
  workspaceId: WorkspaceId
  title: string
  path: string
  sessionIds: readonly SessionId[]
}

/** A Session summary reduced to the fields the rollup needs. */
export interface SessionRecord {
  id: SessionId
  title?: string
  origin?: string
  blank?: boolean
  /** Shipped store field: how many main views retain this Session. */
  retainedByMainView?: number
  running?: boolean
}

/** A Session status reduced to the fields the rollup needs. */
export interface StatusRecord {
  pendingInteraction?: { kind?: string }
  completionUnread?: boolean
  completionFailed?: boolean
  running?: boolean
}

/** The native parent projection fields the rollup reads. */
export interface SessionProjection {
  readonly subagentIds: readonly SessionId[]
}

/** One consistent read of every tree source plus the stored prefs. */
export interface TreeSnapshot {
  workspaces: readonly WorkspaceRecord[]
  sessions: ReadonlyMap<SessionId, SessionRecord>
  statuses: ReadonlyMap<SessionId, StatusRecord>
  projectionsBySession: ReadonlyMap<SessionId, SessionProjection>
  archivedSessionIds: ReadonlySet<SessionId>
  view: ViewState
}

/** Session counts and contributing rows for one Workspace. */
export interface StatusEntry {
  workspaceId: WorkspaceId
  counts: Readonly<Record<StatusState, number>>
  ownCounts: Readonly<Record<StatusState, number>>
  sessions: readonly StatusSession[]
  ownSessions: readonly StatusSession[]
  children: readonly StatusChild[]
  subagentCount: number
}

export interface StatusSession {
  id: SessionId
  title: string
  state: StatusState
  workspaceId: WorkspaceId
  workspaceTitle: string
  subagentCount: number
}

export interface StatusChild {
  workspaceId: WorkspaceId
  title: string
  counts: Readonly<Record<StatusState, number>>
}

/** A fully projected Workspace row. */
export interface RowModel {
  id: WorkspaceId
  title: string
  path: string
  depth: number
  parentId?: WorkspaceId
  isRoot: boolean
  pinned: boolean
  colorId?: string
  colorGlyph?: boolean
  colorTitle?: boolean
  tagId?: string
  note?: Note
  status?: StatusEntry
  hidden: boolean
  dim: boolean
}

/** Everything the surface and the menus need for one render. */
export interface RowProjection {
  rows: ReadonlyMap<WorkspaceId, RowModel>
  order: ReadonlyMap<string, readonly WorkspaceId[]>
  hidden: ReadonlySet<WorkspaceId>
  dim: ReadonlySet<WorkspaceId>
}

/** The three native sidebar group modes. */
export type ViewMode = 'tree' | 'list' | 'flat'
