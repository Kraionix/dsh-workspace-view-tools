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

export interface Oklab { l: number; a: number; b: number }
export interface Oklch { l: number; c: number; h: number }

function srgbToLinear(channel: number): number {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function linearToSrgb(value: number): number {
  const clamped = clamp(value, 0, 1)
  return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055
}

/** Convert a six-digit hex colour to OKLab. */
export function hexToOklab(hex: string): Oklab {
  const { r, g, b } = hexToRgb(hex)
  const lr = srgbToLinear(r)
  const lg = srgbToLinear(g)
  const lb = srgbToLinear(b)
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  }
}

/** Convert OKLab to a clamped six-digit hex colour. */
export function oklabToHex(lab: Oklab): string {
  const l = lab.l + 0.3963377774 * lab.a + 0.2158037573 * lab.b
  const m = lab.l - 0.1055613458 * lab.a - 0.0638541728 * lab.b
  const s = lab.l - 0.0894841775 * lab.a - 1.291485548 * lab.b
  const l3 = l ** 3
  const m3 = m ** 3
  const s3 = s ** 3
  const linear = {
    r: 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    g: -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    b: -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  }
  return rgbToHex({
    r: linearToSrgb(linear.r) * 255,
    g: linearToSrgb(linear.g) * 255,
    b: linearToSrgb(linear.b) * 255,
  })
}

export function hexToOklch(hex: string): Oklch {
  const lab = hexToOklab(hex)
  const c = Math.hypot(lab.a, lab.b)
  const h = c < 1e-6 ? 0 : ((Math.atan2(lab.b, lab.a) * 180) / Math.PI + 360) % 360
  return { l: lab.l, c, h }
}

export function oklchToHex(color: Oklch): string {
  const rad = (color.h * Math.PI) / 180
  return oklabToHex({ l: color.l, a: color.c * Math.cos(rad), b: color.c * Math.sin(rad) })
}

/** OKLab Euclidean distance (perceptual difference for palette spacing tests). */
export function deltaEOk(a: string, b: string): number {
  const first = hexToOklab(a)
  const second = hexToOklab(b)
  return Math.hypot(first.l - second.l, first.a - second.a, first.b - second.b)
}

export type ColorVisionType = 'protanopia' | 'deuteranopia' | 'tritanopia'

const CVD_MATRICES: Readonly<Record<ColorVisionType, readonly [number, number, number, number, number, number, number, number, number]>> = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.303900],
}

/** Simulate a dichromatic view of a colour for contrast checks. */
export function simulateColorVision(hex: string, type: ColorVisionType): string {
  const { r, g, b } = hexToRgb(hex)
  const lr = srgbToLinear(r)
  const lg = srgbToLinear(g)
  const lb = srgbToLinear(b)
  const matrix = CVD_MATRICES[type]
  return rgbToHex({
    r: linearToSrgb(matrix[0] * lr + matrix[1] * lg + matrix[2] * lb) * 255,
    g: linearToSrgb(matrix[3] * lr + matrix[4] * lg + matrix[5] * lb) * 255,
    b: linearToSrgb(matrix[6] * lr + matrix[7] * lg + matrix[8] * lb) * 255,
  })
}
