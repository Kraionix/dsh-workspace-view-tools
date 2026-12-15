/** Commands a feature slot or menu may invoke. */

export interface FeatureActions {
  togglePin(workspaceId: string): void
  setColor(workspaceId: string, colorId: string | undefined): void
  setTag(workspaceId: string, tagId: string | undefined): void
  openTag(workspaceId: string, anchor?: HTMLElement): void
  openStatus(workspaceId: string, anchor?: HTMLElement): void
  openNote(workspaceId: string, anchor?: HTMLElement): void
  /** Open a Workspace through the native sidebar navigation. */
  focusWorkspace(workspaceId: string): void
  /** Open a Session from the status tree. */
  openSession(sessionId: string): void
}
