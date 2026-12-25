/** localStorage-backed overlay sizes under a plugin-owned key. */

import { STORAGE_KEYS } from '../../shared/defaults.ts'
import type { LayoutPort, SurfaceId, SurfaceSize } from '../ports/layout-port.ts'

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>
type Sizes = Partial<Record<SurfaceId, SurfaceSize>>

const SURFACES: readonly SurfaceId[] = ['comment-popover', 'comment-dialog', 'status-popover', 'status-dialog', 'settings-json']

function validSize(value: unknown): SurfaceSize | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined
  const { width, height } = value as { width?: unknown; height?: unknown }
  if (typeof width !== 'number' || typeof height !== 'number') return undefined
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 80 || height < 80) return undefined
  return { width: Math.round(width), height: Math.round(height) }
}

export class LocalLayoutPort implements LayoutPort {
  constructor(private readonly storage: StorageLike = localStorage) {}

  read(id: SurfaceId): SurfaceSize | undefined {
    return this.readAll()[id]
  }

  write(id: SurfaceId, size: SurfaceSize): void {
    const sizes = { ...this.readAll(), [id]: { width: Math.round(size.width), height: Math.round(size.height) } }
    try {
      this.storage.setItem(STORAGE_KEYS.layout, JSON.stringify({ version: 1, sizes }))
    } catch {
      // Storage may be full or disabled; the open surface keeps its in-memory size.
    }
  }

  private readAll(): Sizes {
    try {
      const raw = this.storage.getItem(STORAGE_KEYS.layout)
      if (raw === null) return {}
      const parsed = JSON.parse(raw) as { sizes?: unknown }
      if (parsed === null || typeof parsed !== 'object' || parsed.sizes === null || typeof parsed.sizes !== 'object') return {}
      const result: Sizes = {}
      for (const surface of SURFACES) {
        const size = validSize((parsed.sizes as Record<string, unknown>)[surface])
        if (size !== undefined) result[surface] = size
      }
      return result
    } catch {
      return {}
    }
  }
}
