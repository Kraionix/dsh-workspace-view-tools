/** Start and stop feature modules as settings or the gate change. */

import type { PluginSettings } from '../../shared/types.ts'
import type { FeatureContext, FeatureId, FeatureModule } from './feature-types.ts'
import { enabledFeatures, FEATURES } from './feature-registry.ts'

export interface FeatureHostOptions {
  modules: readonly FeatureModule[]
  createContext: (settings: PluginSettings) => FeatureContext
  onError: (id: FeatureId, error: unknown) => void
}

/**
 * Reconcile the running set against the desired set. A settings change
 * restarts every running module because menus, icons, and palette handlers
 * capture the settings they were built with.
 */
export class FeatureHost {
  private readonly running = new Map<FeatureId, () => void>()
  private settingsKey = ''
  private active = false

  constructor(private readonly options: FeatureHostOptions) {}

  get runningIds(): readonly FeatureId[] {
    return [...this.running.keys()]
  }

  sync(active: boolean, settings: PluginSettings): void {
    const key = JSON.stringify(settings)
    const restart = key !== this.settingsKey
    if (restart || active !== this.active) this.stopAll()
    this.settingsKey = key
    this.active = active
    if (!active) return

    const desired = new Set(enabledFeatures(settings))
    for (const [id, stop] of [...this.running]) {
      if (desired.has(id)) continue
      stop()
      this.running.delete(id)
    }
    for (const feature of FEATURES) {
      if (!desired.has(feature.id) || this.running.has(feature.id)) continue
      const module = this.options.modules.find(candidate => candidate.id === feature.id)
      if (module === undefined) continue
      try {
        const context = this.options.createContext(settings)
        this.running.set(feature.id, module.apply(context))
      } catch (error) {
        this.options.onError(feature.id, error)
        this.stopAll()
        return
      }
    }
  }

  stopAll(): void {
    for (const [id, stop] of [...this.running]) {
      this.running.delete(id)
      try { stop() } catch (error) { this.options.onError(id, error) }
    }
  }

  dispose(): void {
    this.stopAll()
  }
}
