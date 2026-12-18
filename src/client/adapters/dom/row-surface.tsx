/** Narrow DOM adapter for row presentation that native slots cannot express:
 * native colouring, archive hide/dim, CSS order, and the folder-icon leading
 * hook. Native slots own all status/action/hover content. */

import type { ReactNode } from 'react'
import type { RowModel, RowProjection } from '../../../shared/types.ts'
import { iconDefinition } from '../../../shared/icons.ts'
import {
  ATTR_COLOR, ATTR_COLOR_GLYPH, ATTR_COLOR_TITLE, ATTR_ICON, ATTR_ICON_COLOR, ATTR_LEADING, ATTR_ROW,
  CLASS_DIM, CLASS_HIDDEN, CLASS_ORDER,
} from '../../ui/styles.ts'
import { folderSlotOf, ROW_SELECTOR, SECTION_SELECTOR, TREE_SELECTOR, rowWorkspaceId, sectionOf } from './selectors.ts'

export interface SlotRowSurfaceOptions {
  /** Whether the direct folder slot is required for the folder-icon hook. */
  requireFolderSlot?(): boolean
  onDiagnostic?(message: string): void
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

function toggleClass(element: HTMLElement, name: string, present: boolean): void {
  if (element.classList.contains(name) !== present) element.classList.toggle(name, present)
}

function setOrder(section: HTMLElement, order: number | undefined): void {
  if (order === undefined) {
    if (section.style.order !== '') section.style.removeProperty('order')
  } else if (section.style.order !== String(order)) {
    section.style.setProperty('order', String(order))
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg'

/** Build the built-in folder glyph as DOM nodes for the narrow leading hook. */
function glyphElement(icon: string): Element | undefined {
  const definition = iconDefinition(icon)
  if (definition === undefined) return undefined
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('class', 'wvt-folder-glyph')
  svg.setAttribute('width', '16')
  svg.setAttribute('height', '16')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.6')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('data-wvt-icon-glyph', definition.id)
  for (const d of definition.paths) {
    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', d)
    svg.append(path)
  }
  return svg
}

export class DomRowSurface {
  private projection?: RowProjection
  private observer?: MutationObserver
  private frame?: number
  private disposed = false
  private readonly options: SlotRowSurfaceOptions
  private leadingSignature = new Map<HTMLElement, string>()

  constructor(options: SlotRowSurfaceOptions = {}) {
    this.options = options
  }

  apply(projection: RowProjection): void {
    if (this.disposed) return
    this.projection = projection
    this.observe()
    this.schedule()
  }

  clear(): void {
    this.projection = undefined
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    this.cleanup()
  }

  dispose(): void {
    this.disposed = true
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    this.observer?.disconnect()
    this.observer = undefined
    this.projection = undefined
    this.cleanup()
  }

  private observe(): void {
    if (this.observer !== undefined) return
    const target = document.body
    if (target === null) return
    this.observer = new MutationObserver(() => {
      if (this.projection !== undefined) this.schedule()
    })
    this.observer.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'data-row-key'],
    })
  }

  private schedule(): void {
    if (this.disposed || this.frame !== undefined) return
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined
      if (!this.disposed) this.render()
    })
  }

  private render(): void {
    const projection = this.projection
    if (projection === undefined) {
      this.cleanup()
      return
    }
    const roots = [...document.querySelectorAll<HTMLElement>(TREE_SELECTOR)]
    const nextRows = new Set<HTMLElement>()
    const nextSections = new Set<HTMLElement>()
    const sectionInfos: { section: HTMLElement; parent: HTMLElement | null; id: string }[] = []
    const requireFolder = this.options.requireFolderSlot?.() === true
    for (const root of roots) for (const rowEl of root.querySelectorAll<HTMLElement>(ROW_SELECTOR)) {
      const id = rowWorkspaceId(rowEl)
      const row = id === undefined ? undefined : projection.rows.get(id)
      const section = sectionOf(rowEl)
      if (row === undefined || id === undefined) {
        this.clearRowElement(rowEl)
        continue
      }
      nextRows.add(rowEl)
      toggleAttr(rowEl, ATTR_ROW, true)
      setAttr(rowEl, ATTR_COLOR, row.colorId)
      toggleAttr(rowEl, ATTR_COLOR_GLYPH, row.colorId !== undefined && row.iconColor === true)
      toggleAttr(rowEl, ATTR_COLOR_TITLE, row.colorId !== undefined && row.colorTitle === true)
      this.applyIcon(rowEl, row, requireFolder)
      toggleAttr(rowEl, ATTR_ICON_COLOR, row.iconKey !== undefined && row.colorId !== undefined && row.iconColor === true)
      toggleClass(rowEl, CLASS_DIM, row.dim)
      if (section !== undefined) {
        nextSections.add(section)
        toggleClass(section, CLASS_HIDDEN, row.hidden)
        sectionInfos.push({ section, parent: section.parentElement, id })
      } else {
        toggleClass(rowEl, CLASS_HIDDEN, row.hidden)
      }
    }

    const orderIndex = new Map<string, number>()
    for (const list of projection.order.values()) {
      list.forEach((id, index) => { if (!orderIndex.has(id)) orderIndex.set(id, index) })
    }
    const nextContainers = new Set<HTMLElement>()
    const byParent = new Map<HTMLElement, { section: HTMLElement; id: string }[]>()
    for (const info of sectionInfos) {
      if (info.parent === null) continue
      const list = byParent.get(info.parent)
      if (list === undefined) byParent.set(info.parent, [{ section: info.section, id: info.id }])
      else list.push({ section: info.section, id: info.id })
    }
    for (const [parent, infos] of byParent) {
      const ordered = infos.some(info => orderIndex.has(info.id))
      if (ordered) nextContainers.add(parent)
      toggleClass(parent, CLASS_ORDER, ordered)
      for (const info of infos) setOrder(info.section, ordered ? orderIndex.get(info.id) : undefined)
    }

    for (const root of roots) {
      for (const rowEl of root.querySelectorAll<HTMLElement>('[data-wvt-row]')) {
        if (nextRows.has(rowEl)) continue
        this.clearRowElement(rowEl)
      }
      for (const section of root.querySelectorAll<HTMLElement>(SECTION_SELECTOR)) {
        if (nextSections.has(section)) continue
        toggleClass(section, CLASS_HIDDEN, false)
        setOrder(section, undefined)
      }
      if (root.classList.contains(CLASS_ORDER) && !nextContainers.has(root)) root.classList.remove(CLASS_ORDER)
      for (const container of root.querySelectorAll<HTMLElement>('.' + CLASS_ORDER)) {
        if (!nextContainers.has(container)) container.classList.remove(CLASS_ORDER)
      }
    }
  }

  private applyIcon(rowEl: HTMLElement, row: RowModel, requireFolder: boolean): void {
    const iconKey = row.iconKey
    const folder = folderSlotOf(rowEl)
    if (folder === undefined) {
      if (requireFolder || iconKey !== undefined) {
        this.options.onDiagnostic?.('workspace row has no folder slot')
      }
      toggleAttr(rowEl, ATTR_ICON, false)
      this.removeLeading(rowEl)
      return
    }
    if (iconKey === undefined) {
      toggleAttr(rowEl, ATTR_ICON, false)
      this.removeLeading(rowEl)
      return
    }
    toggleAttr(rowEl, ATTR_ICON, true)
    const existing = folder.querySelector<HTMLElement>(':scope > [' + ATTR_LEADING + ']')
    if (existing !== undefined && existing !== null && this.leadingSignature.get(existing) === iconKey) return
    if (existing !== undefined && existing !== null) existing.remove()
    const leading = document.createElement('span')
    leading.setAttribute(ATTR_LEADING, '')
    leading.className = 'wvt-leading'
    const glyph = glyphElement(iconKey)
    if (glyph !== undefined) leading.append(glyph)
    folder.append(leading)
    this.leadingSignature.set(leading, iconKey)
  }

  private removeLeading(rowEl: HTMLElement): void {
    for (const leading of rowEl.querySelectorAll<HTMLElement>(':scope > [class*="folder"] > [' + ATTR_LEADING + ']')) {
      this.leadingSignature.delete(leading)
      leading.remove()
    }
  }

  private clearRowElement(rowEl: HTMLElement): void {
    toggleAttr(rowEl, ATTR_ROW, false)
    toggleAttr(rowEl, ATTR_COLOR, false)
    toggleAttr(rowEl, ATTR_COLOR_GLYPH, false)
    toggleAttr(rowEl, ATTR_COLOR_TITLE, false)
    toggleAttr(rowEl, ATTR_ICON, false)
    toggleAttr(rowEl, ATTR_ICON_COLOR, false)
    toggleClass(rowEl, CLASS_DIM, false)
    toggleClass(rowEl, CLASS_HIDDEN, false)
    this.removeLeading(rowEl)
  }

  private cleanup(): void {
    for (const root of document.querySelectorAll<HTMLElement>(TREE_SELECTOR)) {
      for (const rowEl of root.querySelectorAll<HTMLElement>('[data-wvt-row]')) this.clearRowElement(rowEl)
      for (const element of root.querySelectorAll<HTMLElement>('[' + ATTR_LEADING + ']')) element.remove()
      for (const section of root.querySelectorAll<HTMLElement>(SECTION_SELECTOR)) {
        toggleClass(section, CLASS_HIDDEN, false)
        setOrder(section, undefined)
      }
      if (root.classList.contains(CLASS_ORDER)) root.classList.remove(CLASS_ORDER)
      for (const container of root.querySelectorAll<HTMLElement>('.' + CLASS_ORDER)) container.classList.remove(CLASS_ORDER)
    }
    this.leadingSignature.clear()
  }
}
