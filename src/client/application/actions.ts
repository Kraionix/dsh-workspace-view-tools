/** Commands a feature slot or menu may invoke. */

export interface FeatureActions {
  togglePin(workspaceId: string): void
  setColor(workspaceId: string, colorId: string | undefined): void
  setTag(workspaceId: string, tagId: string | undefined): void
  setIcon(workspaceId: string, iconId: string | undefined): void
  openTag(workspaceId: string, anchor?: HTMLElement): void
  openIcon(workspaceId: string, anchor?: HTMLElement): void
  openStatus(workspaceId: string, anchor?: HTMLElement): void
  openNote(workspaceId: string, anchor?: HTMLElement): void
  /** Open the comment editor directly (right-click and the row menu Edit entry). */
  editNote(workspaceId: string, anchor?: HTMLElement): void
  /** Open a Workspace through the native sidebar navigation. */
  focusWorkspace(workspaceId: string): void
  /** Open a Session from the status tree. */
  openSession(sessionId: string): void
}
