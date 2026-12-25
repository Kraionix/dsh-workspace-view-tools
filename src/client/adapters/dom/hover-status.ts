/**
 * Adds the Workspace status block to the shipped Workspace HoverCard.
 *
 * The shipped card has no Workspace-specific slot, so this adapter links the
 * portaled card back to its anchor through the HoverCard's CSS anchor name.
 * That keeps it correct for nested Workspaces and multiple open cards; the
 * card's own title, path, copy gesture, and created time stay untouched.
 */

import type { StatusState } from '../../../shared/types.ts'
import { HOVER_ANCHOR_SELECTOR, HOVER_CONTENT_SELECTOR, ROW_SELECTOR, workspaceIdOf } from './selectors.ts'

export interface HoverStatusLine {
  readonly state: StatusState
  readonly label: string
}

export interface HoverStatusOptions {
  getLines(workspaceId: string): readonly HoverStatusLine[]
}

interface Entry {
  readonly block: HTMLElement
  workspaceId: string
  signature: string
}

const BLOCK_CLASS = 'wvt-hover-status'

function stateDot(state: StatusState): HTMLElement {
  if (state !== 'ongoing') {
    const dot = document.createElement('span')
    dot.className = 'wvt-state-dot'
    dot.dataset.state = state
    dot.style.width = '10px'
    dot.style.height = '10px'
    dot.setAttribute('aria-hidden', 'true')
    return dot
  }
  const edge = 14
  const spinner = document.createElement('span')
  spinner.className = 'wvt-spinner'
  spinner.dataset.state = 'ongoing'
  spinner.style.width = `${edge}px`
  spinner.style.height = `${edge}px`
  spinner.style.setProperty('--dsh-state-dot-stroke', `${edge / 12}px`)
  spinner.style.setProperty('--dsh-state-dot-inset', `${edge / 16}px`)
  spinner.setAttribute('aria-hidden', 'true')
  const track = document.createElement('span')
  track.className = 'wvt-spinner-track'
  const rotor = document.createElement('span')
  rotor.className = 'wvt-spinner-rotor'
  for (const side of ['left', 'right'] as const) {
    const clip = document.createElement('span')
    clip.className = 'wvt-spinner-clip'
    clip.dataset.side = side
    const arc = document.createElement('span')
    arc.className = 'wvt-spinner-arc'
    clip.append(arc)
    rotor.append(clip)
  }
  spinner.append(track, rotor)
  return spinner
}

function statusLine(line: HoverStatusLine): HTMLElement {
  const row = document.createElement('div')
  row.className = 'wvt-hover-status-line'
  const label = document.createElement('span')
  label.className = 'wvt-hover-status-label'
  label.textContent = line.label
  row.append(stateDot(line.state), label)
  return row
}

/** Resolve the portaled card's anchor to the Workspace row it decorates. */
function workspaceIdOfCard(content: HTMLElement): string | undefined {
  const card = content.parentElement
  if (card === null) return undefined
  const anchorName = card.style.getPropertyValue('position-anchor').trim()
  if (anchorName === '') return undefined
  for (const anchor of document.querySelectorAll(HOVER_ANCHOR_SELECTOR)) {
    if (!(anchor instanceof HTMLElement)) continue
    if (anchor.style.getPropertyValue('anchor-name').trim() !== anchorName) continue
    const row = anchor.querySelector(ROW_SELECTOR)
    if (row instanceof HTMLElement) return workspaceIdOf(row)
  }
  return undefined
}

export class WorkspaceHoverStatus {
  private readonly entries = new Map<HTMLElement, Entry>()
  private readonly contentHosts = new Map<HTMLElement, MutationObserver>()
  private observer?: MutationObserver
  private frame?: number
  private started = false

  constructor(private readonly options: HoverStatusOptions) {}

  start(): void {
    if (this.started) return
    this.started = true
    this.observer = new MutationObserver(records => {
      if (records.some(record => record.addedNodes.length > 0 || record.removedNodes.length > 0)) this.schedule()
    })
    // The HoverCard portal mounts as a direct body child; observing only the
    // body's children avoids the sidebar's streaming subtree traffic.
    this.observer.observe(document.body, { childList: true })
    this.sync()
  }

  stop(): void {
    this.started = false
    this.observer?.disconnect()
    this.observer = undefined
    for (const observer of this.contentHosts.values()) observer.disconnect()
    this.contentHosts.clear()
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    for (const entry of this.entries.values()) entry.block.remove()
    this.entries.clear()
  }

  /** Reconcile every open card against the current projection. */
  sync(): void {
    if (!this.started) return
    const seen = new Set<HTMLElement>()
    for (const content of document.querySelectorAll<HTMLElement>(HOVER_CONTENT_SELECTOR)) {
      const workspaceId = workspaceIdOfCard(content)
      if (workspaceId === undefined) continue
      seen.add(content)
      this.observeContentHost(content)
      this.decorate(content, workspaceId)
    }
    for (const [content, entry] of [...this.entries]) {
      if (seen.has(content) && content.isConnected) continue
      entry.block.remove()
      this.entries.delete(content)
    }
    for (const [host, observer] of [...this.contentHosts]) {
      if (host.isConnected) continue
      observer.disconnect()
      this.contentHosts.delete(host)
    }
  }

  /** Watch the mounted card body so a copied/restored HoverCard content remount re-decorates. */
  private observeContentHost(content: HTMLElement): void {
    const host = content.parentElement
    if (host === null || this.contentHosts.has(host)) return
    const observer = new MutationObserver(records => {
      if (records.some(record => record.addedNodes.length > 0 || record.removedNodes.length > 0)) this.schedule()
    })
    observer.observe(host, { childList: true, subtree: true })
    this.contentHosts.set(host, observer)
  }

  private decorate(content: HTMLElement, workspaceId: string): void {
    let entry = this.entries.get(content)
    if (entry === undefined || !entry.block.isConnected) {
      const block = document.createElement('div')
      block.className = BLOCK_CLASS
      block.setAttribute('data-wvt-hover-status', '')
      content.append(block)
      entry = { block, workspaceId, signature: '' }
      this.entries.set(content, entry)
    }
    if (entry.workspaceId !== workspaceId) {
      entry.workspaceId = workspaceId
      entry.signature = ''
    }
    const lines = this.options.getLines(workspaceId)
    if (lines.length === 0) {
      entry.block.remove()
      this.entries.delete(content)
      return
    }
    const signature = lines.map(line => `${line.state}:${line.label}`).join('\n')
    if (signature === entry.signature) return
    entry.block.replaceChildren(...lines.map(statusLine))
    entry.signature = signature
  }

  private schedule(): void {
    if (!this.started || this.frame !== undefined) return
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined
      if (this.started) this.sync()
    })
  }
}
