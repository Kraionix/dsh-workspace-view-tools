/** Slot names and the props every feature slot receives. */

import type { PluginSettings, RowModel } from '../../shared/types.ts'
import type { Translate } from '../../shared/i18n.ts'
import type { FeatureActions } from './actions.ts'

export const SLOT_NAMES = ['resting.status', 'resting.tag', 'resting.comment', 'resting.pinIndicator', 'action.pin'] as const
export type SlotName = typeof SLOT_NAMES[number]

export interface SlotProps {
  readonly row: RowModel
  readonly settings: PluginSettings
  readonly t: Translate
  readonly actions: FeatureActions
}

/** Feature modules return React elements, but the application layer stays React-free. */
export type SlotRenderer = (props: SlotProps) => unknown

export interface SlotRegistryPort {
  register(slot: SlotName, renderer: SlotRenderer): () => void
}

export interface MenuItemSpec {
  id: string
  label: string
  icon?: { key: string }
  separatorBefore?: boolean
  children?: readonly MenuItemSpec[]
  run: () => void
}

export interface MenuSpec {
  id: string
  order: number
  observe?: () => readonly unknown[]
  resolve: (target: { workspaceId: string }) => readonly MenuItemSpec[]
}

export interface MenuPort {
  add(spec: MenuSpec): () => void
  addIcon(key: string, render: () => unknown): () => void
}
