/** Built-in folder glyph catalog shared by the Host validator, UI, and tests. */

export const ICON_CATALOG = Object.freeze([
  { id: 'folder', label: 'Folder', paths: ['M3.5 7.5A2.5 2.5 0 0 1 6 5h3.1a2 2 0 0 1 1.55.74L12 7.5h6A2.5 2.5 0 0 1 20.5 10v7A2.5 2.5 0 0 1 18 19.5H6A2.5 2.5 0 0 1 3.5 17Z'] },
  { id: 'star', label: 'Star', paths: ['M12 3.75 14.5 8.8l5.55.8-4.02 3.92.95 5.53L12 16.44l-4.98 2.61.95-5.53L3.95 9.6l5.55-.8Z'] },
  { id: 'briefcase', label: 'Briefcase', paths: ['M4.5 9A2.5 2.5 0 0 1 7 6.5h10A2.5 2.5 0 0 1 19.5 9v8.5A2.5 2.5 0 0 1 17 20H7a2.5 2.5 0 0 1-2.5-2.5Z', 'M9.5 6.5v-1A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5v1', 'M4.5 12.5h15', 'M10 12.5v1.5h4v-1.5'] },
  { id: 'book', label: 'Book', paths: ['M12 6.9C10.4 5.6 8.4 5 6.2 5H4v13h2.2c2.2 0 4.2.6 5.8 1.9 1.6-1.3 3.6-1.9 5.8-1.9H20V5h-2.2c-2.2 0-4.2.6-5.8 1.9Z', 'M12 6.9V20'] },
  { id: 'code', label: 'Code', paths: ['m8.5 8-4 4 4 4', 'm15.5 8 4 4-4 4', 'm13.5 5.5-3 13'] },
  { id: 'flask', label: 'Flask', paths: ['M9.5 4h5', 'M10.5 4v5.6L6.2 16.9A2 2 0 0 0 7.9 20h8.2a2 2 0 0 0 1.7-3.1l-4.3-7.3V4', 'M8.2 15.5h7.6', 'M11 17.5h2'] },
  { id: 'palette', label: 'Palette', paths: ['M12 3.5a8.5 8.5 0 1 0 0 17h1.2a2.25 2.25 0 0 0 0-4.5h-.9a2 2 0 0 1 0-4H15a4.5 4.5 0 0 0 4.5-4.5A4.9 4.9 0 0 0 12 3.5Z', 'M8 11.5h.01', 'M9.5 7.5h.01', 'M14 7.5h.01'] },
  { id: 'rocket', label: 'Rocket', paths: ['M12 3.2c2.5 1.7 3.8 4.3 3.8 7.4 0 2.4-.9 4.5-2.3 6.1h-3A9.5 9.5 0 0 1 8.2 10.6c0-3.1 1.3-5.7 3.8-7.4Z', 'M12 9.6a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z', 'M8.7 13.6 5.8 15c.2 1.3.8 2.5 1.8 3.4l1.3-2.5', 'M15.3 13.6 18.2 15c-.2 1.3-.8 2.5-1.8 3.4l-1.3-2.5', 'M10.6 17.8c.1 1.4.6 2.3 1.4 2.9.8-.6 1.3-1.5 1.4-2.9'] },
  { id: 'flag', label: 'Flag', paths: ['M6 20.5V4.5', 'M6 5.4c3.3-1.7 5.8 1.7 11.5 0v7.8c-5.7 1.7-8.2-1.7-11.5 0'] },
  { id: 'home', label: 'Home', paths: ['m3.5 11.2 8.5-7.7 8.5 7.7', 'M5.5 9.6V20h13V9.6', 'M9.8 20v-5.4h4.4V20'] },
  { id: 'chat', label: 'Chat', paths: ['M5 5.5h14A2 2 0 0 1 21 7.5v6.8a2 2 0 0 1-2 2h-6.4L7.5 19.8v-3.5H5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2Z', 'M7.5 9.2h9', 'M7.5 12.6h6'] },
  { id: 'calendar', label: 'Calendar', paths: ['M5 6.5h14A1.5 1.5 0 0 1 20.5 8v10A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18V8A1.5 1.5 0 0 1 5 6.5Z', 'M3.5 10.5h17', 'M8 4.5v4', 'M16 4.5v4', 'M7.8 14h.01', 'M12 14h.01', 'M16.2 14h.01'] },
  { id: 'bug', label: 'Bug', paths: ['M8 9.5a4 4 0 0 1 8 0v5.2a4 4 0 0 1-8 0Z', 'M9.5 5.8 8 4.2', 'M14.5 5.8 16 4.2', 'M8 11.2H4.5', 'M19.5 11.2H16', 'M8 15.2l-2.8 1.8', 'M16 15.2l2.8 1.8', 'M9.5 8.2h5'] },
  { id: 'heart', label: 'Heart', paths: ['M12 20.2C11.5 20.2 4.5 16.1 4.5 10.3A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.9c0 5.8-7 9.9-7.5 9.9Z'] },
  { id: 'cloud', label: 'Cloud', paths: ['M7.4 18.5a4.2 4.2 0 0 1-.5-8.4 5.6 5.6 0 0 1 10.6 1.4 3.75 3.75 0 0 1 .4 7Z'] },
  { id: 'terminal', label: 'Terminal', paths: ['M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5Z', 'm7.5 9.8 2.7 2.2-2.7 2.2', 'M12.5 14.2h4'] },
  { id: 'target', label: 'Target', paths: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z', 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z', 'M12 11.5a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1Z'] },
  { id: 'sparkles', label: 'Sparkles', paths: ['M11 3.5 12.6 8.4 17.5 10l-4.9 1.6L11 16.5 9.4 11.6 4.5 10l4.9-1.6Z', 'M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z'] },
] as const)

export type IconKey = typeof ICON_CATALOG[number]['id']

export const ICON_KEYS: readonly IconKey[] = Object.freeze(ICON_CATALOG.map(entry => entry.id))

const ICON_KEY_SET = new Set<string>(ICON_KEYS)

export function isIconKey(value: unknown): value is IconKey {
  return typeof value === 'string' && ICON_KEY_SET.has(value)
}

export function iconDefinition(key: string): typeof ICON_CATALOG[number] | undefined {
  return ICON_CATALOG.find(entry => entry.id === key)
}
