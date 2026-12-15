/** Identifier and value validation shared by settings, menus, and the page. */

const ID_PATTERN = /^[a-z][a-z0-9-]{0,31}$/
const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/

/** Whether a stored colour or tag id has the documented shape. */
export function isValidId(value: string): boolean {
  return ID_PATTERN.test(value)
}

/** Whether a value is a six-digit CSS hex colour. */
export function isHexColor(value: string): boolean {
  return HEX_PATTERN.test(value)
}

/** Turn a human label into a candidate id, or an empty string when it has no letters or digits. */
export function slugify(label: string): string {
  return label
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
}

/** Return a unique id based on a label, suffixing -2, -3, ... when needed. */
export function uniqueId(label: string, taken: ReadonlySet<string>): string {
  const base = slugify(label) || 'entry'
  if (!taken.has(base)) return base
  for (let index = 2; index < 1000; index += 1) {
    const candidate = `${base.slice(0, 32 - String(index).length - 1)}-${index}`
    if (!taken.has(candidate)) return candidate
  }
  return base.slice(0, 28) + '-' + Date.now().toString(36).slice(-3)
}
