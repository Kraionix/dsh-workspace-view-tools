/** Live, normalized view of the Host config section. */

import type { PluginSettings } from '../../shared/types.ts'
import type { SettingsPort, SettingsSnapshot } from '../ports/settings-port.ts'
import { normalizeSettings } from '../domain/settings-model.ts'

export interface SettingsView {
  status: SettingsSnapshot['status']
  settings: PluginSettings
  revision?: number
  writable: boolean
  /** False while the Host section has not arrived. */
  available: boolean
}

export class SettingsService {
  private readonly listeners = new Set<() => void>()
  private view: SettingsView
  private readonly off: () => void

  constructor(private readonly port: SettingsPort) {
    this.view = this.project()
    this.off = port.subscribe(() => {
      this.view = this.project()
      for (const listener of this.listeners) listener()
    })
  }

  getSnapshot(): SettingsView {
    return this.view
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  /** Write every field with one revision fence. */
  async write(settings: PluginSettings, revision?: number): Promise<boolean> {
    const ops = [
      'featurePins', 'featureArchiveHiding', 'featureIndicators', 'featureRootIndicator',
      'featureSubagentActivity', 'featureFolderColors', 'folderColorGlyph', 'folderColorTitle',
      'featureTags', 'featureComments', 'commentMarkdown', 'commentDisplay',
    ].map(field => ({ op: 'set' as const, path: [field], value: settings[field as keyof PluginSettings] }))
    ops.push({ op: 'set', path: ['palette'], value: settings.palette as unknown as boolean })
    ops.push({ op: 'set', path: ['tagPalette'], value: settings.tagPalette as unknown as boolean })
    return this.port.write(ops, revision)
  }

  dispose(): void {
    this.off()
    this.listeners.clear()
  }

  private project(): SettingsView {
    const snapshot = this.port.getSnapshot()
    return {
      status: snapshot.status,
      settings: normalizeSettings(snapshot.value),
      ...(snapshot.revision === undefined ? {} : { revision: snapshot.revision }),
      writable: snapshot.writable,
      available: snapshot.status === 'ready',
    }
  }
}
