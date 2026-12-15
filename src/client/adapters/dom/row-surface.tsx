/** Narrow DOM adapter for row presentation that native slots cannot express:
 * native colouring, archive hide/dim, and CSS order. Native slots own all
 * status/action/hover content. */

import type { RowProjection } from '../../../shared/types.ts'
import { ATTR_COLOR, ATTR_COLOR_GLYPH, ATTR_COLOR_TITLE, ATTR_ROW, CLASS_DIM, CLASS_HIDDEN, CLASS_ORDER } from '../../ui/styles.ts'
import { ROW_SELECTOR, SECTION_SELECTOR, rowWorkspaceId, sectionOf } from './selectors.ts'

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

export class DomRowSurface {
  private projection?: RowProjection
  private observer?: MutationObserver
  private frame?: number
  private disposed = false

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
    const nextRows = new Set<HTMLElement>()
    const nextSections = new Set<HTMLElement>()
    const sectionInfos: { section: HTMLElement; parent: HTMLElement | null; id: string }[] = []
    for (const rowEl of document.querySelectorAll<HTMLElement>(ROW_SELECTOR)) {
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
      toggleAttr(rowEl, ATTR_COLOR_GLYPH, row.colorId !== undefined && row.colorGlyph === true)
      toggleAttr(rowEl, ATTR_COLOR_TITLE, row.colorId !== undefined && row.colorTitle === true)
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

    for (const rowEl of document.querySelectorAll<HTMLElement>('[data-wvt-row]')) {
      if (nextRows.has(rowEl)) continue
      const section = sectionOf(rowEl)
      this.clearRowElement(rowEl)
      if (section !== undefined && !nextSections.has(section)) {
        toggleClass(section, CLASS_HIDDEN, false)
        setOrder(section, undefined)
      }
    }
    for (const section of document.querySelectorAll<HTMLElement>(SECTION_SELECTOR)) {
      if (nextSections.has(section)) continue
      toggleClass(section, CLASS_HIDDEN, false)
      setOrder(section, undefined)
    }
    for (const container of document.querySelectorAll<HTMLElement>('.' + CLASS_ORDER)) {
      if (!nextContainers.has(container)) container.classList.remove(CLASS_ORDER)
    }
  }

  private clearRowElement(rowEl: HTMLElement): void {
    toggleAttr(rowEl, ATTR_ROW, false)
    toggleAttr(rowEl, ATTR_COLOR, false)
    toggleAttr(rowEl, ATTR_COLOR_GLYPH, false)
    toggleAttr(rowEl, ATTR_COLOR_TITLE, false)
    toggleClass(rowEl, CLASS_DIM, false)
    toggleClass(rowEl, CLASS_HIDDEN, false)
  }

  private cleanup(): void {
    for (const rowEl of document.querySelectorAll<HTMLElement>('[data-wvt-row]')) this.clearRowElement(rowEl)
    for (const section of document.querySelectorAll<HTMLElement>(SECTION_SELECTOR)) {
      toggleClass(section, CLASS_HIDDEN, false)
      setOrder(section, undefined)
    }
    for (const container of document.querySelectorAll<HTMLElement>('.' + CLASS_ORDER)) container.classList.remove(CLASS_ORDER)
  }
}
