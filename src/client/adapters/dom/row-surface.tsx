/** The only module that creates, moves, or removes shipped Workspace-row DOM nodes. */

import React, { Fragment, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import type { RowModel, RowProjection } from '../../../shared/types.ts'
import type { RowSurface } from '../../ports/row-surface.ts'
import { WorkspaceHoverStatus, type HoverStatusLine } from './hover-status.ts'
import {
  ATTR_ACTIONS, ATTR_COLOR, ATTR_COLOR_GLYPH, ATTR_COLOR_TITLE, ATTR_ICON, ATTR_ICON_COLOR, ATTR_LEADING, ATTR_RESTING, ATTR_ROW,
  CLASS_DIM, CLASS_HIDDEN, CLASS_ORDER,
} from '../../ui/styles.ts'
import {
  folderSlotOf, probeSurfaceContract, ROW_SELECTOR, rowActionsOf, sectionOf, TREE_SELECTOR, workspaceIdOf,
} from './selectors.ts'

export interface DomSurfaceOptions {
  getResting(row: RowModel): ReactNode
  getActions(row: RowModel): ReactNode
  /** Leading folder glyph replacement, rendered only when the row has an icon. */
  getLeading?(row: RowModel): ReactNode
  /** Whether the folder slot is part of the required row contract for this mount. */
  requireFolderSlot?(): boolean
  /** Status lines for the shipped Workspace HoverCard, if that card is open. */
  getHoverStatus?(row: RowModel): readonly HoverStatusLine[]
  onDiagnostic?: (message: string) => void
  onContract?: () => void
}

interface Containers {
  resting: HTMLElement
  actions: HTMLElement
  leading?: HTMLElement
}

interface Entry extends Containers {
  id: string
  row: RowModel
}

function setAttr(element: HTMLElement, name: string, value: string | undefined): void {
  if (value === undefined) {
    if (element.hasAttribute(name)) element.removeAttribute(name)
  } else if (element.getAttribute(name) !== value) {
    element.setAttribute(name, value)
  }
}

function toggleAttr(element: HTMLElement, name: string, present: boolean): void {
  if (present) {
    if (!element.hasAttribute(name)) element.setAttribute(name, '')
  } else if (element.hasAttribute(name)) {
    element.removeAttribute(name)
  }
}

function setOrder(section: HTMLElement, order: number | undefined): void {
  if (order === undefined) {
    if (section.style.order !== '') section.style.removeProperty('order')
  } else if (section.style.order !== String(order)) {
    section.style.setProperty('order', String(order))
  }
}

function SurfaceLayer(props: {
  entries: readonly Entry[]
  getResting: (row: RowModel) => ReactNode
  getActions: (row: RowModel) => ReactNode
  getLeading?: (row: RowModel) => ReactNode
}): ReactNode {
  return (
    <>
      {props.entries.map(entry => (
        <Fragment key={entry.id}>
          {createPortal(props.getResting(entry.row), entry.resting)}
          {createPortal(props.getActions(entry.row), entry.actions)}
          {entry.leading === undefined || props.getLeading === undefined
            ? null
            : createPortal(props.getLeading(entry.row), entry.leading)}
        </Fragment>
      ))}
    </>
  )
}

export class DomRowSurface implements RowSurface {
  private readonly containers = new Map<string, Containers>()
  private readonly orderedSections = new Set<HTMLElement>()
  private readonly orderContainers = new Set<HTMLElement>()
  private root?: Root
  private host?: HTMLElement
  private tree?: HTMLElement
  private observer?: MutationObserver
  private probe?: MutationObserver
  private removals?: MutationObserver
  private frame?: number
  private rows: ReadonlyMap<string, RowModel> = new Map()
  private order: ReadonlyMap<string, readonly string[]> = new Map()
  private readonly hover: WorkspaceHoverStatus
  private entries: Entry[] = []
  private mounted = false
  private disposed = false

  constructor(private readonly options: DomSurfaceOptions) {
    this.hover = new WorkspaceHoverStatus({
      getLines: workspaceId => {
        const row = this.rows.get(workspaceId)
        return row === undefined ? [] : this.options.getHoverStatus?.(row) ?? []
      },
    })
  }

  mount(): void {
    if (this.mounted || this.disposed) return
    this.mounted = true
    this.host = document.createElement('div')
    this.host.setAttribute('data-wvt-root', '')
    this.host.style.display = 'contents'
    document.body.append(this.host)
    this.root = createRoot(this.host)
    this.hover.start()
    this.attach()
  }

  apply(projection: RowProjection): void {
    this.rows = projection.rows
    this.order = projection.order
    if (!this.mounted || this.disposed) return
    this.ensureTree()
    this.reconcile()
  }

  clear(): void {
    if (this.disposed) return
    this.rows = new Map()
    this.order = new Map()
    this.teardown()
  }

  dispose(): void {
    this.disposed = true
    this.rows = new Map()
    this.order = new Map()
    this.teardown()
  }

  private teardown(): void {
    const tree = this.tree ?? document.querySelector<HTMLElement>(TREE_SELECTOR)
    if (!this.mounted && this.root === undefined && this.host === undefined) {
      this.cleanupDom(tree)
      return
    }
    this.mounted = false
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    this.observer?.disconnect()
    this.observer = undefined
    this.probe?.disconnect()
    this.probe = undefined
    this.removals?.disconnect()
    this.removals = undefined
    this.hover.stop()
    this.root?.unmount()
    this.root = undefined
    this.host?.remove()
    this.host = undefined
    this.containers.clear()
    this.entries = []
    this.tree = undefined
    this.cleanupDom(tree)
  }

  /** Remove only nodes and hooks owned by this surface inside the native tree.
   *  Previews and other plugin surfaces live outside that tree and reuse the
   *  same data attributes, so cleanup must never scan the whole document. */
  private cleanupDom(tree: HTMLElement | null): void {
    if (tree !== null) {
      for (const element of tree.querySelectorAll<HTMLElement>(`[${ATTR_RESTING}], [${ATTR_ACTIONS}], [${ATTR_LEADING}]`)) element.remove()
      for (const element of tree.querySelectorAll<HTMLElement>(`[${ATTR_ROW}]`)) this.clearRowElement(element)
    }
    const sections = tree === null ? [] : [...tree.querySelectorAll<HTMLElement>('[class*="groupSection"]')]
    for (const section of sections) {
      section.classList.remove(CLASS_HIDDEN)
      setOrder(section, undefined)
    }
    if (tree !== null && tree.classList.contains(CLASS_ORDER)) tree.classList.remove(CLASS_ORDER)
    if (tree !== null) {
      for (const container of tree.querySelectorAll<HTMLElement>(`.${CLASS_ORDER}`)) container.classList.remove(CLASS_ORDER)
    }
    this.orderedSections.clear()
    this.orderContainers.clear()
  }

  private ensureTree(): void {
    if (this.tree !== undefined && this.tree.isConnected) return
    this.observer?.disconnect()
    this.observer = undefined
    this.tree = undefined
    this.attach()
  }

  private attach(): void {
    if (!this.mounted || this.disposed) return
    const tree = document.querySelector(TREE_SELECTOR)
    if (tree instanceof HTMLElement) {
      this.tree = tree
      this.observer = new MutationObserver(() => this.schedule())
      this.observer.observe(tree, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-row-key'],
      })
      this.probe?.disconnect()
      this.probe = undefined
      this.observeAncestors(tree)
      this.schedule()
      return
    }
    if (this.probe !== undefined) return
    this.probe = new MutationObserver(() => this.attach())
    this.probe.observe(document.body, { childList: true, subtree: true })
  }

  /** Observe the ancestor chain's direct child lists so a replaced tree is re-discovered. */
  private observeAncestors(tree: HTMLElement): void {
    this.removals?.disconnect()
    const observer = new MutationObserver(() => {
      if (this.tree !== undefined && !this.tree.isConnected) {
        this.observer?.disconnect()
        this.observer = undefined
        this.removals?.disconnect()
        this.removals = undefined
        this.tree = undefined
        this.attach()
      }
    })
    this.removals = observer
    let node: HTMLElement | null = tree.parentElement
    while (node !== null) {
      observer.observe(node, { childList: true })
      node = node.parentElement
    }
  }

  private schedule(): void {
    if (!this.mounted || this.disposed || this.frame !== undefined) return
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined
      if (!this.mounted || this.disposed) return
      this.ensureTree()
      this.reconcile()
    })
  }

  private reconcile(): void {
    const tree = this.tree
    if (tree === undefined || !tree.isConnected) {
      this.entries = []
      this.draw()
      return
    }
    const probe = probeSurfaceContract(tree, { requireFolderSlot: this.options.requireFolderSlot?.() === true })
    if (!probe.ok) {
      if (probe.ready) this.options.onDiagnostic?.(probe.reason)
      this.entries = []
      this.draw()
      return
    }
    this.options.onContract?.()
    const seen = new Set<string>()
    const nextRows = new Set<HTMLElement>()
    const nextSections = new Set<HTMLElement>()
    const sectionInfos: { section: HTMLElement; parent: HTMLElement | null; id: string }[] = []
    const entries: Entry[] = []
    for (const element of tree.querySelectorAll<HTMLElement>(ROW_SELECTOR)) {
      const id = workspaceIdOf(element)
      const row = id === undefined ? undefined : this.rows.get(id)
      if (row === undefined || id === undefined) {
        this.clearRowElement(element)
        continue
      }
      const actions = rowActionsOf(element)
      if (actions === undefined) {
        this.clearRowElement(element)
        continue
      }
      const containers = this.ensureContainers(element, actions, row)
      if (containers === undefined) continue
      seen.add(id)
      this.containers.set(id, containers)
      this.decorateRow(element, row)
      nextRows.add(element)
      const section = sectionOf(element)
      if (section !== undefined) {
        nextSections.add(section)
        section.classList.toggle(CLASS_HIDDEN, row.hidden)
        sectionInfos.push({ section, parent: section.parentElement, id })
      } else {
        element.classList.toggle(CLASS_HIDDEN, row.hidden)
      }
      entries.push({ id, row, ...containers })
    }
    for (const [id, containers] of [...this.containers]) {
      if (seen.has(id)) continue
      containers.resting.remove()
      containers.actions.remove()
      containers.leading?.remove()
      this.containers.delete(id)
    }
    for (const element of tree.querySelectorAll<HTMLElement>(`[${ATTR_ROW}]`)) {
      if (nextRows.has(element)) continue
      this.clearRowElement(element)
    }
    for (const section of tree.querySelectorAll<HTMLElement>('[class*="groupSection"]')) {
      if (nextSections.has(section)) continue
      section.classList.remove(CLASS_HIDDEN)
      setOrder(section, undefined)
    }
    this.applyOrder(sectionInfos)
    this.entries = entries
    this.hover.sync()
    this.draw()
  }

  private decorateRow(element: HTMLElement, row: RowModel): void {
    toggleAttr(element, ATTR_ROW, true)
    setAttr(element, ATTR_COLOR, row.colorId)
    toggleAttr(element, ATTR_COLOR_GLYPH, row.colorId !== undefined && row.iconColor === true)
    toggleAttr(element, ATTR_COLOR_TITLE, row.colorId !== undefined && row.colorTitle === true)
    toggleAttr(element, ATTR_ICON, row.iconKey !== undefined)
    toggleAttr(element, ATTR_ICON_COLOR, row.iconKey !== undefined && row.colorId !== undefined && row.iconColor === true)
    if (row.iconKey === undefined) {
      for (const leading of element.querySelectorAll<HTMLElement>(`:scope > [class*="folder"] > [${ATTR_LEADING}]`)) leading.remove()
    }
    if (element.classList.contains(CLASS_DIM) !== row.dim) element.classList.toggle(CLASS_DIM, row.dim)
  }

  private clearRowElement(element: HTMLElement): void {
    toggleAttr(element, ATTR_ROW, false)
    toggleAttr(element, ATTR_COLOR, false)
    toggleAttr(element, ATTR_COLOR_GLYPH, false)
    toggleAttr(element, ATTR_COLOR_TITLE, false)
    toggleAttr(element, ATTR_ICON, false)
    toggleAttr(element, ATTR_ICON_COLOR, false)
    for (const leading of element.querySelectorAll<HTMLElement>(`[${ATTR_LEADING}]`)) leading.remove()
    element.classList.remove(CLASS_DIM, CLASS_HIDDEN)
  }

  private ensureContainers(row: HTMLElement, actions: HTMLElement, model: RowModel): Containers | undefined {
    let resting = row.querySelector<HTMLElement>(`:scope > [${ATTR_RESTING}]`)
    if (!(resting instanceof HTMLElement)) {
      resting = document.createElement('span')
      resting.setAttribute(ATTR_RESTING, '')
      resting.className = 'wvt-resting'
      row.insertBefore(resting, actions)
    }
    let actionSlot = actions.querySelector<HTMLElement>(`:scope > [${ATTR_ACTIONS}]`)
    if (!(actionSlot instanceof HTMLElement)) {
      actionSlot = document.createElement('span')
      actionSlot.setAttribute(ATTR_ACTIONS, '')
      actionSlot.className = 'wvt-actions'
      actions.append(actionSlot)
    }
    let leading: HTMLElement | undefined
    if (model.iconKey !== undefined) {
      const folder = folderSlotOf(row)
      if (folder !== undefined) {
        leading = folder.querySelector<HTMLElement>(`:scope > [${ATTR_LEADING}]`) ?? undefined
        if (leading === undefined) {
          leading = document.createElement('span')
          leading.setAttribute(ATTR_LEADING, '')
          leading.className = 'wvt-leading'
          folder.append(leading)
        }
      }
    }
    return { resting, actions: actionSlot, ...(leading === undefined ? {} : { leading }) }
  }

  private applyOrder(sectionInfos: readonly { section: HTMLElement; parent: HTMLElement | null; id: string }[]): void {
    for (const section of this.orderedSections) setOrder(section, undefined)
    this.orderedSections.clear()
    for (const container of this.orderContainers) container.classList.remove(CLASS_ORDER)
    this.orderContainers.clear()
    if (this.order.size === 0) return
    const orderIndex = new Map<string, number>()
    for (const list of this.order.values()) {
      list.forEach((id, index) => { if (!orderIndex.has(id)) orderIndex.set(id, index) })
    }
    const byParent = new Map<HTMLElement, { section: HTMLElement; id: string }[]>()
    for (const info of sectionInfos) {
      if (info.parent === null) continue
      const list = byParent.get(info.parent)
      if (list === undefined) byParent.set(info.parent, [{ section: info.section, id: info.id }])
      else list.push({ section: info.section, id: info.id })
    }
    for (const [parent, infos] of byParent) {
      const ordered = infos.some(info => orderIndex.has(info.id))
      if (ordered) {
        parent.classList.add(CLASS_ORDER)
        this.orderContainers.add(parent)
      }
      for (const info of infos) {
        const order = ordered ? orderIndex.get(info.id) : undefined
        setOrder(info.section, order)
        if (order !== undefined) this.orderedSections.add(info.section)
      }
    }
  }

  private draw(): void {
    this.root?.render(
      <SurfaceLayer
        entries={this.entries}
        getResting={this.options.getResting}
        getActions={this.options.getActions}
        {...(this.options.getLeading === undefined ? {} : { getLeading: this.options.getLeading })}
      />,
    )
  }
}
