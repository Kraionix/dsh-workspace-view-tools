/** In-memory slot registry and context-menu adapter. */

import React, { Fragment, type ReactNode } from 'react'
import type { ClientContext, ContextMenuItem } from '../context.ts'
import type { MenuItemSpec, MenuPort, MenuSpec, SlotName, SlotProps, SlotRegistryPort, SlotRenderer } from '../application/slot-types.ts'

export class SlotRegistryImpl implements SlotRegistryPort {
  private readonly slots = new Map<SlotName, Set<SlotRenderer>>()

  register(slot: SlotName, renderer: SlotRenderer): () => void {
    let set = this.slots.get(slot)
    if (set === undefined) {
      set = new Set()
      this.slots.set(slot, set)
    }
    set.add(renderer)
    return () => { set?.delete(renderer) }
  }

  render(slot: SlotName, props: SlotProps): ReactNode {
    const set = this.slots.get(slot)
    if (set === undefined || set.size === 0) return null
    return (
      <>
        {[...set].map((renderer, index) => (
          <Fragment key={index}>{renderer(props) as ReactNode}</Fragment>
        ))}
      </>
    )
  }
}

function toMenuItem(item: MenuItemSpec): ContextMenuItem {
  return {
    id: item.id,
    label: item.label,
    ...(item.icon === undefined ? {} : { icon: item.icon }),
    ...(item.separatorBefore === true ? { separatorBefore: true } : {}),
    ...(item.children === undefined ? {} : { children: item.children.map(toMenuItem) }),
    run: item.run,
  }
}

/** Registers one context-menu source per feature and keeps icons alive with it. */
export class MenuRegistry implements MenuPort {
  constructor(private readonly ctx: ClientContext) {}

  add(spec: MenuSpec): () => void {
    const menus = this.ctx.contextMenus
    if (menus === undefined) return () => {}
    return menus.register({
      id: spec.id,
      target: 'workspace',
      order: spec.order,
      observe: spec.observe ?? (() => [this.ctx.workspaces.list, this.ctx.sessions.list, this.ctx.uiSession.sessionStatus]),
      resolve: target => spec.resolve(target).map(toMenuItem),
    })
  }

  addIcon(key: string, render: () => ReactNode): () => void {
    return this.ctx.slots.inject('contextMenu.icon', () => this.ctx.slots.register(
      { name: 'contextMenu.icon', key },
      render as unknown as (props: never) => unknown,
    ))
  }
}
