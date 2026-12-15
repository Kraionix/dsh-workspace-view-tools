/**
 * Colour maths for the palette picker: hex <-> HSV conversion, validation, and
 * WCAG contrast. Pure functions; no DOM and no React.
 */

export interface Hsv {
  /** Hue in degrees, 0..360. */
  h: number
  /** Saturation, 0..1. */
  s: number
  /** Value, 0..1. */
  v: number
}

const HEX = /^#[0-9a-fA-F]{6}$/

/** Whether the value is exactly a six-digit hex colour. */
export function isValidHex(value: string): boolean {
  return HEX.test(value)
}

/** Lower-case a valid hex colour, or return undefined. */
export function normalizeHex(value: string): string | undefined {
  const trimmed = value.trim()
  return HEX.test(trimmed) ? trimmed.toLowerCase() : undefined
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function channelHex(value: number): string {
  return Math.round(clamp(value, 0, 255)).toString(16).padStart(2, '0')
}

export interface Rgb { r: number; g: number; b: number }

export function hexToRgb(hex: string): Rgb {
  const value = normalizeHex(hex)
  if (value === undefined) return { r: 0, g: 0, b: 0 }
  return {
    r: Number.parseInt(value.slice(1, 3), 16),
    g: Number.parseInt(value.slice(3, 5), 16),
    b: Number.parseInt(value.slice(5, 7), 16),
  }
}

export function rgbToHex(rgb: Rgb): string {
  return '#' + channelHex(rgb.r) + channelHex(rgb.g) + channelHex(rgb.b)
}

/** Convert a hex colour to HSV; invalid input maps to black. */
export function hexToHsv(hex: string): Hsv {
  const { r, g, b } = hexToRgb(hex)
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  let h = 0
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6
    else if (max === gn) h = (bn - rn) / delta + 2
    else h = (rn - gn) / delta + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max }
}

/** Convert HSV to a lower-case six-digit hex colour. */
export function hsvToHex(hsv: Hsv): string {
  const h = ((hsv.h % 360) + 360) % 360
  const s = clamp(hsv.s, 0, 1)
  const v = clamp(hsv.v, 0, 1)
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let rgb: Rgb
  if (h < 60) rgb = { r: c, g: x, b: 0 }
  else if (h < 120) rgb = { r: x, g: c, b: 0 }
  else if (h < 180) rgb = { r: 0, g: c, b: x }
  else if (h < 240) rgb = { r: 0, g: x, b: c }
  else if (h < 300) rgb = { r: x, g: 0, b: c }
  else rgb = { r: c, g: 0, b: x }
  return rgbToHex({ r: (rgb.r + m) * 255, g: (rgb.g + m) * 255, b: (rgb.b + m) * 255 })
}

/** WCAG relative luminance of a hex colour (0..1). */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex)
  const linear = (value: number): number => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/** WCAG contrast ratio between two colours, 1..21. */
export function contrastRatio(a: string, b: string): number {
  const first = relativeLuminance(a)
  const second = relativeLuminance(b)
  const lighter = Math.max(first, second)
  const darker = Math.min(first, second)
  return (lighter + 0.05) / (darker + 0.05)
}
