/** Translator signature shared by features, menus, and the surface. */

export type Translate = (key: string, params?: Readonly<Record<string, string | number>>) => string
