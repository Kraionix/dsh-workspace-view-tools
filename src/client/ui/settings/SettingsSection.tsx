/** The plugin's settings page inside the shipped Settings shell. */

import React, { useEffect, useRef, useState } from 'react'
import { DEFAULT_SETTINGS, LIMITS } from '../../../shared/defaults.ts'
import { PLUGIN_VERSION } from '../../../shared/identity.ts'
import type { Translate } from '../../../shared/i18n.ts'
import type { PluginSettings, PluginStateDocument, ValidationIssue } from '../../../shared/types.ts'
import { isValidCommentMaxChars, normalizeSettings } from '../../domain/settings-model.ts'
import type { PageSnapshot, PageStore } from '../../application/page-store.ts'
import type { StateView, WorkspaceStateService } from '../../application/state-service.ts'
import { FEATURES } from '../../application/feature-registry.ts'
import { subSettingsOf, subSettingEnabled, type SubSettingDefinition } from '../../application/sub-settings.ts'
import { parseStateImport, stateExportFilename } from '../../application/settings-json.ts'
import { createPreviewFocusStore } from '../../application/preview-focus.ts'
import { downloadJson } from '../../adapters/download.ts'
import { Button } from '../stock/Button.tsx'
import { Switch } from '../stock/Switch.tsx'
import { SelectButton } from './SelectButton.tsx'
import { InteractivePreview } from './InteractivePreview.tsx'
import { PreviewDock } from './PreviewDock.tsx'
import { PreviewEditorTarget, PreviewFocusProvider, PreviewTargetRow } from './PreviewFocus.tsx'
import { IconEditor, PaletteEditor, TagEditor } from './LibraryEditors.tsx'
import { JsonEditorDialog } from './JsonEditorDialog.tsx'
import { ChevronIcon } from '../icons.tsx'

export interface SettingsSectionProps {
  t: Translate
  service: WorkspaceStateService
  page: PageStore
}

type GroupId = 'sidebar' | 'appearance' | 'comments' | 'data'
const GROUP_META: Record<GroupId, { readonly attr: string; readonly titleKey: string; readonly hintKey: string }> = {
  sidebar: { attr: 'sidebar-rows', titleKey: 'settings.groupSidebar', hintKey: 'settings.groupSidebarHint' },
  appearance: { attr: 'appearance', titleKey: 'settings.groupAppearance', hintKey: 'settings.groupAppearanceHint' },
  comments: { attr: 'comments', titleKey: 'settings.groupComments', hintKey: 'settings.groupCommentsHint' },
  data: { attr: 'data-advanced', titleKey: 'settings.groupData', hintKey: 'settings.groupDataHint' },
}

type Notice =
  | { readonly kind: 'saved' }
  | { readonly kind: 'savedPruned'; readonly count: number }
  | { readonly kind: 'conflict' }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'importSaved' }
  | { readonly kind: 'importInvalid' }
  | { readonly kind: 'importUnavailable' }

function featureById(id: string): typeof FEATURES[number] | undefined {
  return FEATURES.find(feature => feature.id === id)
}

export function SettingsSection(props: SettingsSectionProps): React.ReactNode {
  const { t, service } = props
  const [snapshot, setSnapshot] = useState<StateView>(() => service.getSnapshot())
  const [draft, setDraft] = useState<PluginSettings>(() => normalizeSettings(snapshot.settings))
  const [baseRevision, setBaseRevision] = useState<number | undefined>(snapshot.revision)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<Notice>()
  const [page, setPage] = useState<PageSnapshot>(() => props.page.getSnapshot())
  const [tab, setTab] = useState<'settings' | 'preview'>('settings')
  const [previewFocus] = useState(() => createPreviewFocusStore({ mode: draft.previewMode }))
  const [collapsedFeatures, setCollapsedFeatures] = useState<ReadonlySet<string>>(() => new Set())
  const [jsonOpen, setJsonOpen] = useState(false)
  const [pendingImport, setPendingImport] = useState<PluginStateDocument | undefined>()
  const [importError, setImportError] = useState<{ message: string; issues: readonly ValidationIssue[] } | undefined>()
  const [importBusy, setImportBusy] = useState(false)
  const importInput = useRef<HTMLInputElement | null>(null)
  const dirtyRef = useRef(false)
  dirtyRef.current = dirty
  const savingRef = useRef(false)

  useEffect(() => service.subscribe(() => setSnapshot(service.getSnapshot())), [service])
  useEffect(() => {
    setPage(props.page.getSnapshot())
    return props.page.subscribe(() => setPage(props.page.getSnapshot()))
  }, [props.page])

  useEffect(() => {
    const onPointerDown = (): void => { previewFocus.setPointerMode() }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Tab' || event.key === 'ArrowUp' || event.key === 'ArrowDown'
        || event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End') {
        previewFocus.setKeyboardMode()
      }
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [previewFocus])

  useEffect(() => () => { previewFocus.dispose() }, [previewFocus])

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
    if (dirtyRef.current) setNotice({ kind: 'conflict' })
  }, [snapshot.revision, snapshot.settings, baseRevision])

  const update = <K extends keyof PluginSettings>(field: K, value: PluginSettings[K]): void => {
    setDraft(current => ({ ...current, [field]: value }))
    setDirty(true)
    setNotice(undefined)
  }

  const invalidPalette = draft.palette.some((entry, index) => Object.keys(
    validatePaletteDraftSafe(entry, draft, index),
  ).length > 0)
  const invalidTags = draft.tagPalette.some((entry, index) => Object.keys(
    validateTagDraftSafe(entry, draft, index),
  ).length > 0)
  const invalidIcons = draft.iconPalette.some((entry, index) => Object.keys(
    validateIconDraftSafe(entry, draft, index),
  ).length > 0)
  const invalidCommentLimit = !isValidCommentMaxChars(draft.commentMaxChars)
  const invalid = invalidPalette || invalidTags || invalidIcons || invalidCommentLimit
  const available = snapshot.status === 'ready' && snapshot.writable
  const canSave = available && dirty && !saving && !invalid
  const previewsEnabled = draft.settingsPreviews

  useEffect(() => {
    if (!previewsEnabled || tab !== 'settings') previewFocus.clear()
  }, [previewsEnabled, tab, previewFocus])

  useEffect(() => {
    previewFocus.setMode(draft.previewMode)
  }, [draft.previewMode, previewFocus])

  const save = async (): Promise<void> => {
    if (!canSave) return
    setSaving(true)
    savingRef.current = true
    setNotice(undefined)
    try {
      const outcome = await service.writeSettings(normalizeSettings(draft), snapshot.revision)
      const next = service.getSnapshot()
      if (outcome.ok) {
        setDraft(normalizeSettings(next.settings))
        setDirty(false)
        setBaseRevision(next.revision)
        const pruned = outcome.pruned === undefined ? 0 : outcome.pruned.colors + outcome.pruned.tags + outcome.pruned.icons
        setNotice(pruned > 0 ? { kind: 'savedPruned', count: pruned } : { kind: 'saved' })
      } else if (outcome.error === 'conflict') {
        setDraft(normalizeSettings(next.settings))
        setBaseRevision(next.revision ?? snapshot.revision)
        setDirty(false)
        setNotice({ kind: 'conflict' })
      } else if (outcome.error === 'invalid') {
        setNotice({ kind: 'invalid' })
      } else {
        setNotice({ kind: 'conflict' })
      }
    } catch {
      setNotice({ kind: 'conflict' })
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  const discard = (): void => {
    setDraft(normalizeSettings(service.getSnapshot().settings))
    setDirty(false)
    setNotice(undefined)
  }

  const renderSub = (sub: SubSettingDefinition, feature: typeof FEATURES[number], group: 'sidebar' | 'appearance' | 'comments'): React.ReactNode => {
    const viewDisabled = sub.kind === 'toggle' && sub.toggle === 'featureRootIndicator' && page.viewMode !== undefined && page.viewMode !== 'tree'
    const enabled = subSettingEnabled(sub, draft, feature.toggle) && !viewDisabled
    const hintId = 'wvt-sub-hint-' + sub.id
    const label = t(sub.labelKey)
    const viewHint = !enabled && viewDisabled ? t('settings.rootIndicatorTreeOnly') : undefined
    return (
      <PreviewTargetRow
        key={sub.id}
        targetId={sub.id}
        labelKey={sub.labelKey}
        previewable={enabled}
        previewsEnabled={previewsEnabled}
      >
        <div className="wvt-settings-main">
          <span className="wvt-settings-label">{label}</span>
          <span className="wvt-settings-desc">{t(sub.descriptionKey)}</span>
          {sub.kind === 'number' ? (
            <>
              <span className="wvt-settings-hint">{t('settings.commentMaxCharsRange', { min: sub.min, max: sub.max })}</span>
              {enabled && !isValidCommentMaxChars(draft.commentMaxChars)
                ? <span className="wvt-settings-error" role="status">{t('settings.commentMaxCharsInvalid', { min: sub.min, max: sub.max })}</span>
                : null}
            </>
          ) : null}
          {viewHint === undefined ? null : <span className="wvt-settings-hint" id={hintId}>{viewHint}</span>}
        </div>
        {sub.kind === 'select'
          ? (
              <SelectButton
                value={draft[sub.select]}
                options={sub.options.map(option => ({ value: option.value, label: t(option.labelKey) }))}
                label={label}
                describedBy={viewHint === undefined ? undefined : hintId}
                disabled={!enabled}
                draggable={draft.popoverMovement !== 'fixed'}
                onChange={value => update(sub.select, value as PluginSettings[typeof sub.select])}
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
                  aria-label={label}
                  aria-describedby={viewHint === undefined ? undefined : hintId}
                  disabled={!enabled}
                  onChange={event => update(sub.number, Number(event.target.value))}
                />
              )
            : (
                <Switch
                  checked={draft[sub.toggle]}
                  disabled={!enabled}
                  label={label}
                  describedBy={viewHint === undefined ? undefined : hintId}
                  onChange={value => update(sub.toggle, value)}
                />
              )}
      </PreviewTargetRow>
    )
  }

  const toggleFeature = (featureId: string): void => {
    setCollapsedFeatures(current => {
      const next = new Set(current)
      if (next.has(featureId)) next.delete(featureId)
      else next.add(featureId)
      return next
    })
  }

  const renderFeatureBlock = (
    featureId: string,
    group: 'sidebar' | 'appearance' | 'comments',
    editor?: React.ReactNode,
  ): React.ReactNode => {
    const feature = featureById(featureId)
    if (feature === undefined) return null
    const subs = subSettingsOf(feature.id)
    const label = t(feature.labelKey)
    const hasBody = subs.length > 0 || editor !== undefined
    const bodyId = 'wvt-feature-body-' + feature.id
    const labelId = 'wvt-feature-label-' + feature.id
    const bodyDisabled = draft[feature.toggle] !== true
    const collapsed = collapsedFeatures.has(feature.id)
    return (
      <div
        key={feature.id}
        className={'wvt-feature-block' + (collapsed ? ' is-collapsed' : '') + (hasBody && bodyDisabled ? ' is-disabled' : '')}
        data-feature={feature.id}
        data-collapsed={collapsed ? 'true' : 'false'}
      >
        <div className="wvt-feature-row">
          {hasBody ? (
            <button
              type="button"
              className="wvt-settings-disclosure wvt-feature-disclosure"
              aria-expanded={!collapsed}
              aria-controls={bodyId}
              aria-label={t(collapsed ? 'settings.options' : 'settings.optionsCollapse', { label })}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                toggleFeature(feature.id)
              }}
            >
              <ChevronIcon open={!collapsed} size={14} />
            </button>
          ) : <span className="wvt-settings-disclosure-spacer" aria-hidden="true" />}
          <PreviewTargetRow
            targetId={feature.id}
            labelKey={feature.labelKey}
            previewsEnabled={previewsEnabled}
            className="wvt-feature-target"
          >
            <div className="wvt-settings-main">
              <span className="wvt-settings-label" id={labelId}>{label}</span>
              <span className="wvt-settings-desc">{t(feature.descriptionKey)}</span>
            </div>
            <Switch
              checked={draft[feature.toggle]}
              label={label}
              onChange={value => update(feature.toggle, value)}
            />
          </PreviewTargetRow>
        </div>
        {hasBody && !collapsed ? (
          <div
            className={'wvt-feature-body' + (bodyDisabled ? ' is-disabled' : '')}
            id={bodyId}
            role="group"
            aria-labelledby={labelId}
            aria-disabled={bodyDisabled ? 'true' : undefined}
          >
            {subs.length > 0 ? (
              <div className="wvt-subpanel">
                {subs.map(sub => renderSub(sub, feature, group))}
              </div>
            ) : null}
            {editor}
          </div>
        ) : null}
      </div>
    )
  }

  const selectImportFile = async (file: File | undefined): Promise<void> => {
    if (file === undefined) return
    setImportError(undefined)
    setNotice(undefined)
    let text: string
    try {
      text = typeof file.text === 'function' ? await file.text() : await new Response(file).text()
    } catch {
      setImportError({ message: t('settings.importReadFailed'), issues: [] })
      return
    }
    const parsed = parseStateImport(text)
    if (!parsed.ok) {
      setImportError({ message: parsed.message, issues: parsed.issues })
      setNotice({ kind: 'importInvalid' })
      return
    }
    setPendingImport(parsed.state)
  }

  const confirmImport = async (): Promise<void> => {
    if (pendingImport === undefined || importBusy || !available) return
    setImportBusy(true)
    savingRef.current = true
    setImportError(undefined)
    try {
      const outcome = await service.importState(pendingImport)
      const next = service.getSnapshot()
      if (outcome.ok) {
        setPendingImport(undefined)
        setDraft(normalizeSettings(next.settings))
        setBaseRevision(next.revision)
        setDirty(false)
        setNotice({ kind: 'importSaved' })
      } else if (outcome.error === 'conflict') {
        setPendingImport(undefined)
        setDraft(normalizeSettings(next.settings))
        setBaseRevision(next.revision)
        setDirty(false)
        setNotice({ kind: 'conflict' })
      } else if (outcome.error === 'invalid') {
        setImportError({ message: t('settings.importInvalid'), issues: outcome.issues })
        setNotice({ kind: 'importInvalid' })
      } else {
        setNotice({ kind: 'importUnavailable' })
      }
    } catch {
      setNotice({ kind: 'importUnavailable' })
    } finally {
      savingRef.current = false
      setImportBusy(false)
    }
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

  const renderGroup = (group: GroupId, children: React.ReactNode): React.ReactNode => {
    const meta = GROUP_META[group]
    const panelId = 'wvt-group-panel-' + group
    const titleId = 'wvt-group-' + meta.attr
    return (
      <section
        className="wvt-settings-group"
        data-settings-group={meta.attr}
        aria-labelledby={titleId}
      >
        <h2 className="wvt-settings-group-heading">
          <span className="wvt-settings-group-title" id={titleId}>{t(meta.titleKey)}</span>
          <span className="wvt-settings-group-hint">{t(meta.hintKey)}</span>
        </h2>
        <div className="wvt-settings-group-body" id={panelId}>{children}</div>
      </section>
    )
  }

  const noticeText = (): string => {
    if (notice === undefined) return invalid ? t('settings.invalid') : dirty ? t('settings.unsaved') : ''
    switch (notice.kind) {
      case 'saved': return t('settings.saved')
      case 'savedPruned': return t('settings.savedPruned', { count: notice.count })
      case 'conflict': return t('settings.conflict')
      case 'invalid': return t('settings.invalid')
      case 'importSaved': return t('settings.importSaved')
      case 'importInvalid': return t('settings.importInvalid')
      case 'importUnavailable': return t('settings.importUnavailable')
    }
  }

  const LOCALE_NAMES: Readonly<Record<string, string>> = { en: 'English', ru: 'Русский', zh: '中文' }
  const localeName = page.locale === undefined
    ? t('settings.unknown')
    : (LOCALE_NAMES[page.locale] ?? page.locale)
  const stateTone = snapshot.status === 'ready' ? 'ok' : snapshot.status === 'unavailable' ? 'error' : 'pending'
  const contractTone = page.contract === 'ok' ? 'ok' : page.contract === 'failed' ? 'error' : 'pending'
  const statePill = (value: string, tone: 'ok' | 'pending' | 'error'): React.ReactNode => (
    <span className={'wvt-diagnostics-value wvt-diag-pill is-' + tone}><span className="wvt-diag-pill-dot" aria-hidden="true" />{value}</span>
  )
  const diagnostics = (
    <div className="wvt-diagnostics" data-wvt-diagnostics>
      <h3 className="wvt-card-title">{t('settings.diagnostics')}</h3>
      <p className="wvt-diagnostics-lead">{t('settings.diagnosticsHint')}</p>
      <dl className="wvt-diagnostics-grid">
        <div className="wvt-diagnostics-item" data-wvt-diagnostic="plugin-version">
          <dt>{t('settings.pluginVersion')}</dt>
          <dd className="wvt-diagnostics-value wvt-diagnostics-mono">{PLUGIN_VERSION}</dd>
        </div>
        <div className="wvt-diagnostics-item" data-wvt-diagnostic="dsh-version">
          <dt>{t('settings.runningLabel')}</dt>
          <dd className="wvt-diagnostics-value wvt-diagnostics-mono">{page.version === undefined ? t('settings.unknown') : page.version}</dd>
        </div>
        <div className="wvt-diagnostics-item" data-wvt-diagnostic="state">
          <dt>{t('settings.stateStatus')}</dt>
          <dd>{statePill(snapshot.status, stateTone)}</dd>
        </div>
        <div className="wvt-diagnostics-item" data-wvt-diagnostic="writable">
          <dt>{t('settings.writable')}</dt>
          <dd className="wvt-diagnostics-value">{snapshot.writable ? t('common.yes') : t('common.no')}</dd>
        </div>
        <div className="wvt-diagnostics-item" data-wvt-diagnostic="revision">
          <dt>{t('settings.stateRevision')}</dt>
          <dd className="wvt-diagnostics-value wvt-diagnostics-mono">{snapshot.revision ?? t('settings.unknown')}</dd>
        </div>
        <div className="wvt-diagnostics-item" data-wvt-diagnostic="locale">
          <dt>{t('settings.localeLabel')}</dt>
          <dd className="wvt-diagnostics-value">{localeName}</dd>
        </div>
        <div className="wvt-diagnostics-item" data-wvt-diagnostic="contract">
          <dt>{t('settings.contract')}</dt>
          <dd>
            {statePill(
              page.contract === 'ok' ? t('settings.contractOk') : page.contract === 'failed' ? t('settings.contractFailed') : t('settings.contractPending'),
              contractTone,
            )}
          </dd>
        </div>
        {page.viewMode === undefined ? null : (
          <div className="wvt-diagnostics-item" data-wvt-diagnostic="view-mode">
            <dt>{t('settings.viewMode')}</dt>
            <dd className="wvt-diagnostics-value">{page.viewMode}</dd>
          </div>
        )}
      </dl>
      {page.viewMode === 'flat' ? <div className="wvt-diagnostics-note">{t('settings.flat')}</div> : null}
      {snapshot.message === undefined ? null : (
        <div className="wvt-diagnostics-alert" role="alert">
          <span className="wvt-diagnostics-alert-label">{t('settings.stateMessage')}</span>
          <span className="wvt-settings-error">{snapshot.message}</span>
        </div>
      )}
      {page.failure === undefined ? null : (
        <div className="wvt-diagnostics-alert" role="alert">
          <span className="wvt-diagnostics-alert-label">{t('settings.failureLabel')}</span>
          <span className="wvt-settings-error">{t('settings.failure', { message: page.failure })}</span>
        </div>
      )}
    </div>
  )

  return (
    <PreviewFocusProvider store={previewFocus}>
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
        >{t('settings.tabSettings')}</button>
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
        >{t('settings.tabPreview')}</button>
      </div>

      {tab === 'settings' ? (
        <div className="wvt-tab-panel" role="tabpanel" id="wvt-panel-settings" aria-labelledby="wvt-tab-settings">
          {previewsEnabled ? <PreviewDock draft={draft} t={t} /> : null}
          {renderGroup('sidebar', (
            <div className="wvt-card wvt-settings-card">
              {renderFeatureBlock('pins', 'sidebar')}
              <div className="wvt-card-divider" />
              {renderFeatureBlock('indicators', 'sidebar')}
              <div className="wvt-card-divider" />
              {renderFeatureBlock('archive-hiding', 'sidebar')}
            </div>
          ))}
          {renderGroup('appearance', (
            <>
              <div className="wvt-card wvt-settings-card">
                {renderFeatureBlock('folder-colors', 'appearance', (
                  <PreviewEditorTarget targetId="palette-editor" labelKey="settings.colors" previewable={draft.featureFolderColors} previewsEnabled={previewsEnabled}>
                  <PaletteEditor
                    draft={draft}
                    t={t}
                    previewsEnabled={previewsEnabled}
                    onChange={palette => update('palette', palette.map(entry => ({ ...entry })))}
                  />
                  </PreviewEditorTarget>
                ))}
              </div>
              <div className="wvt-card wvt-settings-card">
                {renderFeatureBlock('folder-icons', 'appearance', (
                  <PreviewEditorTarget targetId="icons-editor" labelKey="settings.icons" previewable={draft.featureFolderIcons} previewsEnabled={previewsEnabled}>
                  <IconEditor
                    draft={draft}
                    t={t}
                    previewsEnabled={previewsEnabled}
                    onChange={icons => { update('iconPalette', icons.map(entry => ({ ...entry }))) }}
                  />
                  </PreviewEditorTarget>
                ))}
              </div>
              <div className="wvt-card wvt-settings-card">
                {renderFeatureBlock('tags', 'appearance', (
                  <PreviewEditorTarget targetId="tags-editor" labelKey="settings.tags" previewable={draft.featureTags} previewsEnabled={previewsEnabled}>
                  <TagEditor
                    draft={draft}
                    t={t}
                    previewsEnabled={previewsEnabled}
                    onChange={tags => { update('tagPalette', tags.map(entry => ({ ...entry }))) }}
                  />
                  </PreviewEditorTarget>
                ))}
              </div>
            </>
          ))}
          {renderGroup('comments', (
            <div className="wvt-card wvt-settings-card">
              {renderFeatureBlock('comments', 'comments')}
            </div>
          ))}
          {renderGroup('data', (
            <>
              <div className="wvt-card wvt-settings-card">
                <div className="wvt-card-head wvt-card-head-block">
                  <h3 className="wvt-card-title">{t('settings.interfaceTitle')}</h3>
                </div>
                <div className="wvt-settings-row">
                  <div className="wvt-settings-main">
                    <span className="wvt-settings-label">{t('settings.previews')}</span>
                    <span className="wvt-settings-desc">{t('settings.previewsHint')}</span>
                  </div>
                  <Switch
                    checked={draft.settingsPreviews}
                    label={t('settings.previews')}
                    onChange={value => update('settingsPreviews', value)}
                  />
                </div>
                <div className="wvt-card-divider" />
                <div className="wvt-settings-row" data-wvt-setting="preview-mode">
                  <div className="wvt-settings-main">
                    <span className="wvt-settings-label">{t('settings.previewMode')}</span>
                    <span className="wvt-settings-desc">{t('settings.previewModeHint')}</span>
                  </div>
                  <SelectButton
                    value={draft.previewMode}
                    options={[
                      { value: 'always', label: t('settings.previewModeAlways') },
                      { value: 'hover', label: t('settings.previewModeHover') },
                    ]}
                    label={t('settings.previewMode')}
                    disabled={!draft.settingsPreviews}
                    draggable={draft.popoverMovement !== 'fixed'}
                    onChange={value => update('previewMode', value as PluginSettings['previewMode'])}
                  />
                </div>
                <div className="wvt-card-divider" />
                <div className="wvt-settings-row" data-wvt-setting="popover-movement">
                  <div className="wvt-settings-main">
                    <span className="wvt-settings-label">{t('settings.popoverMovement')}</span>
                    <span className="wvt-settings-desc">{t('settings.popoverMovementHint')}</span>
                  </div>
                  <SelectButton
                    value={draft.popoverMovement}
                    options={[
                      { value: 'free', label: t('settings.popoverMovementFree') },
                      { value: 'fixed', label: t('settings.popoverMovementFixed') },
                    ]}
                    label={t('settings.popoverMovement')}
                    draggable={draft.popoverMovement !== 'fixed'}
                    onChange={value => update('popoverMovement', value as PluginSettings['popoverMovement'])}
                  />
                </div>
              </div>
              <div className="wvt-card">
                <div className="wvt-card-head wvt-card-head-block">
                  <h3 className="wvt-card-title">{t('settings.dataTitle')}</h3>
                </div>
                <div className="wvt-data-grid">
                  <div data-wvt-data-action="json">
                    <Button variant="outline" size="sm" onClick={() => setJsonOpen(true)}>{t('settings.jsonEdit')}</Button>
                  </div>
                  <div data-wvt-data-action="export">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={snapshot.state === undefined}
                      onClick={() => { if (snapshot.state !== undefined) downloadJson(stateExportFilename(), snapshot.state) }}
>{t('settings.exportState')}</Button>
                  </div>
                  <div data-wvt-data-action="import">
                    <Button variant="outline" size="sm" disabled={!available || importBusy} onClick={() => importInput.current?.click()}>{t('settings.importState')}</Button>
                    <input
                      ref={importInput}
                      type="file"
                      hidden
                      accept="application/json,.json"
                      aria-label={t('settings.importState')}
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        event.target.value = ''
                        void selectImportFile(file)
                      }}
                    />
                  </div>
                  <div data-wvt-data-action="reset">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setDraft(normalizeSettings(DEFAULT_SETTINGS)); setDirty(true); setNotice(undefined) }}
                    >{t('settings.resetSettings')}</Button>
                  </div>
                </div>
                {pendingImport === undefined ? null : (
                  <div className="wvt-import-confirm" role="alertdialog" aria-label={t('settings.importConfirm')}>
                    <div className="wvt-settings-label">{t('settings.importConfirm')}</div>
                    <div className="wvt-settings-hint">{t('settings.importBackupHint')}</div>
                    <div className="wvt-data-actions">
                      <Button variant="ghost" size="sm" onClick={() => setPendingImport(undefined)}>{t('common.cancel')}</Button>
                      <Button variant="danger" size="sm" disabled={importBusy} onClick={() => { void confirmImport() }}>{t('settings.importReplace')}</Button>
                    </div>
                  </div>
                )}
                {importError === undefined ? null : (
                  <div className="wvt-settings-error" role="alert">
                    <div>{importError.message}</div>
                    {importError.issues.slice(0, 5).map((issue, index) => (
                      <div key={index}><code>{issue.path}</code> {issue.message}</div>
                    ))}
                  </div>
                )}
              </div>
              <div className="wvt-card">
                {diagnostics}
              </div>
            </>
          ))}

          <div className="wvt-settings-actions">
            <span className={'wvt-notice' + (invalid ? ' error' : '')} aria-live="polite">
              {noticeText()}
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

      {jsonOpen ? (
        <JsonEditorDialog
          t={t}
          settings={{ ...draft, palette: draft.palette.map(entry => ({ ...entry })), tagPalette: draft.tagPalette.map(entry => ({ ...entry })), iconPalette: draft.iconPalette.map(entry => ({ ...entry })) }}
          {...(snapshot.state === undefined ? {} : { workspaces: snapshot.state.workspaces })}
          draggable={draft.popoverMovement !== 'fixed'}
          onApply={(settings) => {
            setDraft(normalizeSettings(settings))
            setDirty(true)
            setNotice(undefined)
          }}
          onClose={() => setJsonOpen(false)}
        />
      ) : null}
    </div>
    </PreviewFocusProvider>
  )
}

import { validateIconDraft, validatePaletteDraft, validateTagDraft } from '../../domain/settings-model.ts'
function validatePaletteDraftSafe(entry: PluginSettings['palette'][number], draft: PluginSettings, index: number): ReturnType<typeof validatePaletteDraft> {
  return validatePaletteDraft(entry, draft.palette.filter((_, other) => other !== index).map(candidate => candidate.id))
}
function validateTagDraftSafe(entry: PluginSettings['tagPalette'][number], draft: PluginSettings, index: number): ReturnType<typeof validateTagDraft> {
  return validateTagDraft(entry, draft.tagPalette.filter((_, other) => other !== index).map(candidate => candidate.id))
}
function validateIconDraftSafe(entry: PluginSettings['iconPalette'][number], draft: PluginSettings, index: number): ReturnType<typeof validateIconDraft> {
  return validateIconDraft(entry, draft.iconPalette.filter((_, other) => other !== index).map(candidate => candidate.id))
}
