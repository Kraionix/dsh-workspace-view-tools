/** Library editors: colours, tags, and built-in folder icons. */

import React, { useMemo, useState } from 'react'
import type { Translate } from '../../../shared/i18n.ts'
import { DEFAULT_ICONS, DEFAULT_PALETTE, DEFAULT_TAGS, LIMITS } from '../../../shared/defaults.ts'
import { ICON_KEYS } from '../../../shared/icons.ts'
import { uniqueId } from '../../../shared/ids.ts'
import type { IconEntry, PaletteEntry, PluginSettings, TagEntry } from '../../../shared/types.ts'
import { validateIconDraft, validatePaletteDraft, validateTagDraft } from '../../domain/settings-model.ts'
import { moveItem } from '../../application/reorder.ts'
import { useAnchoredPosition } from '../overlay/useAnchoredPosition.ts'
import type { AnchorInput } from '../overlay/anchor.ts'
import { FolderIconGlyph } from '../FolderIconGlyph.tsx'
import { ColorPicker, defaultColorChannel } from './ColorPicker.tsx'
import { ReorderList } from './ReorderList.tsx'
import { TagEmojiPicker } from './TagEmojiPicker.tsx'
import { ChevronIcon } from '../icons.tsx'
import { usePreviewFocusStore, usePreviewIndex } from './PreviewFocus.tsx'

function CloseGlyph(): React.ReactNode {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="m3.5 3.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

export interface PaletteEditorProps {
  readonly draft: PluginSettings
  readonly t: Translate
  readonly previewsEnabled?: boolean
  onChange(palette: readonly PaletteEntry[]): void
}

export function PaletteEditor(props: PaletteEditorProps): React.ReactNode {
  const { draft, t, onChange } = props
  const [picker, setPicker] = useState<{ index: number; channel: 'light' | 'dark'; anchor: HTMLElement } | undefined>()
  const [listOpen, setListOpen] = useState(true)
  const previewFocus = usePreviewFocusStore()
  const previewIndex = usePreviewIndex('palette-editor')
  const enabled = draft.featureFolderColors
  const previewAllowed = enabled && props.previewsEnabled !== false
  const previewTarget = (index: number): { id: 'palette-editor'; labelKey: string; itemIndex: number; itemLabel: string } => ({
    id: 'palette-editor', labelKey: 'settings.colors', itemIndex: index, itemLabel: draft.palette[index]?.label ?? '',
  })
  const previewItem = (index: number): void => {
    if (!previewAllowed) return
    previewFocus.hoverItem(previewTarget(index))
  }
  const previewFocusItem = (index: number): void => {
    if (!previewAllowed) return
    previewFocus.focusEnter(previewTarget(index))
  }
  const listId = 'wvt-palette-list'
  const taken = useMemo(() => new Set(draft.palette.map(entry => entry.id)), [draft.palette])
  const errors = draft.palette.map((entry, index) => validatePaletteDraft(
    entry, draft.palette.filter((_, other) => other !== index).map(candidate => candidate.id),
  ))
  const invalid = errors.some(entry => Object.keys(entry).length > 0)
  const edit = (index: number, patch: Partial<PaletteEntry>): void => {
    onChange(draft.palette.map((entry, position) => position === index ? { ...entry, ...patch } : entry))
  }
  const pickerEntry = picker === undefined ? undefined : draft.palette[picker.index]
  return (
    <div className={'wvt-library-shell wvt-editor-card' + (enabled ? '' : ' is-disabled')} data-wvt-editor="palette">
      <div className="wvt-card-head">
        <button
          type="button"
          className="wvt-library-toggle"
          aria-expanded={listOpen}
          aria-controls={listId}
          aria-label={t(listOpen ? 'settings.optionsCollapse' : 'settings.options', { label: t('settings.colors') })}
          onClick={() => { setListOpen(current => !current) }}
        >
          <span className="wvt-settings-group-chevron" aria-hidden="true"><ChevronIcon open={listOpen} size={14} /></span>
          <h3 className="wvt-card-title">{t('settings.palette', { count: draft.palette.length })}</h3>
        </button>
        <span className="wvt-spacer" />
        <button
          type="button"
          className="wvt-btn wvt-btn-ghost wvt-btn-sm"
          disabled={!enabled}
          onClick={() => onChange(DEFAULT_PALETTE.map(entry => ({ ...entry })))}
        >{t('settings.reset')}</button>
        <button
          type="button"
          className="wvt-btn wvt-btn-outline wvt-btn-sm"
          disabled={!enabled || draft.palette.length >= LIMITS.paletteEntries}
          onClick={() => {
            const label = t('settings.newColor')
            onChange([...draft.palette, { id: uniqueId(label, taken), label, light: '#4b4fc4', dark: '#a5b4ff' }])
          }}
        >{t('settings.add')}</button>
      </div>
      {listOpen ? (
      <div className="wvt-card-body" id={listId} aria-disabled={!enabled}>
        {enabled ? null : <div className="wvt-settings-hint">{t('settings.colorsDisabled')}</div>}
        {draft.palette.length === 0 ? <div className="wvt-settings-hint">{t('settings.emptyPalette')}</div> : null}
        <ReorderList
          items={draft.palette}
          itemKey={(entry, index) => entry.id + ':' + index}
          label={t('settings.colors')}
          itemLabel={entry => entry.label}
          t={t}
          disabled={!enabled}
          {...(enabled && previewIndex !== undefined ? { previewIndex } : {})}
          onItemHover={previewItem}
          onItemFocus={previewFocusItem}
          onMove={(from, to) => onChange(moveItem(draft.palette, from, to))}
        >
          {(entry, index) => (
            <div className="wvt-color-row">
              <button
                type="button"
                className="wvt-swatch"
                style={{ background: entry.light }}
                aria-label={t('settings.editColor', { label: entry.label })}
                disabled={!enabled}
                onClick={event => setPicker({ index, channel: defaultColorChannel(), anchor: event.currentTarget })}
              />
              <input
                className={'wvt-input wvt-color-name' + (errors[index]?.label === undefined ? '' : ' invalid')}
                value={entry.label}
                aria-label={t('settings.label')}
                disabled={!enabled}
                onChange={event => edit(index, { label: event.target.value })}
              />
              {(['light', 'dark'] as const).map(channel => (
                <button
                  key={channel}
                  type="button"
                  className={'wvt-chip' + (picker?.index === index && picker.channel === channel ? ' active' : '')}
                  disabled={!enabled}
                  onClick={event => setPicker({ index, channel, anchor: event.currentTarget })}
                >
                  <span className="wvt-chip-dot" style={{ background: entry[channel] }} aria-hidden="true" />
                  {t('settings.' + channel)} {entry[channel]}
                </button>
              ))}
              <button
                type="button"
                className="wvt-iconbtn"
                aria-label={t('settings.remove')}
                disabled={!enabled}
                onClick={() => onChange(draft.palette.filter((_, position) => position !== index))}
              ><CloseGlyph /></button>
            </div>
          )}
        </ReorderList>
        <div className="wvt-toolbar">
          <span className="wvt-settings-hint">{invalid ? t('settings.invalid') : t('settings.limitsColors', { max: LIMITS.paletteEntries })}</span>
        </div>
      </div>
      ) : null}
      {picker !== undefined && pickerEntry !== undefined ? (
        <ColorPicker
          entry={pickerEntry}
          channel={picker.channel}
          anchor={picker.anchor}
          t={t}
          draggable={draft.popoverMovement !== 'fixed'}
          onChange={(channel, hex) => edit(picker.index, { [channel]: hex })}
          onChannelChange={(channel) => {
            setPicker(current => current === undefined || current.channel === channel ? current : { ...current, channel })
          }}
          onClose={() => setPicker(undefined)}
        />
      ) : null}
    </div>
  )
}

export interface TagEditorProps {
  readonly draft: PluginSettings
  readonly t: Translate
  readonly previewsEnabled?: boolean
  onChange(tags: readonly TagEntry[]): void
}

export function TagEditor(props: TagEditorProps): React.ReactNode {
  const { draft, t, onChange } = props
  const [emojiAt, setEmojiAt] = useState<{ index: number; anchor: HTMLElement } | undefined>()
  const [listOpen, setListOpen] = useState(true)
  const previewFocus = usePreviewFocusStore()
  const previewIndex = usePreviewIndex('tags-editor')
  const enabled = draft.featureTags
  const previewAllowed = enabled && props.previewsEnabled !== false
  const previewTarget = (index: number): { id: 'tags-editor'; labelKey: string; itemIndex: number; itemLabel: string } => ({
    id: 'tags-editor', labelKey: 'settings.tags', itemIndex: index, itemLabel: draft.tagPalette[index]?.label ?? '',
  })
  const previewItem = (index: number): void => {
    if (!previewAllowed) return
    previewFocus.hoverItem(previewTarget(index))
  }
  const previewFocusItem = (index: number): void => {
    if (!previewAllowed) return
    previewFocus.focusEnter(previewTarget(index))
  }
  const listId = 'wvt-tags-list'
  const taken = useMemo(() => new Set(draft.tagPalette.map(entry => entry.id)), [draft.tagPalette])
  const errors = draft.tagPalette.map((entry, index) => validateTagDraft(
    entry, draft.tagPalette.filter((_, other) => other !== index).map(candidate => candidate.id),
  ))
  const invalid = errors.some(entry => Object.keys(entry).length > 0)
  const edit = (index: number, patch: Partial<TagEntry>): void => {
    onChange(draft.tagPalette.map((entry, position) => position === index ? { ...entry, ...patch } : entry))
  }
  const emojiEntry = emojiAt === undefined ? undefined : draft.tagPalette[emojiAt.index]
  return (
    <div className={'wvt-library-shell wvt-editor-card' + (enabled ? '' : ' is-disabled')} data-wvt-editor="tags">
      <div className="wvt-card-head">
        <button
          type="button"
          className="wvt-library-toggle"
          aria-expanded={listOpen}
          aria-controls={listId}
          aria-label={t(listOpen ? 'settings.optionsCollapse' : 'settings.options', { label: t('settings.tags') })}
          onClick={() => { setListOpen(current => !current) }}
        >
          <span className="wvt-settings-group-chevron" aria-hidden="true"><ChevronIcon open={listOpen} size={14} /></span>
          <h3 className="wvt-card-title">{t('settings.tagsList', { count: draft.tagPalette.length })}</h3>
        </button>
        <span className="wvt-spacer" />
        <button
          type="button"
          className="wvt-btn wvt-btn-ghost wvt-btn-sm"
          disabled={!enabled}
          onClick={() => onChange(DEFAULT_TAGS.map(entry => ({ ...entry })))}
        >{t('settings.reset')}</button>
        <button
          type="button"
          className="wvt-btn wvt-btn-outline wvt-btn-sm"
          disabled={!enabled || draft.tagPalette.length >= LIMITS.tagEntries}
          onClick={() => {
            const label = t('settings.newTag')
            onChange([...draft.tagPalette, { id: uniqueId(label, taken), label, emoji: '🏷' }])
          }}
        >{t('settings.add')}</button>
      </div>
      {listOpen ? (
      <div className="wvt-card-body" id={listId} aria-disabled={!enabled}>
        {enabled ? null : <div className="wvt-settings-hint">{t('settings.tagsDisabled')}</div>}
        {draft.tagPalette.length === 0 ? <div className="wvt-settings-hint">{t('settings.emptyTags')}</div> : null}
        <ReorderList
          items={draft.tagPalette}
          itemKey={(entry, index) => entry.id + ':' + index}
          label={t('settings.tags')}
          itemLabel={entry => entry.label}
          t={t}
          disabled={!enabled}
          {...(enabled && previewIndex !== undefined ? { previewIndex } : {})}
          onItemHover={previewItem}
          onItemFocus={previewFocusItem}
          onMove={(from, to) => onChange(moveItem(draft.tagPalette, from, to))}
        >
          {(entry, index) => (
            <div className="wvt-tag-row">
              <button
                type="button"
                className={'wvt-emoji-button' + (errors[index]?.emoji === undefined ? '' : ' invalid')}
                aria-label={t('settings.emoji')}
                disabled={!enabled}
                onClick={event => setEmojiAt({ index, anchor: event.currentTarget })}
              >{entry.emoji}</button>
              <input
                className={'wvt-input wvt-tag-name' + (errors[index]?.label === undefined ? '' : ' invalid')}
                value={entry.label}
                aria-label={t('settings.label')}
                disabled={!enabled}
                onChange={event => edit(index, { label: event.target.value })}
              />
              <button
                type="button"
                className="wvt-iconbtn"
                aria-label={t('settings.remove')}
                disabled={!enabled}
                onClick={() => onChange(draft.tagPalette.filter((_, position) => position !== index))}
              ><CloseGlyph /></button>
            </div>
          )}
        </ReorderList>
        <div className="wvt-toolbar">
          <span className="wvt-settings-hint">{invalid ? t('settings.invalid') : t('settings.limitsTags', { max: LIMITS.tagEntries })}</span>
        </div>
      </div>
      ) : null}
      {emojiAt !== undefined && emojiEntry !== undefined ? (
        <TagEmojiPicker
          anchor={emojiAt.anchor}
          t={t}
          draggable={draft.popoverMovement !== 'fixed'}
          onPick={emoji => edit(emojiAt.index, { emoji })}
          onClose={() => setEmojiAt(undefined)}
        />
      ) : null}
    </div>
  )
}

function IconPicker(props: { anchor: AnchorInput; t: Translate; draggable?: boolean; onPick(icon: string): void; onClose(): void }): React.ReactNode {
  const position = useAnchoredPosition({ anchor: props.anchor, placement: 'below-start', gap: 6, width: 248, draggable: props.draggable !== false })
  const [selected, setSelected] = React.useState<string | undefined>()
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape') { event.preventDefault(); props.onClose() } }
    const anchorElement = position.snapshot?.element
    const onPointer = (event: PointerEvent): void => {
      if (position.ref.current !== null && event.target instanceof Node && !position.ref.current.contains(event.target) && !anchorElement?.contains(event.target)) props.onClose()
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
    }
  }, [props, position.ref, position.snapshot])
  return (
    <div
      ref={position.ref}
      className={'wvt-emoji-pop wvt-icon-picker' + (position.dragging ? ' is-dragging' : '')}
      role="dialog"
      aria-label={props.t('settings.iconPickerTitle')}
      style={position.style}
      data-wvt-drag-handle={props.draggable === false ? undefined : ''}
      onPointerDown={(event) => {
        if (props.draggable === false) return
        if (event.button !== 0) return
        const target = event.target instanceof Element ? event.target : null
        if (target === null || target.closest('button, input, textarea, select') !== null) return
        position.startDrag(event)
      }}
    >
      <div className="wvt-icon-grid">
        {ICON_KEYS.map(key => (
          <button
            key={key}
            type="button"
            className={'wvt-icon-cell' + (selected === key ? ' is-selected' : '')}
            aria-label={key}
            title={key}
            onClick={() => { props.onPick(key); setSelected(key) }}
          >
            <FolderIconGlyph icon={key} size={18} />
          </button>
        ))}
      </div>
    </div>
  )
}

export interface IconEditorProps {
  readonly draft: PluginSettings
  readonly t: Translate
  readonly previewsEnabled?: boolean
  onChange(icons: readonly IconEntry[]): void
}

export function IconEditor(props: IconEditorProps): React.ReactNode {
  const { draft, t, onChange } = props
  const [pickerAt, setPickerAt] = useState<{ index: number; anchor: HTMLElement } | undefined>()
  const [listOpen, setListOpen] = useState(true)
  const previewFocus = usePreviewFocusStore()
  const previewIndex = usePreviewIndex('icons-editor')
  const enabled = draft.featureFolderIcons
  const previewAllowed = enabled && props.previewsEnabled !== false
  const previewTarget = (index: number): { id: 'icons-editor'; labelKey: string; itemIndex: number; itemLabel: string } => ({
    id: 'icons-editor', labelKey: 'settings.icons', itemIndex: index, itemLabel: draft.iconPalette[index]?.label ?? '',
  })
  const previewItem = (index: number): void => {
    if (!previewAllowed) return
    previewFocus.hoverItem(previewTarget(index))
  }
  const previewFocusItem = (index: number): void => {
    if (!previewAllowed) return
    previewFocus.focusEnter(previewTarget(index))
  }
  const listId = 'wvt-icons-list'
  const errors = draft.iconPalette.map((entry, index) => validateIconDraft(
    entry, draft.iconPalette.filter((_, other) => other !== index).map(candidate => candidate.id),
  ))
  const invalid = errors.some(entry => Object.keys(entry).length > 0)
  const edit = (index: number, patch: Partial<IconEntry>): void => {
    onChange(draft.iconPalette.map((entry, position) => position === index ? { ...entry, ...patch } : entry))
  }
  const pickerEntry = pickerAt === undefined ? undefined : draft.iconPalette[pickerAt.index]
  return (
    <div className={'wvt-library-shell wvt-editor-card' + (enabled ? '' : ' is-disabled')} data-wvt-editor="icons">
      <div className="wvt-card-head">
        <button
          type="button"
          className="wvt-library-toggle"
          aria-expanded={listOpen}
          aria-controls={listId}
          aria-label={t(listOpen ? 'settings.optionsCollapse' : 'settings.options', { label: t('settings.icons') })}
          onClick={() => { setListOpen(current => !current) }}
        >
          <span className="wvt-settings-group-chevron" aria-hidden="true"><ChevronIcon open={listOpen} size={14} /></span>
          <h3 className="wvt-card-title">{t('settings.iconsList', { count: draft.iconPalette.length })}</h3>
        </button>
        <span className="wvt-spacer" />
        <button
          type="button"
          className="wvt-btn wvt-btn-ghost wvt-btn-sm"
          disabled={!enabled}
          onClick={() => onChange(DEFAULT_ICONS.map(entry => ({ ...entry })))}
        >{t('settings.reset')}</button>
        <button
          type="button"
          className="wvt-btn wvt-btn-outline wvt-btn-sm"
          disabled={!enabled || draft.iconPalette.length >= LIMITS.iconEntries}
          onClick={() => {
            const used = new Set(draft.iconPalette.map(entry => entry.icon))
            const nextIcon = ICON_KEYS.find(key => !used.has(key)) ?? ICON_KEYS[0]!
            const label = t('settings.newIcon')
            const taken = new Set(draft.iconPalette.map(entry => entry.id))
            onChange([...draft.iconPalette, { id: uniqueId(label, taken), label, icon: nextIcon }])
          }}
        >{t('settings.add')}</button>
      </div>
      {listOpen ? (
      <div className="wvt-card-body" id={listId} aria-disabled={!enabled}>
        {enabled ? null : <div className="wvt-settings-hint">{t('settings.iconsDisabled')}</div>}
        {draft.iconPalette.length === 0 ? <div className="wvt-settings-hint">{t('settings.emptyIcons')}</div> : null}
        <ReorderList
          items={draft.iconPalette}
          itemKey={(entry, index) => entry.id + ':' + index}
          label={t('settings.icons')}
          itemLabel={entry => entry.label}
          t={t}
          disabled={!enabled}
          {...(enabled && previewIndex !== undefined ? { previewIndex } : {})}
          onItemHover={previewItem}
          onItemFocus={previewFocusItem}
          onMove={(from, to) => onChange(moveItem(draft.iconPalette, from, to))}
        >
          {(entry, index) => (
            <div className="wvt-icon-row">
              <button
                type="button"
                className="wvt-glyph-button"
                aria-label={t('settings.iconGlyphAria', { label: entry.label })}
                disabled={!enabled}
                onClick={event => setPickerAt({ index, anchor: event.currentTarget })}
              >
                <FolderIconGlyph icon={entry.icon} size={18} />
              </button>
              <input
                className={'wvt-input wvt-icon-name' + (errors[index]?.label === undefined ? '' : ' invalid')}
                value={entry.label}
                aria-label={t('settings.label')}
                disabled={!enabled}
                onChange={event => edit(index, { label: event.target.value })}
              />
              <button
                type="button"
                className="wvt-iconbtn"
                aria-label={t('settings.remove')}
                disabled={!enabled}
                onClick={() => onChange(draft.iconPalette.filter((_, position) => position !== index))}
              ><CloseGlyph /></button>
            </div>
          )}
        </ReorderList>
        <div className="wvt-toolbar">
          <span className="wvt-settings-hint">{invalid ? t('settings.invalid') : t('settings.limitsIcons', { max: LIMITS.iconEntries })}</span>
        </div>
      </div>
      ) : null}
      {pickerAt !== undefined && pickerEntry !== undefined ? (
        <IconPicker
          anchor={pickerAt.anchor}
          t={t}
          draggable={draft.popoverMovement !== 'fixed'}
          onPick={icon => edit(pickerAt.index, { icon: icon as IconEntry['icon'] })}
          onClose={() => setPickerAt(undefined)}
        />
      ) : null}
    </div>
  )
}
