/** Plugin-owned colour picker: SV square, hue slider, hex input, presets. */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PaletteEntry } from '../../../shared/types.ts'
import type { Translate } from '../../../shared/i18n.ts'
import { hexToHsv, hsvToHex, normalizeHex, type Hsv } from '../../domain/color.ts'

const PRESETS = [
  '#4b4fc4', '#a5b4ff', '#7c3aed', '#c4b5fd',
  '#0f766e', '#5eead4', '#0e7490', '#67e8f9',
  '#be123c', '#fda4af', '#9a542f', '#e7b08c',
  '#d97706', '#fbbf24', '#15803d', '#86efac',
] as const

export interface ColorPickerProps {
  entry: PaletteEntry
  channel: 'light' | 'dark'
  anchor: HTMLElement
  t: Translate
  onChange(channel: 'light' | 'dark', hex: string): void
  onClose(): void
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function ColorPicker(props: ColorPickerProps): React.ReactNode {
  const { entry, t, onClose } = props
  const [channel, setChannel] = useState<'light' | 'dark'>(props.channel)
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(entry[props.channel]))
  const [hexText, setHexText] = useState(entry[props.channel])
  const panel = useRef<HTMLDivElement>(null)
  const sv = useRef<HTMLDivElement>(null)
  const hue = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ left: 8, top: 8 })

  const hex = hsvToHex(hsv)
  const apply = (next: Hsv): void => {
    setHsv(next)
    const value = hsvToHex(next)
    setHexText(value)
    props.onChange(channel, value)
  }

  useLayoutEffect(() => {
    const rect = props.anchor.getBoundingClientRect()
    const width = 248
    const height = panel.current?.offsetHeight ?? 300
    const left = clamp(rect.left, 8, Math.max(8, window.innerWidth - width - 8))
    const below = rect.bottom + 8
    const top = below + height > window.innerHeight - 8 ? Math.max(8, rect.top - height - 8) : below
    setPosition({ left, top })
  }, [props.anchor])

  useEffect(() => {
    const first = panel.current?.querySelector<HTMLInputElement>('input')
    if (typeof window.matchMedia === 'function') first?.focus()
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') { event.preventDefault(); onClose() }
    }
    const onPointer = (event: PointerEvent): void => {
      if (panel.current !== null && event.target instanceof Node && !panel.current.contains(event.target) && !props.anchor.contains(event.target)) onClose()
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
    }
  }, [onClose, props.anchor])

  const updateSv = (event: React.PointerEvent<HTMLDivElement>): void => {
    const element = sv.current
    if (element === null) return
    const rect = element.getBoundingClientRect()
    const s = clamp((event.clientX - rect.left) / rect.width, 0, 1)
    const v = 1 - clamp((event.clientY - rect.top) / rect.height, 0, 1)
    apply({ ...hsv, s, v })
  }

  const updateHue = (event: React.PointerEvent<HTMLDivElement>): void => {
    const element = hue.current
    if (element === null) return
    const rect = element.getBoundingClientRect()
    const h = clamp((event.clientX - rect.left) / rect.width, 0, 1) * 360
    apply({ ...hsv, h })
  }

  const selectChannel = (next: 'light' | 'dark'): void => {
    setChannel(next)
    setHsv(hexToHsv(entry[next]))
    setHexText(entry[next])
  }

  const hueColor = hsvToHex({ h: hsv.h, s: 1, v: 1 })

  return (
    <div ref={panel} className="wvt-picker" role="dialog" aria-label={t('settings.pickColor')} style={{ left: position.left, top: position.top }}>
      <div className="wvt-picker-head">
        <span className="wvt-picker-title">{t('settings.pickColor')}</span>
        <div className="wvt-picker-tabs" role="tablist">
          {(['light', 'dark'] as const).map(option => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={channel === option}
              className="wvt-picker-tab"
              onClick={() => selectChannel(option)}
            >{t('settings.' + option)}</button>
          ))}
        </div>
      </div>
      <div
        ref={sv}
        className="wvt-picker-sv"
        style={{ backgroundColor: hueColor }}
        onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); updateSv(event) }}
        onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) updateSv(event) }}
      >
        <span className="wvt-picker-sv-white" />
        <span className="wvt-picker-sv-black" />
        <span className="wvt-picker-knob" style={{ left: hsv.s * 100 + '%', top: (1 - hsv.v) * 100 + '%' }} />
      </div>
      <div
        ref={hue}
        className="wvt-picker-hue"
        onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); updateHue(event) }}
        onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) updateHue(event) }}
      >
        <span className="wvt-picker-hue-knob" style={{ left: (hsv.h / 360) * 100 + '%' }} />
      </div>
      <div className="wvt-picker-foot">
        <span className="wvt-chip-dot" style={{ background: hex }} aria-hidden="true" />
        <input
          className="wvt-input wvt-picker-hex"
          value={hexText}
          maxLength={7}
          aria-label={t('settings.hex')}
          onChange={event => {
            setHexText(event.target.value)
            const normalized = normalizeHex(event.target.value)
            if (normalized !== undefined) { setHsv(hexToHsv(normalized)); props.onChange(channel, normalized) }
          }}
          onBlur={() => setHexText(hex)}
        />
        <span className="wvt-picker-preview" style={{ background: 'var(--dsw-specific-sidebar-fill)', color: hex }}>Aa</span>
      </div>
      <div className="wvt-picker-presets">
        {PRESETS.map(preset => (
          <button
            key={preset}
            type="button"
            className="wvt-picker-preset"
            style={{ background: preset }}
            aria-label={preset}
            onClick={() => {
              setHsv(hexToHsv(preset))
              setHexText(preset)
              props.onChange(channel, preset)
            }}
          />
        ))}
      </div>
      <div className="wvt-picker-foot">
        <span className="wvt-settings-hint">{t('settings.contrast')} {channel === 'light' ? 'light' : 'dark'}</span>
        <span className="wvt-spacer" />
        <button type="button" className="wvt-btn wvt-btn-ghost wvt-btn-sm" onClick={onClose}>{t('common.close')}</button>
      </div>
    </div>
  )
}
