/** Public value types shared by the Host and the Client halves. */

import type { IconKey } from './icons.ts'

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

/** One folder-icon palette entry; the glyph comes from the built-in catalog. */
export interface IconEntry {
  id: string
  label: string
  icon: IconKey
}

/** Where a saved comment opens when its row control or menu item is used. */
export type CommentDisplayMode = 'dialog' | 'popover'

/** Where Status details opens from the row status control or menu item. */
export type StatusDisplayMode = 'dialog' | 'popover'

/** Which groups Status details collapses when it opens. */
export type StatusCollapseMode = 'all' | 'top-folders' | 'subagents'

/** Whether plugin popovers, menus, and dialogs can be dragged from their chrome. */
export type OverlayMovementMode = 'free' | 'fixed'

/** When the settings preview dock and its row highlight are shown. */
export type PreviewDisplayMode = 'always' | 'hover'

/** The normalized plugin settings, stored in the Host state document. */
export interface PluginSettings {
  featurePins: boolean
  featureArchiveHiding: boolean
  featureIndicators: boolean
  featureRootIndicator: boolean
  featureSubagentActivity: boolean
  featureFolderColors: boolean
  folderColorTitle: boolean
  featureFolderIcons: boolean
  /** Apply the folder colour accent to a selected built-in folder icon. */
  folderIconColor: boolean
  featureTags: boolean
  featureComments: boolean
  /** Render the read view of a comment as Markdown. */
  commentMarkdown: boolean
  /** Present a saved comment in the modal dialog or the compact popover. */
  commentDisplay: CommentDisplayMode
  /** Maximum number of grapheme clusters accepted when editing a comment. */
  commentMaxChars: number
  /** Show the lightweight Markdown syntax-highlight layer while editing. */
  commentSyntaxHighlight: boolean
  /** Right-clicking the comment widget or popover opens the editor. */
  commentRightClickEdit: boolean
  /** Present Status details in the modal dialog or the compact popover. */
  statusDisplay: StatusDisplayMode
  /** Initial collapsed groups in Status details. */
  statusCollapse: StatusCollapseMode
  /** Free movement lets plugin surfaces be dragged; fixed keeps them anchored. */
  popoverMovement: OverlayMovementMode
  /** Show inline/group previews on the Settings tab. */
  settingsPreviews: boolean
  /** Show the settings preview dock always or only while a setting is hovered/focused. */
  previewMode: PreviewDisplayMode
  palette: readonly PaletteEntry[]
  tagPalette: readonly TagEntry[]
  iconPalette: readonly IconEntry[]
}

/** One stored comment. */
export interface Note {
  text: string
  updatedAt: number
}

/** Plugin-owned metadata for one Workspace; every field is optional. */
export interface WorkspaceMetadata {
  colorId?: string
  tagId?: string
  iconId?: string
  note?: Note
}

/** Legacy browser preference shape, derived from Host state for row projection. */
export interface Preferences {
  pins: readonly WorkspaceId[]
  colors: Readonly<Record<WorkspaceId, string>>
  tags: Readonly<Record<WorkspaceId, string>>
  icons?: Readonly<Record<WorkspaceId, string>>
  notes: Readonly<Record<WorkspaceId, Note>>
}

export interface StateMeta {
  /** Whether the one-time legacy localStorage metadata import has completed. */
  legacyLocalStorageMigrated: boolean
  createdAt?: number
  updatedAt?: number
}

/** The authoritative plugin state for one DSH profile. */
export interface PluginStateDocument {
  schemaVersion: 2
  revision: number
  settings: PluginSettings
  pins: readonly WorkspaceId[]
  workspaces: Record<WorkspaceId, WorkspaceMetadata>
  meta: StateMeta
}

export interface WorkspacePatch {
  colorId?: string | null
  tagId?: string | null
  iconId?: string | null
  note?: { text: string } | null
}

/** Settings compatibility values cached by 0.1.x while a running Host predated fields. */
export type LegacyCompatSettings = Partial<Record<'commentDisplay' | 'statusDisplay' | 'statusCollapse' | 'commentMaxChars', unknown>>

export interface LegacyImportPayload {
  pins: readonly string[]
  colors: Readonly<Record<string, string>>
  tags: Readonly<Record<string, string>>
  notes: Readonly<Record<string, Note>>
  settingsCompat?: LegacyCompatSettings
}

/** Every serialized Host state mutation. */
export type StateMutation =
  | { readonly kind: 'settings.replace'; readonly settings: unknown }
  | { readonly kind: 'workspace.patch'; readonly workspaceId: string; readonly patch: WorkspacePatch }
  | { readonly kind: 'pins.replace'; readonly pins: readonly string[] }
  | { readonly kind: 'legacy.import'; readonly legacy: LegacyImportPayload }
  | { readonly kind: 'state.import'; readonly state: unknown }

export interface ValidationIssue {
  readonly path: string
  readonly message: string
}

export interface PrunedReferences {
  readonly colors: number
  readonly tags: number
  readonly icons: number
}

export type MutationApplyResult =
  | { readonly ok: true; readonly state: PluginStateDocument; readonly changed: boolean; readonly pruned?: PrunedReferences }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] }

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
  colorTitle?: boolean
  tagId?: string
  iconId?: string
  /** Built-in glyph key resolved from the selected icon palette entry. */
  iconKey?: IconKey
  /** Whether the folder colour accent applies to the selected folder icon. */
  iconColor?: boolean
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
