/** Persisted overlay sizes; UI-only, never Workspace or Session data. */

export type SurfaceId = 'comment-popover' | 'comment-dialog' | 'status-popover' | 'status-dialog' | 'settings-json'

export interface SurfaceSize {
  readonly width: number
  readonly height: number
}

export interface LayoutPort {
  read(id: SurfaceId): SurfaceSize | undefined
  write(id: SurfaceId, size: SurfaceSize): void
}
