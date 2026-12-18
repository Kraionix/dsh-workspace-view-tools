/** Application-facing Host state service with normalized settings and typed mutations. */

import { DEFAULT_SETTINGS } from '../../shared/defaults.ts'
import { normalizeSettings } from '../../shared/settings.ts'
import type { PluginSettings, PluginStateDocument, WorkspacePatch } from '../../shared/types.ts'
import type { HostStatePort, HostStateSnapshot, StateMutationOutcome } from '../ports/state-port.ts'

export interface StateView {
  readonly status: HostStateSnapshot['status']
  readonly state?: PluginStateDocument
  readonly settings: PluginSettings
  readonly revision?: number
  readonly writable: boolean
  readonly available: boolean
  readonly message?: string
}

export class WorkspaceStateService {
  private readonly listeners = new Set<() => void>()
  private view: StateView
  private readonly off: () => void
  private readonly port: HostStatePort

  constructor(port: HostStatePort) {
    this.port = port
    this.view = this.project()
    this.off = port.subscribe(() => {
      this.view = this.project()
      for (const listener of this.listeners) listener()
    })
  }

  getSnapshot(): StateView {
    return this.view
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  writeSettings(settings: PluginSettings, baseRevision?: number): Promise<StateMutationOutcome> {
    return this.port.mutate({ kind: 'settings.replace', settings }, baseRevision)
  }

  /** Legacy-shaped convenience used until the settings page is migrated to outcomes. */
  async write(settings: PluginSettings, baseRevision?: number): Promise<boolean> {
    return (await this.writeSettings(settings, baseRevision)).ok
  }

  patchWorkspace(workspaceId: string, patch: WorkspacePatch): Promise<StateMutationOutcome> {
    return this.port.mutate({ kind: 'workspace.patch', workspaceId, patch })
  }

  replacePins(pins: readonly string[]): Promise<StateMutationOutcome> {
    return this.port.mutate({ kind: 'pins.replace', pins })
  }

  importState(state: unknown): Promise<StateMutationOutcome> {
    return this.port.mutate({ kind: 'state.import', state })
  }

  refresh(): Promise<void> {
    return this.port.refresh(true)
  }

  dispose(): void {
    this.off()
    this.listeners.clear()
  }

  private project(): StateView {
    const snapshot = this.port.getSnapshot()
    const state = snapshot.state
    return {
      status: snapshot.status,
      ...(state === undefined ? {} : { state }),
      settings: state === undefined ? DEFAULT_SETTINGS : normalizeSettings(state.settings),
      ...(state === undefined ? {} : { revision: state.revision }),
      writable: snapshot.status === 'ready',
      available: snapshot.status === 'ready' && state !== undefined,
      ...(snapshot.message === undefined ? {} : { message: snapshot.message }),
    }
  }
}
