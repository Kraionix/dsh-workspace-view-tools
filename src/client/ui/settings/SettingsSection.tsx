/** The plugin's settings page inside the shipped Settings shell. */

import React, { useEffect, useRef, useState } from 'react'
import { DEFAULT_PALETTE, DEFAULT_SETTINGS, DEFAULT_TAGS, LIMITS } from '../../../shared/defaults.ts'
import { uniqueId } from '../../../shared/ids.ts'
import type { Translate } from '../../../shared/i18n.ts'
import type { PaletteEntry, PluginSettings, TagEntry } from '../../../shared/types.ts'
import { isValidCommentMaxChars, normalizeSettings, validatePaletteDraft, validateTagDraft } from '../../domain/settings-model.ts'
import type { PageSnapshot, PageStore } from '../../application/page-store.ts'
import type { SettingsService } from '../../application/settings-service.ts'
import { FEATURES } from '../../application/feature-registry.ts'
import {
  STATUS_COLLAPSE_OPTIONS, STATUS_DISPLAY_OPTIONS, subSettingsOf, subSettingEnabled,
} from '../../application/sub-settings.ts'
import { Button } from '../stock/Button.tsx'
import { Switch } from '../stock/Switch.tsx'
import { ChevronIcon } from '../icons.tsx'
import { ColorPicker } from './ColorPicker.tsx'
import { SettingsPreview } from './SettingsPreview.tsx'
import { SelectButton } from './SelectButton.tsx'
import { TagEmojiPicker } from './TagEmojiPicker.tsx'
import { InteractivePreview } from './InteractivePreview.tsx'

export interface SettingsSectionProps {
  t: Translate
  service: SettingsService
  page: PageStore
}

type Notice = 'saved' | 'conflict' | 'invalid' | undefined

const BOOLEAN_FIELDS = [
  'featurePins', 'featureArchiveHiding', 'featureIndicators', 'featureRootIndicator',
  'featureSubagentActivity', 'featureFolderColors', 'folderColorGlyph', 'folderColorTitle',
  'featureTags', 'featureComments', 'commentMarkdown',
] as const

function entryKey(entry: PaletteEntry | TagEntry, index: number): string {
  return entry.id + ':' + index
}

export function SettingsSection(props: SettingsSectionProps): React.ReactNode {
  const { t, service } = props
  const [snapshot, setSnapshot] = useState(() => service.getSnapshot())
  const [draft, setDraft] = useState<PluginSettings>(() => normalizeSettings(snapshot.settings))
  const [baseRevision, setBaseRevision] = useState<number | undefined>(snapshot.revision)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<Notice>()
  const [page, setPage] = useState<PageSnapshot>(() => props.page.getSnapshot())
  const [picker, setPicker] = useState<{ index: number; channel: 'light' | 'dark'; anchor: HTMLElement } | null>(null)
  const [emojiAt, setEmojiAt] = useState<{ index: number; anchor: HTMLElement } | null>(null)
  const [openGroups, setOpenGroups] = useState<ReadonlySet<string>>(() => new Set())
  const [tab, setTab] = useState<'settings' | 'preview'>('settings')
  const [openFeatures, setOpenFeatures] = useState(true)
  const [openStatus, setOpenStatus] = useState(true)
  const [openEditors, setOpenEditors] = useState({ palette: true, tags: true })
  const dirtyRef = useRef(false)
  dirtyRef.current = dirty
  const savingRef = useRef(false)

  useEffect(() => service.subscribe(() => setSnapshot(service.getSnapshot())), [service])
  useEffect(() => {
    setPage(props.page.getSnapshot())
    return props.page.subscribe(() => setPage(props.page.getSnapshot()))
  }, [props.page])

  useEffect(() => {
    if (snapshot.revision === undefined) return
    if (savingRef.current) {
      setBaseRevision(snapshot.revision)
      return
    }
    if (baseRevision === undefined) {
      if (!dirtyRef.current) setDraft(normalizeSettings(snapshot.settings))
      setBaseRevision(snapshot.revision)
      return
    }
    if (snapshot.revision === baseRevision) return
    setDraft(normalizeSettings(snapshot.settings))
    setBaseRevision(snapshot.revision)
    setDirty(false)
    setNotice(dirtyRef.current ? 'conflict' : undefined)
  }, [snapshot.revision, snapshot.settings, baseRevision])

  const update = <K extends keyof PluginSettings>(field: K, value: PluginSettings[K]): void => {
    setDraft(current => ({ ...current, [field]: value }))
    setDirty(true)
    setNotice(undefined)
  }

  const toggleGroup = (id: string): void => {
    setOpenGroups(current => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  const toggleEditor = (key: 'palette' | 'tags'): void => {
    setOpenEditors(current => ({ ...current, [key]: !current[key] }))
  }

  const invalidPalette = draft.palette.some((entry, index) => Object.keys(
    validatePaletteDraft(entry, draft.palette.filter((_, other) => other !== index).map(candidate => candidate.id)),
  ).length > 0)
  const invalidTags = draft.tagPalette.some((entry, index) => Object.keys(
    validateTagDraft(entry, draft.tagPalette.filter((_, other) => other !== index).map(candidate => candidate.id)),
  ).length > 0)
  const invalidCommentLimit = !isValidCommentMaxChars(draft.commentMaxChars)
  const invalid = invalidPalette || invalidTags || invalidCommentLimit
  const paletteEnabled = draft.featureFolderColors
  const tagsEnabled = draft.featureTags
  const statusEnabled = draft.featureIndicators
  const available = snapshot.status === 'ready' && snapshot.writable
  const canSave = available && dirty && !saving && !invalid

  const onChangeBoolean = (field: typeof BOOLEAN_FIELDS[number], value: boolean): void => {
    update(field, value)
  }

  const save = async (): Promise<void> => {
    if (!canSave) return
    setSaving(true)
    savingRef.current = true
    setNotice(undefined)
    try {
      const accepted = await service.write(draft, snapshot.revision)
      const next = service.getSnapshot()
      if (accepted) {
        setDraft(normalizeSettings(next.settings))
        setDirty(false)
        setNotice('saved')
        setBaseRevision(next.revision)
      } else {
        setDraft(normalizeSettings(next.settings))
        setBaseRevision(next.revision ?? snapshot.revision)
        setDirty(false)
        setNotice('conflict')
      }
    } catch {
      setNotice('conflict')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const discard = (): void => {
    setDraft(normalizeSettings(snapshot.settings))
    setDirty(false)
    setNotice(undefined)
  }

  const paletteTaken = new Set(draft.palette.map(entry => entry.id))
  const tagTaken = new Set(draft.tagPalette.map(entry => entry.id))
  const pickerEntry = picker === null ? undefined : draft.palette[picker.index]
  const emojiEntry = emojiAt === null ? undefined : draft.tagPalette[emojiAt.index]

  const editPalette = (index: number, patch: Partial<PaletteEntry>): void => {
    update('palette', draft.palette.map((entry, position) => position === index ? { ...entry, ...patch } : entry))
  }
  const editTag = (index: number, patch: Partial<TagEntry>): void => {
    update('tagPalette', draft.tagPalette.map((entry, position) => position === index ? { ...entry, ...patch } : entry))
  }

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const next = event.key === 'ArrowLeft' || event.key === 'Home' ? 'settings' : 'preview'
    setTab(next)
    const tablist = event.currentTarget.parentElement
    requestAnimationFrame(() => {
      tablist?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next === 'settings' ? 0 : 1]?.focus()
    })
  }

  return (
    <div className="wvt-settings-page">
      <h1 className="wvt-settings-title">{t('settings.title')}</h1>
      <p className="wvt-settings-lead">{t('settings.lead')}</p>

      <div className="wvt-settings-tabs" role="tablist" aria-label={t('settings.tabs')}>
        <button
          type="button"
          role="tab"
          id="wvt-tab-settings"
          className="wvt-settings-tab"
          aria-selected={tab === 'settings'}
          aria-controls="wvt-panel-settings"
          tabIndex={tab === 'settings' ? 0 : -1}
          onClick={() => setTab('settings')}
          onKeyDown={onTabKeyDown}
        >
          {t('settings.tabSettings')}
        </button>
        <button
          type="button"
          role="tab"
          id="wvt-tab-preview"
          className="wvt-settings-tab"
          aria-selected={tab === 'preview'}
          aria-controls="wvt-panel-preview"
          tabIndex={tab === 'preview' ? 0 : -1}
          onClick={() => setTab('preview')}
          onKeyDown={onTabKeyDown}
        >
          {t('settings.tabPreview')}
        </button>
      </div>

      {tab === 'settings' ? (
      <div className="wvt-tab-panel" role="tabpanel" id="wvt-panel-settings" aria-labelledby="wvt-tab-settings">

      <section className="wvt-card" aria-labelledby="wvt-support-title">
        <h2 className="wvt-card-title" id="wvt-support-title">{t('settings.support')}</h2>
        <div className="wvt-settings-support">
          <span>{page.version === undefined ? t('settings.unknown') : t('settings.running', { version: page.version })}</span>
          <span className={page.contract === 'failed' ? 'wvt-settings-error' : 'wvt-settings-hint'}>
            {page.contract === 'ok' ? t('settings.contractOk') : page.contract === 'failed' ? t('settings.contractFailed') : t('settings.contractPending')}
          </span>
          {page.viewMode === 'flat' ? <span className="wvt-settings-hint">{t('settings.flat')}</span> : null}
          {page.failure === undefined ? null : <span className="wvt-settings-error">{t('settings.failure', { message: page.failure })}</span>}
        </div>
      </section>

      <section className="wvt-card" aria-labelledby="wvt-features-title">
        <div className="wvt-card-head">
          <button
            type="button"
            className="wvt-settings-disclosure"
            aria-expanded={openFeatures}
            aria-controls="wvt-features-body"
            aria-label={openFeatures
              ? t('settings.optionsCollapse', { label: t('settings.features') })
              : t('settings.options', { label: t('settings.features') })}
            onClick={() => setOpenFeatures(current => !current)}
          >
            <ChevronIcon open={openFeatures} />
          </button>
          <h2 className="wvt-card-title" id="wvt-features-title">{t('settings.features')}</h2>
        </div>
        {openFeatures ? <div className="wvt-card-body" id="wvt-features-body">
        {FEATURES.map(feature => {
          const subs = subSettingsOf(feature.id)
          const open = openGroups.has(feature.id)
          const labelId = 'wvt-feature-' + feature.id
          const panelId = 'wvt-sub-' + feature.id
          const featureLabel = t(feature.labelKey)
          return (
            <React.Fragment key={feature.id}>
              <div className="wvt-settings-row wvt-feature-row">
                {subs.length === 0
                  ? <span className="wvt-settings-disclosure-spacer" aria-hidden="true" />
                  : (
                      <button
                        type="button"
                        className="wvt-settings-disclosure"
                        aria-expanded={open}
                        aria-controls={panelId}
                        aria-label={open ? t('settings.optionsCollapse', { label: featureLabel }) : t('settings.options', { label: featureLabel })}
                        onClick={() => toggleGroup(feature.id)}
                      >
                        <ChevronIcon open={open} />
                      </button>
                    )}
                <div className="wvt-settings-main">
                  <span className="wvt-settings-label" id={labelId}>{featureLabel}</span>
                  <span className="wvt-settings-desc">{t(feature.descriptionKey)}</span>
                </div>
                <Switch
                  checked={draft[feature.toggle]}
                  label={featureLabel}
                  onChange={value => onChangeBoolean(feature.toggle, value)}
                />
                <div className="wvt-feature-preview">
                  <SettingsPreview id={feature.id} draft={draft} t={t} label={featureLabel} muted={draft[feature.toggle] !== true} />
                </div>
              </div>
              {subs.length > 0 && open ? (
                <div className="wvt-subpanel" id={panelId} role="group" aria-labelledby={labelId}>
                  {subs.map(sub => {
                    const viewDisabled = sub.kind === 'toggle' && sub.toggle === 'featureRootIndicator' && page.viewMode !== undefined && page.viewMode !== 'tree'
                    const enabled = subSettingEnabled(sub, draft, feature.toggle) && !viewDisabled
                    const hintId = 'wvt-sub-hint-' + sub.id
                    return (
                      <div className="wvt-subrow" key={sub.id}>
                        <div className="wvt-settings-main">
                          <span className="wvt-settings-label">{t(sub.labelKey)}</span>
                          <span className="wvt-settings-desc">{t(sub.descriptionKey)}</span>
                          {sub.kind === 'number'
                            ? (
                                <>
                                  <span className="wvt-settings-hint">{t('settings.commentMaxCharsRange', { min: sub.min, max: sub.max })}</span>
                                  {enabled && !isValidCommentMaxChars(draft.commentMaxChars)
                                    ? <span className="wvt-settings-error" role="status">{t('settings.commentMaxCharsInvalid', { min: sub.min, max: sub.max })}</span>
                                    : null}
                                </>
                              )
                            : null}
                          {enabled ? null : <span className="wvt-settings-hint" id={hintId}>{viewDisabled ? t('settings.rootIndicatorTreeOnly') : t('settings.requires', { feature: featureLabel })}</span>}
                        </div>
                        {sub.kind === 'select'
                          ? (
                              <SelectButton
                                value={draft[sub.select]}
                                options={sub.options.map(option => ({ value: option.value, label: t(option.labelKey) }))}
                                label={t(sub.labelKey)}
                                describedBy={enabled ? undefined : hintId}
                                disabled={!enabled}
                                onChange={value => update(sub.select, value)}
                              />
                            )
                          : sub.kind === 'number'
                            ? (
                                <input
                                  type="number"
                                  className={'wvt-input wvt-number-input' + (enabled && !isValidCommentMaxChars(draft.commentMaxChars) ? ' invalid' : '')}
                                  min={sub.min}
                                  max={sub.max}
                                  step={1}
                                  value={draft[sub.number]}
                                  aria-label={t(sub.labelKey)}
                                  disabled={!enabled}
                                  onChange={event => update(sub.number, Number(event.target.value))}
                                />
                              )
                          : (
                              <Switch
                                checked={draft[sub.toggle]}
                                disabled={!enabled}
                                label={t(sub.labelKey)}
                                describedBy={enabled ? undefined : hintId}
                                onChange={value => update(sub.toggle, value)}
                              />
                            )}
                        <div className="wvt-subrow-preview">
                          <SettingsPreview id={sub.id} draft={draft} t={t} label={t(sub.labelKey)} muted={!enabled} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : null}
            </React.Fragment>
          )
        })}
        </div> : null}
      </section>

      <section className={'wvt-card wvt-status-card' + (statusEnabled ? '' : ' is-disabled')} aria-labelledby="wvt-status-title">
        <div className="wvt-card-head">
          <button
            type="button"
            className="wvt-settings-disclosure"
            aria-expanded={openStatus}
            aria-controls="wvt-status-body"
            aria-label={openStatus
              ? t('settings.optionsCollapse', { label: t('settings.statusDetails') })
              : t('settings.options', { label: t('settings.statusDetails') })}
            onClick={() => setOpenStatus(current => !current)}
          >
            <ChevronIcon open={openStatus} />
          </button>
          <h2 className="wvt-card-title" id="wvt-status-title">{t('settings.statusDetails')}</h2>
        </div>
        {openStatus ? (
          <div className="wvt-card-body" id="wvt-status-body" aria-disabled={!statusEnabled}>
            <div className="wvt-settings-hint">{t('settings.statusDetailsHint')}</div>
            {statusEnabled ? null : <div className="wvt-settings-hint">{t('settings.statusDetailsDisabled')}</div>}
            <div className="wvt-subrow">
              <div className="wvt-settings-main">
                <span className="wvt-settings-label">{t('settings.statusDisplay')}</span>
                <span className="wvt-settings-desc">{t('settings.statusDisplayHint')}</span>
              </div>
              <SelectButton
                value={draft.statusDisplay}
                options={STATUS_DISPLAY_OPTIONS.map(option => ({ value: option.value, label: t(option.labelKey) }))}
                label={t('settings.statusDisplay')}
                disabled={!statusEnabled}
                onChange={value => update('statusDisplay', value)}
              />
              <div className="wvt-subrow-preview">
                <SettingsPreview id="status-display" draft={draft} t={t} label={t('settings.statusDisplay')} muted={!statusEnabled} />
              </div>
            </div>
            <div className="wvt-subrow">
              <div className="wvt-settings-main">
                <span className="wvt-settings-label">{t('settings.statusCollapse')}</span>
                <span className="wvt-settings-desc">{t('settings.statusCollapseHint')}</span>
              </div>
              <SelectButton
                value={draft.statusCollapse}
                options={STATUS_COLLAPSE_OPTIONS.map(option => ({ value: option.value, label: t(option.labelKey) }))}
                label={t('settings.statusCollapse')}
                disabled={!statusEnabled}
                onChange={value => update('statusCollapse', value)}
              />
              <div className="wvt-subrow-preview">
                <SettingsPreview id="status-collapse" draft={draft} t={t} label={t('settings.statusCollapse')} muted={!statusEnabled} />
              </div>
            </div>
          </div>
        ) : null}
      </section>

      <section className={'wvt-card wvt-editor-card' + (paletteEnabled ? '' : ' is-disabled')} aria-labelledby="wvt-palette-title">
        <div className="wvt-card-head">
          <button
            type="button"
            className="wvt-settings-disclosure"
            aria-expanded={openEditors.palette}
            aria-controls="wvt-palette-body"
            aria-label={openEditors.palette
              ? t('settings.optionsCollapse', { label: t('settings.colors') })
              : t('settings.options', { label: t('settings.colors') })}
            onClick={() => toggleEditor('palette')}
          >
            <ChevronIcon open={openEditors.palette} />
          </button>
          <h2 className="wvt-card-title" id="wvt-palette-title">{t('settings.colors')}</h2>
          <span className="wvt-settings-count">{draft.palette.length}</span>
          <span className="wvt-spacer" />
          <Button size="sm" disabled={!paletteEnabled} onClick={() => update('palette', DEFAULT_PALETTE.map(entry => ({ ...entry })))}>{t('settings.reset')}</Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!paletteEnabled || draft.palette.length >= LIMITS.paletteEntries}
            onClick={() => {
              const label = t('settings.newColor')
              update('palette', [...draft.palette, { id: uniqueId(label, paletteTaken), label, light: '#4b4fc4', dark: '#a5b4ff' }])
            }}
          >{t('settings.add')}</Button>
        </div>
        {openEditors.palette ? (
          <div className="wvt-card-body" id="wvt-palette-body" aria-disabled={!paletteEnabled}>
            <div className="wvt-editor-preview">
              <SettingsPreview id="palette-editor" draft={draft} t={t} label={t('settings.colors')} muted={!paletteEnabled} />
            </div>
            {paletteEnabled ? null : <div className="wvt-settings-hint">{t('settings.colorsDisabled')}</div>}
            {draft.palette.length === 0 ? <div className="wvt-settings-hint">{t('settings.emptyPalette')}</div> : null}
            <div className="wvt-palette">
              {draft.palette.map((entry, index) => {
                const errors = validatePaletteDraft(entry, draft.palette.filter((_, other) => other !== index).map(candidate => candidate.id))
                return (
                  <div className="wvt-color-row" key={entryKey(entry, index)}>
                    <button
                      type="button"
                      className="wvt-swatch"
                      style={{ background: entry.light }}
                      aria-label={t('settings.editColor', { label: entry.label })}
                      disabled={!paletteEnabled}
                      onClick={event => setPicker({ index, channel: 'light', anchor: event.currentTarget })}
                    />
                    <input
                      className={'wvt-input wvt-color-name' + (errors.label === undefined ? '' : ' invalid')}
                      value={entry.label}
                      aria-label={t('settings.label')}
                      disabled={!paletteEnabled}
                      onChange={event => editPalette(index, { label: event.target.value })}
                    />
                    {(['light', 'dark'] as const).map(channel => (
                      <button
                        key={channel}
                        type="button"
                        className={'wvt-chip' + (picker?.index === index && picker.channel === channel ? ' active' : '')}
                        disabled={!paletteEnabled}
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
                      disabled={!paletteEnabled}
                      onClick={() => update('palette', draft.palette.filter((_, position) => position !== index))}
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <path d="m3.5 3.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                )
              })}
            </div>
            <div className="wvt-toolbar">
              <span className="wvt-settings-hint">{invalidPalette ? t('settings.invalid') : t('settings.limits', { palette: LIMITS.paletteEntries, tags: LIMITS.tagEntries })}</span>
            </div>
          </div>
        ) : null}
      </section>

      <section className={'wvt-card wvt-editor-card' + (tagsEnabled ? '' : ' is-disabled')} aria-labelledby="wvt-tags-title">
        <div className="wvt-card-head">
          <button
            type="button"
            className="wvt-settings-disclosure"
            aria-expanded={openEditors.tags}
            aria-controls="wvt-tags-body"
            aria-label={openEditors.tags
              ? t('settings.optionsCollapse', { label: t('settings.tags') })
              : t('settings.options', { label: t('settings.tags') })}
            onClick={() => toggleEditor('tags')}
          >
            <ChevronIcon open={openEditors.tags} />
          </button>
          <h2 className="wvt-card-title" id="wvt-tags-title">{t('settings.tags')}</h2>
          <span className="wvt-settings-count">{draft.tagPalette.length}</span>
          <span className="wvt-spacer" />
          <Button size="sm" disabled={!tagsEnabled} onClick={() => update('tagPalette', DEFAULT_TAGS.map(entry => ({ ...entry })))}>{t('settings.reset')}</Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!tagsEnabled || draft.tagPalette.length >= LIMITS.tagEntries}
            onClick={() => {
              const label = t('settings.newTag')
              update('tagPalette', [...draft.tagPalette, { id: uniqueId(label, tagTaken), label, emoji: '🏷' }])
            }}
          >{t('settings.add')}</Button>
        </div>
        {openEditors.tags ? (
          <div className="wvt-card-body" id="wvt-tags-body" aria-disabled={!tagsEnabled}>
            <div className="wvt-editor-preview">
              <SettingsPreview id="tags-editor" draft={draft} t={t} label={t('settings.tags')} muted={!tagsEnabled} />
            </div>
            {tagsEnabled ? null : <div className="wvt-settings-hint">{t('settings.tagsDisabled')}</div>}
            {draft.tagPalette.length === 0 ? <div className="wvt-settings-hint">{t('settings.emptyTags')}</div> : null}
            <div>
              {draft.tagPalette.map((entry, index) => {
                const errors = validateTagDraft(entry, draft.tagPalette.filter((_, other) => other !== index).map(candidate => candidate.id))
                return (
                  <div className="wvt-tag-row" key={entryKey(entry, index)}>
                    <button
                      type="button"
                      className="wvt-emoji-button"
                      aria-label={t('settings.emoji')}
                      disabled={!tagsEnabled}
                      onClick={event => setEmojiAt({ index, anchor: event.currentTarget })}
                    >{entry.emoji}</button>
                    <input
                      className={'wvt-input wvt-tag-name' + (errors.label === undefined ? '' : ' invalid')}
                      value={entry.label}
                      aria-label={t('settings.label')}
                      disabled={!tagsEnabled}
                      onChange={event => editTag(index, { label: event.target.value })}
                    />
                    <button
                      type="button"
                      className="wvt-iconbtn"
                      aria-label={t('settings.remove')}
                      disabled={!tagsEnabled}
                      onClick={() => update('tagPalette', draft.tagPalette.filter((_, position) => position !== index))}
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <path d="m3.5 3.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                )
              })}
            </div>
            <div className="wvt-toolbar">
              <span className="wvt-settings-hint">{invalidTags ? t('settings.invalid') : t('settings.limits', { palette: LIMITS.paletteEntries, tags: LIMITS.tagEntries })}</span>
            </div>
          </div>
        ) : null}
      </section>


      <div className="wvt-settings-actions">
        <span className={'wvt-notice' + (invalid ? ' error' : '')} aria-live="polite">
          {notice === 'saved' ? t('settings.saved')
            : notice === 'conflict' ? t('settings.conflict')
              : invalid ? t('settings.invalid')
                : dirty ? t('settings.unsaved') : ''}
        </span>
        <span className="wvt-spacer" />
        <Button size="sm" disabled={!dirty || saving} onClick={discard}>{t('settings.discard')}</Button>
        <Button size="sm" variant="primary" disabled={!canSave} onClick={() => { void save() }}>
          {saving ? t('settings.saving') : t('settings.save')}
        </Button>
      </div>
      {!available ? <div className="wvt-settings-hint">{t('settings.unavailable')}</div> : null}
      </div>
      ) : (
        <div className="wvt-tab-panel" role="tabpanel" id="wvt-panel-preview" aria-labelledby="wvt-tab-preview">
          <InteractivePreview draft={draft} t={t} />
        </div>
      )}

      {picker !== null && pickerEntry !== undefined ? (
        <ColorPicker
          entry={pickerEntry}
          channel={picker.channel}
          anchor={picker.anchor}
          t={t}
          onChange={(channel, hex) => editPalette(picker.index, { [channel]: hex })}
          onClose={() => setPicker(null)}
        />
      ) : null}
      {emojiAt !== null && emojiEntry !== undefined ? (
        <TagEmojiPicker
          anchor={emojiAt.anchor}
          t={t}
          onPick={emoji => editTag(emojiAt.index, { emoji })}
          onClose={() => setEmojiAt(null)}
        />
      ) : null}
    </div>
  )
}
