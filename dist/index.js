// src/shared/icons.ts
var ICON_CATALOG = Object.freeze([
  { id: "folder", label: "Folder", paths: ["M3.5 7.5A2.5 2.5 0 0 1 6 5h3.1a2 2 0 0 1 1.55.74L12 7.5h6A2.5 2.5 0 0 1 20.5 10v7A2.5 2.5 0 0 1 18 19.5H6A2.5 2.5 0 0 1 3.5 17Z"] },
  { id: "star", label: "Star", paths: ["M12 3.75 14.5 8.8l5.55.8-4.02 3.92.95 5.53L12 16.44l-4.98 2.61.95-5.53L3.95 9.6l5.55-.8Z"] },
  { id: "briefcase", label: "Briefcase", paths: ["M4.5 9A2.5 2.5 0 0 1 7 6.5h10A2.5 2.5 0 0 1 19.5 9v8.5A2.5 2.5 0 0 1 17 20H7a2.5 2.5 0 0 1-2.5-2.5Z", "M9.5 6.5v-1A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5v1", "M4.5 12.5h15", "M10 12.5v1.5h4v-1.5"] },
  { id: "book", label: "Book", paths: ["M12 6.9C10.4 5.6 8.4 5 6.2 5H4v13h2.2c2.2 0 4.2.6 5.8 1.9 1.6-1.3 3.6-1.9 5.8-1.9H20V5h-2.2c-2.2 0-4.2.6-5.8 1.9Z", "M12 6.9V20"] },
  { id: "code", label: "Code", paths: ["m8.5 8-4 4 4 4", "m15.5 8 4 4-4 4", "m13.5 5.5-3 13"] },
  { id: "flask", label: "Flask", paths: ["M9.5 4h5", "M10.5 4v5.6L6.2 16.9A2 2 0 0 0 7.9 20h8.2a2 2 0 0 0 1.7-3.1l-4.3-7.3V4", "M8.2 15.5h7.6", "M11 17.5h2"] },
  { id: "palette", label: "Palette", paths: ["M12 3.5a8.5 8.5 0 1 0 0 17h1.2a2.25 2.25 0 0 0 0-4.5h-.9a2 2 0 0 1 0-4H15a4.5 4.5 0 0 0 4.5-4.5A4.9 4.9 0 0 0 12 3.5Z", "M8 11.5h.01", "M9.5 7.5h.01", "M14 7.5h.01"] },
  { id: "rocket", label: "Rocket", paths: ["M12 3.2c2.5 1.7 3.8 4.3 3.8 7.4 0 2.4-.9 4.5-2.3 6.1h-3A9.5 9.5 0 0 1 8.2 10.6c0-3.1 1.3-5.7 3.8-7.4Z", "M12 9.6a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Z", "M8.7 13.6 5.8 15c.2 1.3.8 2.5 1.8 3.4l1.3-2.5", "M15.3 13.6 18.2 15c-.2 1.3-.8 2.5-1.8 3.4l-1.3-2.5", "M10.6 17.8c.1 1.4.6 2.3 1.4 2.9.8-.6 1.3-1.5 1.4-2.9"] },
  { id: "flag", label: "Flag", paths: ["M6 20.5V4.5", "M6 5.4c3.3-1.7 5.8 1.7 11.5 0v7.8c-5.7 1.7-8.2-1.7-11.5 0"] },
  { id: "home", label: "Home", paths: ["m3.5 11.2 8.5-7.7 8.5 7.7", "M5.5 9.6V20h13V9.6", "M9.8 20v-5.4h4.4V20"] },
  { id: "chat", label: "Chat", paths: ["M5 5.5h14A2 2 0 0 1 21 7.5v6.8a2 2 0 0 1-2 2h-6.4L7.5 19.8v-3.5H5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2Z", "M7.5 9.2h9", "M7.5 12.6h6"] },
  { id: "calendar", label: "Calendar", paths: ["M5 6.5h14A1.5 1.5 0 0 1 20.5 8v10A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18V8A1.5 1.5 0 0 1 5 6.5Z", "M3.5 10.5h17", "M8 4.5v4", "M16 4.5v4", "M7.8 14h.01", "M12 14h.01", "M16.2 14h.01"] },
  { id: "bug", label: "Bug", paths: ["M8 9.5a4 4 0 0 1 8 0v5.2a4 4 0 0 1-8 0Z", "M9.5 5.8 8 4.2", "M14.5 5.8 16 4.2", "M8 11.2H4.5", "M19.5 11.2H16", "M8 15.2l-2.8 1.8", "M16 15.2l2.8 1.8", "M9.5 8.2h5"] },
  { id: "heart", label: "Heart", paths: ["M12 20.2C11.5 20.2 4.5 16.1 4.5 10.3A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.9c0 5.8-7 9.9-7.5 9.9Z"] },
  { id: "cloud", label: "Cloud", paths: ["M7.4 18.5a4.2 4.2 0 0 1-.5-8.4 5.6 5.6 0 0 1 10.6 1.4 3.75 3.75 0 0 1 .4 7Z"] },
  { id: "terminal", label: "Terminal", paths: ["M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5Z", "m7.5 9.8 2.7 2.2-2.7 2.2", "M12.5 14.2h4"] },
  { id: "target", label: "Target", paths: ["M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z", "M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z", "M12 11.5a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1Z"] },
  { id: "sparkles", label: "Sparkles", paths: ["M11 3.5 12.6 8.4 17.5 10l-4.9 1.6L11 16.5 9.4 11.6 4.5 10l4.9-1.6Z", "M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z"] }
]);
var ICON_KEYS = Object.freeze(ICON_CATALOG.map((entry) => entry.id));
var ICON_KEY_SET = new Set(ICON_KEYS);
function isIconKey(value) {
  return typeof value === "string" && ICON_KEY_SET.has(value);
}

// src/shared/defaults.ts
var DEFAULT_PALETTE = Object.freeze([
  { id: "rose", label: "Rose", light: "#871459", dark: "#e57db1" },
  { id: "copper", label: "Copper", light: "#901600", dark: "#ee8266" },
  { id: "amber", label: "Amber", light: "#813400", dark: "#dc932e" },
  { id: "yellow", label: "Yellow", light: "#634b00", dark: "#b9a624" },
  { id: "lime", label: "Lime", light: "#2d5c00", dark: "#87b651" },
  { id: "green", label: "Green", light: "#00641f", dark: "#4ebe7d" },
  { id: "teal", label: "Teal", light: "#006650", dark: "#00c0a8" },
  { id: "cyan", label: "Cyan", light: "#00636f", dark: "#00bec7" },
  { id: "sky", label: "Sky", light: "#00598d", dark: "#00b6e6" },
  { id: "indigo", label: "Indigo", light: "#2043a3", dark: "#79a1fc" },
  { id: "violet", label: "Violet", light: "#563199", dark: "#ab91f2" },
  { id: "magenta", label: "Magenta", light: "#791f75", dark: "#d582ce" },
  { id: "stone", label: "Stone", light: "#5d5449", dark: "#c6bcb0" },
  { id: "slate", label: "Slate", light: "#4d5660", dark: "#b4bfca" }
]);
var DEFAULT_TAGS = Object.freeze([
  { id: "focus", label: "Focus", emoji: "\u{1F3AF}" },
  { id: "experiment", label: "Experiment", emoji: "\u{1F9EA}" },
  { id: "research", label: "Research", emoji: "\u{1F4DA}" },
  { id: "idea", label: "Idea", emoji: "\u{1F4A1}" },
  { id: "build", label: "Build", emoji: "\u{1F6E0}" },
  { id: "design", label: "Design", emoji: "\u{1F3A8}" },
  { id: "integration", label: "Integration", emoji: "\u{1F9E9}" },
  { id: "urgent", label: "Urgent", emoji: "\u{1F525}" },
  { id: "progress", label: "In progress", emoji: "\u{1F6A7}" },
  { id: "longterm", label: "Long term", emoji: "\u{1F331}" },
  { id: "review", label: "Review", emoji: "\u{1F440}" },
  { id: "docs", label: "Docs", emoji: "\u{1F4C4}" },
  { id: "bug", label: "Bug", emoji: "\u{1F41E}" },
  { id: "release", label: "Release", emoji: "\u{1F4E6}" },
  { id: "blocked", label: "Blocked", emoji: "\u26D4" },
  { id: "shipped", label: "Shipped", emoji: "\u2705" }
]);
function defaultIcons() {
  return [
    { id: "star", label: "Star", icon: "star" },
    { id: "briefcase", label: "Briefcase", icon: "briefcase" },
    { id: "book", label: "Book", icon: "book" },
    { id: "code", label: "Code", icon: "code" },
    { id: "flask", label: "Flask", icon: "flask" },
    { id: "palette", label: "Palette", icon: "palette" },
    { id: "rocket", label: "Rocket", icon: "rocket" },
    { id: "flag", label: "Flag", icon: "flag" },
    { id: "heart", label: "Heart", icon: "heart" },
    { id: "sparkles", label: "Sparkles", icon: "sparkles" }
  ];
}
var DEFAULT_ICONS = Object.freeze(defaultIcons());
var DEFAULT_SETTINGS = Object.freeze({
  featurePins: true,
  featureArchiveHiding: true,
  featureIndicators: true,
  featureRootIndicator: true,
  featureSubagentActivity: true,
  featureFolderColors: true,
  folderColorTitle: true,
  featureFolderIcons: true,
  folderIconColor: true,
  featureTags: true,
  featureComments: true,
  commentMarkdown: true,
  commentDisplay: "dialog",
  commentMaxChars: 8192,
  commentSyntaxHighlight: true,
  commentRightClickEdit: true,
  statusDisplay: "popover",
  statusCollapse: "subagents",
  popoverMovement: "free",
  settingsPreviews: true,
  previewMode: "hover",
  palette: DEFAULT_PALETTE,
  tagPalette: DEFAULT_TAGS,
  iconPalette: DEFAULT_ICONS
});
var DEFAULT_VIEW = Object.freeze({ groupBy: "workspace", archivedFilter: "default" });
var STORAGE_KEYS = Object.freeze({
  pins: "dsh.workspace.pins.v1",
  colors: "dsh.workspace.colors.v1",
  tags: "dsh.workspace.tags.v1",
  notes: "dsh.workspace.notes.v1",
  viewPrefix: "dsh.workspace.view.",
  commentDisplay: "dsh.workspace.commentDisplay.v1",
  settingsCompat: "dsh.workspace.settings-compat.v1",
  layout: "dsh.workspace.layout.v1"
});
var LIMITS = Object.freeze({
  paletteEntries: 24,
  tagEntries: 32,
  iconEntries: 24,
  labelChars: 40,
  statusRows: 50,
  pinEntries: 500,
  workspaceIdChars: 256
});
var NOTE_LIMITS = Object.freeze({ min: 256, max: 32768, default: DEFAULT_SETTINGS.commentMaxChars });
var COMPAT_SETTINGS = Object.freeze([
  "commentDisplay",
  "statusDisplay",
  "statusCollapse",
  "commentMaxChars"
]);
function normalizeCompatValue(field, value) {
  switch (field) {
    case "commentDisplay":
      return value === "dialog" || value === "popover" ? value : void 0;
    case "statusDisplay":
      return value === "dialog" || value === "popover" ? value : void 0;
    case "statusCollapse":
      return value === "all" || value === "top-folders" || value === "subagents" ? value : void 0;
    case "commentMaxChars":
      return typeof value === "number" && Number.isInteger(value) && value >= NOTE_LIMITS.min && value <= NOTE_LIMITS.max ? value : void 0;
  }
}
var SETTINGS_FIELDS = Object.freeze([
  "featurePins",
  "featureArchiveHiding",
  "featureIndicators",
  "featureRootIndicator",
  "featureSubagentActivity",
  "featureFolderColors",
  "folderColorTitle",
  "featureFolderIcons",
  "folderIconColor",
  "featureTags",
  "featureComments",
  "commentMarkdown",
  "commentDisplay",
  "commentMaxChars",
  "commentSyntaxHighlight",
  "commentRightClickEdit",
  "statusDisplay",
  "statusCollapse",
  "popoverMovement",
  "settingsPreviews",
  "previewMode",
  "palette",
  "tagPalette",
  "iconPalette"
]);
var DEFAULT_ICON_KEYS = ICON_CATALOG.map((entry) => entry.id);

// src/shared/ids.ts
var ID_PATTERN = /^[a-z][a-z0-9-]{0,31}$/;
var HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;
function isValidId(value) {
  return ID_PATTERN.test(value);
}
function isHexColor(value) {
  return HEX_PATTERN.test(value);
}

// src/shared/text.ts
var segmenter = typeof Intl !== "undefined" && typeof Intl.Segmenter === "function" ? new Intl.Segmenter("en", { granularity: "grapheme" }) : void 0;
function graphemes(text) {
  if (segmenter !== void 0) return Array.from(segmenter.segment(text), (part) => part.segment);
  return Array.from(text);
}
function countGraphemes(text) {
  return graphemes(text).length;
}
function truncateGraphemes(text, max) {
  if (max <= 0) return "";
  const parts = graphemes(text);
  return parts.length <= max ? text : parts.slice(0, max).join("");
}
function utf8ByteLength(text) {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code <= 127 ? 1 : code <= 2047 ? 2 : code <= 65535 ? 3 : 4;
  }
  return bytes;
}
function commentByteLimit(maxGraphemes) {
  return Math.max(4096, maxGraphemes * 64);
}
function hasDisallowedControl(text) {
  return /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text);
}
function normalizeCommentDraft(text) {
  return text.replace(/\r\n?/g, "\n").trim();
}
function validateCommentText(raw, maxGraphemes) {
  const value = normalizeCommentDraft(raw);
  const issues = [];
  if (value === "") issues.push("empty");
  if (hasDisallowedControl(raw)) issues.push("control");
  const count = countGraphemes(value);
  if (count > maxGraphemes) issues.push("overLimit");
  if (utf8ByteLength(value) > commentByteLimit(maxGraphemes)) issues.push("byteLimit");
  return { ok: issues.length === 0, value, graphemes: count, issues };
}
function isSingleEmojiGrapheme(value) {
  const trimmed = value.trim();
  if (trimmed === "" || /\s/.test(trimmed) || hasDisallowedControl(trimmed)) return false;
  return countGraphemes(trimmed) === 1;
}

// src/shared/settings.ts
var isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var bool = (value, fallback) => typeof value === "boolean" ? value : fallback;
var commentDisplay = (value, fallback) => value === "dialog" || value === "popover" ? value : fallback;
var statusDisplay = (value, fallback) => value === "dialog" || value === "popover" ? value : fallback;
var statusCollapse = (value, fallback) => value === "all" || value === "top-folders" || value === "subagents" ? value : fallback;
var overlayMovement = (value, fallback) => value === "free" || value === "fixed" ? value : fallback;
var previewDisplay = (value, fallback) => value === "always" || value === "hover" ? value : fallback;
var commentMaxChars = (value) => normalizeCompatValue("commentMaxChars", value) ?? DEFAULT_SETTINGS.commentMaxChars;
function normalizePaletteEntry(raw) {
  if (!isRecord(raw)) return void 0;
  const { id, label, light, dark } = raw;
  if (typeof id !== "string" || !isValidId(id)) return void 0;
  if (typeof label !== "string") return void 0;
  const trimmed = label.trim();
  if (trimmed.length === 0 || trimmed.length > LIMITS.labelChars) return void 0;
  if (typeof light !== "string" || !isHexColor(light)) return void 0;
  if (typeof dark !== "string" || !isHexColor(dark)) return void 0;
  return { id, label: trimmed, light: light.toLowerCase(), dark: dark.toLowerCase() };
}
function normalizeTagEntry(raw) {
  if (!isRecord(raw)) return void 0;
  const { id, label, emoji } = raw;
  if (typeof id !== "string" || !isValidId(id)) return void 0;
  if (typeof label !== "string") return void 0;
  const trimmed = label.trim();
  if (trimmed.length === 0 || trimmed.length > LIMITS.labelChars) return void 0;
  if (typeof emoji !== "string") return void 0;
  const glyph = emoji.trim();
  if (!isSingleEmojiGrapheme(glyph)) return void 0;
  return { id, label: trimmed, emoji: glyph };
}
function normalizeIconEntry(raw) {
  if (!isRecord(raw)) return void 0;
  const { id, label, icon } = raw;
  if (typeof id !== "string" || !isValidId(id)) return void 0;
  if (typeof label !== "string") return void 0;
  const trimmed = label.trim();
  if (trimmed.length === 0 || trimmed.length > LIMITS.labelChars) return void 0;
  if (!isIconKey(icon)) return void 0;
  return { id, label: trimmed, icon };
}
function normalizeList(raw, normalize, limit, fallback, keepEmpty) {
  if (!Array.isArray(raw)) return fallback;
  const seen = /* @__PURE__ */ new Set();
  const entries = [];
  for (const value of raw) {
    const entry = normalize(value);
    if (entry === void 0) continue;
    const id = entry.id;
    if (seen.has(id)) continue;
    seen.add(id);
    entries.push(entry);
    if (entries.length >= limit) break;
  }
  if (entries.length === 0 && !keepEmpty && raw.length > 0) return fallback;
  return entries;
}
function normalizeSettings(raw) {
  const source = isRecord(raw) ? raw : {};
  const palette = normalizeList(source.palette, normalizePaletteEntry, LIMITS.paletteEntries, DEFAULT_SETTINGS.palette, false);
  const tagPalette = normalizeList(source.tagPalette, normalizeTagEntry, LIMITS.tagEntries, DEFAULT_SETTINGS.tagPalette, true);
  const iconPalette = normalizeList(source.iconPalette, normalizeIconEntry, LIMITS.iconEntries, DEFAULT_SETTINGS.iconPalette, true);
  return {
    featurePins: bool(source.featurePins, DEFAULT_SETTINGS.featurePins),
    featureArchiveHiding: bool(source.featureArchiveHiding, DEFAULT_SETTINGS.featureArchiveHiding),
    featureIndicators: bool(source.featureIndicators, DEFAULT_SETTINGS.featureIndicators),
    featureRootIndicator: bool(source.featureRootIndicator, DEFAULT_SETTINGS.featureRootIndicator),
    featureSubagentActivity: bool(source.featureSubagentActivity, DEFAULT_SETTINGS.featureSubagentActivity),
    featureFolderColors: bool(source.featureFolderColors, DEFAULT_SETTINGS.featureFolderColors),
    folderColorTitle: bool(source.folderColorTitle, DEFAULT_SETTINGS.folderColorTitle),
    featureFolderIcons: bool(source.featureFolderIcons, DEFAULT_SETTINGS.featureFolderIcons),
    folderIconColor: bool(source.folderIconColor, DEFAULT_SETTINGS.folderIconColor),
    featureTags: bool(source.featureTags, DEFAULT_SETTINGS.featureTags),
    featureComments: bool(source.featureComments, DEFAULT_SETTINGS.featureComments),
    commentMarkdown: bool(source.commentMarkdown, DEFAULT_SETTINGS.commentMarkdown),
    commentDisplay: commentDisplay(source.commentDisplay, DEFAULT_SETTINGS.commentDisplay),
    commentMaxChars: commentMaxChars(source.commentMaxChars),
    commentSyntaxHighlight: bool(source.commentSyntaxHighlight, DEFAULT_SETTINGS.commentSyntaxHighlight),
    commentRightClickEdit: bool(source.commentRightClickEdit, DEFAULT_SETTINGS.commentRightClickEdit),
    statusDisplay: statusDisplay(source.statusDisplay, DEFAULT_SETTINGS.statusDisplay),
    statusCollapse: statusCollapse(source.statusCollapse, DEFAULT_SETTINGS.statusCollapse),
    popoverMovement: overlayMovement(source.popoverMovement, DEFAULT_SETTINGS.popoverMovement),
    settingsPreviews: bool(source.settingsPreviews, DEFAULT_SETTINGS.settingsPreviews),
    previewMode: previewDisplay(source.previewMode, DEFAULT_SETTINGS.previewMode),
    palette,
    tagPalette,
    iconPalette
  };
}
function isValidCommentMaxChars(value) {
  return Number.isInteger(value) && value >= NOTE_LIMITS.min && value <= NOTE_LIMITS.max;
}
var BOOLEAN_FIELDS = [
  "featurePins",
  "featureArchiveHiding",
  "featureIndicators",
  "featureRootIndicator",
  "featureSubagentActivity",
  "featureFolderColors",
  "folderColorTitle",
  "featureFolderIcons",
  "folderIconColor",
  "featureTags",
  "featureComments",
  "commentMarkdown",
  "commentSyntaxHighlight",
  "commentRightClickEdit",
  "settingsPreviews"
];
var ENUM_FIELDS = [
  { field: "commentDisplay", values: ["dialog", "popover"] },
  { field: "statusDisplay", values: ["dialog", "popover"] },
  { field: "statusCollapse", values: ["all", "top-folders", "subagents"] },
  { field: "popoverMovement", values: ["free", "fixed"] },
  { field: "previewMode", values: ["always", "hover"] }
];
var PALETTE_KEYS = ["id", "label", "light", "dark"];
var TAG_KEYS = ["id", "label", "emoji"];
var ICON_KEYS_ALLOWED = ["id", "label", "icon"];
function checkUnknown(raw, allowed, path, issues) {
  for (const key of Object.keys(raw)) {
    if (!allowed.includes(key)) issues.push({ path: path === "" ? key : path + "." + key, message: "unknown field" });
  }
}
function validateListStrict(raw, path, max, allowedKeys, validate, issues) {
  if (!Array.isArray(raw)) {
    issues.push({ path, message: "expected an array" });
    return void 0;
  }
  if (raw.length > max) issues.push({ path, message: "at most " + max + " entries" });
  const seen = /* @__PURE__ */ new Set();
  const entries = [];
  raw.forEach((value, index) => {
    const entryPath = path + "[" + index + "]";
    if (!isRecord(value)) {
      issues.push({ path: entryPath, message: "expected an object" });
      return;
    }
    checkUnknown(value, allowedKeys, entryPath, issues);
    const entry = validate(value, entryPath, seen, issues);
    if (entry !== void 0) entries.push(entry);
  });
  return entries;
}
function readLabel(raw, path, issues) {
  if (typeof raw.label !== "string") {
    issues.push({ path: path + ".label", message: "expected a string" });
    return void 0;
  }
  const label = raw.label.trim();
  if (label.length === 0 || label.length > LIMITS.labelChars) {
    issues.push({ path: path + ".label", message: "must be 1-" + LIMITS.labelChars + " characters" });
    return void 0;
  }
  return label;
}
function readId(raw, path, seen, issues) {
  if (typeof raw.id !== "string" || !isValidId(raw.id)) {
    issues.push({ path: path + ".id", message: "must be a lower-case id" });
    return void 0;
  }
  if (seen.has(raw.id)) {
    issues.push({ path: path + ".id", message: "duplicate id" });
    return void 0;
  }
  seen.add(raw.id);
  return raw.id;
}
function parseSettingsStrict(raw) {
  if (!isRecord(raw)) return { ok: false, issues: [{ path: "settings", message: "expected an object" }] };
  const issues = [];
  checkUnknown(raw, SETTINGS_FIELDS, "", issues);
  for (const field of SETTINGS_FIELDS) {
    if (!Object.hasOwn(raw, field)) issues.push({ path: field, message: "required field is missing" });
  }
  for (const field of BOOLEAN_FIELDS) {
    if (Object.hasOwn(raw, field) && typeof raw[field] !== "boolean") issues.push({ path: field, message: "expected a boolean" });
  }
  for (const { field, values } of ENUM_FIELDS) {
    if (Object.hasOwn(raw, field) && (typeof raw[field] !== "string" || !values.includes(raw[field]))) {
      issues.push({ path: field, message: "expected one of: " + values.join(", ") });
    }
  }
  if (Object.hasOwn(raw, "commentMaxChars") && (typeof raw.commentMaxChars !== "number" || !isValidCommentMaxChars(raw.commentMaxChars))) {
    issues.push({ path: "commentMaxChars", message: "expected a whole number from " + NOTE_LIMITS.min + " to " + NOTE_LIMITS.max });
  }
  const palette = validateListStrict(raw.palette, "palette", LIMITS.paletteEntries, PALETTE_KEYS, (entry, path, seen, list) => {
    const id = readId(entry, path, seen, list);
    const label = readLabel(entry, path, list);
    const light = typeof entry.light === "string" && isHexColor(entry.light) ? entry.light.toLowerCase() : void 0;
    const dark = typeof entry.dark === "string" && isHexColor(entry.dark) ? entry.dark.toLowerCase() : void 0;
    if (light === void 0) list.push({ path: path + ".light", message: "expected a six-digit hex colour" });
    if (dark === void 0) list.push({ path: path + ".dark", message: "expected a six-digit hex colour" });
    return id !== void 0 && label !== void 0 && light !== void 0 && dark !== void 0 ? { id, label, light, dark } : void 0;
  }, issues);
  const tagPalette = validateListStrict(raw.tagPalette, "tagPalette", LIMITS.tagEntries, TAG_KEYS, (entry, path, seen, list) => {
    const id = readId(entry, path, seen, list);
    const label = readLabel(entry, path, list);
    let emoji;
    if (typeof entry.emoji !== "string" || !isSingleEmojiGrapheme(entry.emoji)) {
      list.push({ path: path + ".emoji", message: "expected exactly one emoji" });
    } else emoji = entry.emoji.trim();
    return id !== void 0 && label !== void 0 && emoji !== void 0 ? { id, label, emoji } : void 0;
  }, issues);
  const iconPalette = validateListStrict(raw.iconPalette, "iconPalette", LIMITS.iconEntries, ICON_KEYS_ALLOWED, (entry, path, seen, list) => {
    const id = readId(entry, path, seen, list);
    const label = readLabel(entry, path, list);
    let icon;
    if (!isIconKey(entry.icon)) list.push({ path: path + ".icon", message: "unknown built-in icon" });
    else icon = entry.icon;
    return id !== void 0 && label !== void 0 && icon !== void 0 ? { id, label, icon } : void 0;
  }, issues);
  if (issues.length > 0 || palette === void 0 || tagPalette === void 0 || iconPalette === void 0) {
    return { ok: false, issues };
  }
  return {
    ok: true,
    settings: {
      featurePins: raw.featurePins,
      featureArchiveHiding: raw.featureArchiveHiding,
      featureIndicators: raw.featureIndicators,
      featureRootIndicator: raw.featureRootIndicator,
      featureSubagentActivity: raw.featureSubagentActivity,
      featureFolderColors: raw.featureFolderColors,
      folderColorTitle: raw.folderColorTitle,
      featureFolderIcons: raw.featureFolderIcons,
      folderIconColor: raw.folderIconColor,
      featureTags: raw.featureTags,
      featureComments: raw.featureComments,
      commentMarkdown: raw.commentMarkdown,
      commentDisplay: raw.commentDisplay,
      commentMaxChars: raw.commentMaxChars,
      commentSyntaxHighlight: raw.commentSyntaxHighlight,
      commentRightClickEdit: raw.commentRightClickEdit,
      statusDisplay: raw.statusDisplay,
      statusCollapse: raw.statusCollapse,
      popoverMovement: raw.popoverMovement,
      settingsPreviews: raw.settingsPreviews,
      previewMode: raw.previewMode,
      palette,
      tagPalette,
      iconPalette
    }
  };
}

// src/shared/migration.ts
var LEGACY_DEFAULT_PALETTE = Object.freeze([
  { id: "indigo", label: "Indigo", light: "#4b4fc4", dark: "#a5b4ff" },
  { id: "violet", label: "Violet", light: "#7c3aed", dark: "#c4b5fd" },
  { id: "teal", label: "Teal", light: "#0f766e", dark: "#5eead4" },
  { id: "cyan", label: "Cyan", light: "#0e7490", dark: "#67e8f9" },
  { id: "rose", label: "Rose", light: "#be123c", dark: "#fda4af" },
  { id: "copper", label: "Copper", light: "#9a542f", dark: "#e7b08c" },
  { id: "slate", label: "Slate", light: "#526273", dark: "#b0bec9" }
]);
var LEGACY_DEFAULT_TAGS = Object.freeze([
  { id: "focus", label: "Focus", emoji: "\u{1F3AF}" },
  { id: "experiment", label: "Experiment", emoji: "\u{1F9EA}" },
  { id: "research", label: "Research", emoji: "\u{1F4DA}" },
  { id: "idea", label: "Idea", emoji: "\u{1F4A1}" },
  { id: "build", label: "Build", emoji: "\u{1F6E0}" },
  { id: "design", label: "Design", emoji: "\u{1F3A8}" },
  { id: "integration", label: "Integration", emoji: "\u{1F9E9}" },
  { id: "urgent", label: "Urgent", emoji: "\u{1F525}" },
  { id: "progress", label: "In progress", emoji: "\u{1F6A7}" },
  { id: "longterm", label: "Long term", emoji: "\u{1F331}" }
]);
function sameEntries(left, right) {
  return left.length === right.length && left.every((entry, index) => {
    const other = right[index];
    if (other === void 0 || entry.id !== other.id) return false;
    const a = entry;
    const b = other;
    return Object.keys(a).every((key) => a[key] === b[key]);
  });
}
function isLegacyDefaultPalette(raw) {
  if (!Array.isArray(raw)) return false;
  const normalized = raw.map(normalizePaletteEntry);
  return normalized.every((entry) => entry !== void 0) && sameEntries(normalized, LEGACY_DEFAULT_PALETTE);
}
function isLegacyDefaultTags(raw) {
  if (!Array.isArray(raw)) return false;
  const normalized = raw.map(normalizeTagEntry);
  return normalized.every((entry) => entry !== void 0) && sameEntries(normalized, LEGACY_DEFAULT_TAGS);
}
function upgradeLegacyDefaults(settings, raw) {
  return {
    ...settings,
    palette: isLegacyDefaultPalette(raw.palette) ? DEFAULT_PALETTE.map((entry) => ({ ...entry })) : settings.palette,
    tagPalette: isLegacyDefaultTags(raw.tagPalette) ? DEFAULT_TAGS.map((entry) => ({ ...entry })) : settings.tagPalette
  };
}
function applyCompatSettings(settings, compat) {
  if (compat === null || typeof compat !== "object" || Array.isArray(compat)) return settings;
  const source = compat;
  const next = { ...settings };
  for (const field of ["commentDisplay", "statusDisplay", "statusCollapse", "commentMaxChars"]) {
    const value = normalizeCompatValue(field, source[field]);
    if (value !== void 0) next[field] = value;
  }
  return next;
}

// src/shared/state.ts
var isRecord2 = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function isWorkspaceId(value) {
  return typeof value === "string" && value.length > 0 && value.length <= LIMITS.workspaceIdChars && !/[\u0000-\u001f\u007f]/.test(value);
}
function cloneSettings(settings) {
  return {
    ...settings,
    palette: settings.palette.map((entry) => ({ ...entry })),
    tagPalette: settings.tagPalette.map((entry) => ({ ...entry })),
    iconPalette: settings.iconPalette.map((entry) => ({ ...entry }))
  };
}
function cloneMetadata(metadata) {
  return {
    ...metadata.colorId === void 0 ? {} : { colorId: metadata.colorId },
    ...metadata.tagId === void 0 ? {} : { tagId: metadata.tagId },
    ...metadata.iconId === void 0 ? {} : { iconId: metadata.iconId },
    ...metadata.note === void 0 ? {} : { note: { ...metadata.note } }
  };
}
function cloneState(state) {
  const workspaces = {};
  for (const [id, metadata] of Object.entries(state.workspaces)) workspaces[id] = cloneMetadata(metadata);
  return {
    schemaVersion: 2,
    revision: state.revision,
    settings: cloneSettings(state.settings),
    pins: [...state.pins],
    workspaces,
    meta: { ...state.meta }
  };
}
function createInitialState(settings = DEFAULT_SETTINGS) {
  return {
    schemaVersion: 2,
    revision: 0,
    settings: cloneSettings(settings),
    pins: [],
    workspaces: {},
    meta: { legacyLocalStorageMigrated: false }
  };
}
function upgradeStoredStateDocument(raw) {
  if (!isRecord2(raw) || raw.schemaVersion !== 2 || !isRecord2(raw.settings)) return raw;
  const settings = raw.settings;
  let migrated;
  if (Object.hasOwn(settings, "folderColorGlyph")) {
    migrated = { ...settings };
    const legacyGlyph = settings.folderColorGlyph;
    delete migrated.folderColorGlyph;
    if (!Object.hasOwn(settings, "folderIconColor") && typeof legacyGlyph === "boolean") {
      migrated.folderIconColor = legacyGlyph;
    }
  }
  for (const field of ["folderIconColor", "commentRightClickEdit", "popoverMovement", "previewMode"]) {
    if (Object.hasOwn(migrated ?? settings, field)) continue;
    migrated ??= { ...settings };
    migrated[field] = DEFAULT_SETTINGS[field];
  }
  return migrated === void 0 ? raw : { ...raw, settings: migrated };
}
function validateStoredNote(raw, path, issues) {
  if (!isRecord2(raw)) {
    issues.push({ path, message: "expected a comment object" });
    return void 0;
  }
  for (const key of Object.keys(raw)) {
    if (key !== "text" && key !== "updatedAt") issues.push({ path: path + "." + key, message: "unknown field" });
  }
  if (typeof raw.text !== "string") {
    issues.push({ path: path + ".text", message: "expected a string" });
    return void 0;
  }
  const validation = validateCommentText(raw.text, NOTE_LIMITS.max);
  if (!validation.ok) {
    for (const issue of validation.issues) issues.push({ path: path + ".text", message: issue });
  }
  if (typeof raw.updatedAt !== "number" || !Number.isFinite(raw.updatedAt) || raw.updatedAt < 0) {
    issues.push({ path: path + ".updatedAt", message: "expected a non-negative timestamp" });
  }
  if (!validation.ok || typeof raw.updatedAt !== "number" || !Number.isFinite(raw.updatedAt) || raw.updatedAt < 0) return void 0;
  return { text: validation.value, updatedAt: Math.floor(raw.updatedAt) };
}
function validateMeta(raw, issues) {
  if (!isRecord2(raw)) {
    issues.push({ path: "meta", message: "expected an object" });
    return void 0;
  }
  for (const key of Object.keys(raw)) {
    if (key !== "legacyLocalStorageMigrated" && key !== "createdAt" && key !== "updatedAt") {
      issues.push({ path: "meta." + key, message: "unknown field" });
    }
  }
  if (typeof raw.legacyLocalStorageMigrated !== "boolean") {
    issues.push({ path: "meta.legacyLocalStorageMigrated", message: "expected a boolean" });
  }
  for (const key of ["createdAt", "updatedAt"]) {
    if (raw[key] !== void 0 && (typeof raw[key] !== "number" || !Number.isFinite(raw[key]) || raw[key] < 0)) {
      issues.push({ path: "meta." + key, message: "expected a non-negative timestamp" });
    }
  }
  if (typeof raw.legacyLocalStorageMigrated !== "boolean") return void 0;
  return {
    legacyLocalStorageMigrated: raw.legacyLocalStorageMigrated,
    ...typeof raw.createdAt === "number" ? { createdAt: Math.floor(raw.createdAt) } : {},
    ...typeof raw.updatedAt === "number" ? { updatedAt: Math.floor(raw.updatedAt) } : {}
  };
}
function validatePins(raw, issues) {
  if (!Array.isArray(raw)) {
    issues.push({ path: "pins", message: "expected an array" });
    return void 0;
  }
  if (raw.length > LIMITS.pinEntries) issues.push({ path: "pins", message: "at most " + LIMITS.pinEntries + " entries" });
  const seen = /* @__PURE__ */ new Set();
  const pins = [];
  raw.forEach((value, index) => {
    const path = "pins[" + index + "]";
    if (!isWorkspaceId(value)) issues.push({ path, message: "expected a Workspace id" });
    else if (seen.has(value)) issues.push({ path, message: "duplicate Workspace id" });
    else {
      seen.add(value);
      pins.push(value);
    }
  });
  return pins;
}
function validateWorkspaces(raw, settings, issues) {
  if (!isRecord2(raw)) {
    issues.push({ path: "workspaces", message: "expected an object" });
    return void 0;
  }
  const colors = new Set(settings.palette.map((entry) => entry.id));
  const tags = new Set(settings.tagPalette.map((entry) => entry.id));
  const icons = new Set(settings.iconPalette.map((entry) => entry.id));
  const workspaces = {};
  for (const [id, value] of Object.entries(raw)) {
    const path = "workspaces." + id;
    if (!isWorkspaceId(id)) {
      issues.push({ path, message: "invalid Workspace id" });
      continue;
    }
    if (!isRecord2(value)) {
      issues.push({ path, message: "expected an object" });
      continue;
    }
    for (const key of Object.keys(value)) {
      if (key !== "colorId" && key !== "tagId" && key !== "iconId" && key !== "note") {
        issues.push({ path: path + "." + key, message: "unknown field" });
      }
    }
    const metadata = {};
    if (value.colorId !== void 0) {
      if (typeof value.colorId !== "string" || !isValidId(value.colorId) || !colors.has(value.colorId)) {
        issues.push({ path: path + ".colorId", message: "unknown colour" });
      } else metadata.colorId = value.colorId;
    }
    if (value.tagId !== void 0) {
      if (typeof value.tagId !== "string" || !isValidId(value.tagId) || !tags.has(value.tagId)) {
        issues.push({ path: path + ".tagId", message: "unknown tag" });
      } else metadata.tagId = value.tagId;
    }
    if (value.iconId !== void 0) {
      if (typeof value.iconId !== "string" || !isValidId(value.iconId) || !icons.has(value.iconId)) {
        issues.push({ path: path + ".iconId", message: "unknown icon" });
      } else metadata.iconId = value.iconId;
    }
    if (value.note !== void 0) {
      const note = validateStoredNote(value.note, path + ".note", issues);
      if (note !== void 0) metadata.note = note;
    }
    workspaces[id] = metadata;
  }
  return workspaces;
}
function validateStateDocument(raw) {
  const issues = [];
  if (!isRecord2(raw)) return { ok: false, issues: [{ path: "state", message: "expected an object" }] };
  for (const key of ["schemaVersion", "revision", "settings", "pins", "workspaces", "meta"]) {
    if (!Object.hasOwn(raw, key)) issues.push({ path: key, message: "required field is missing" });
  }
  for (const key of Object.keys(raw)) {
    if (!["schemaVersion", "revision", "settings", "pins", "workspaces", "meta"].includes(key)) {
      issues.push({ path: key, message: "unknown field" });
    }
  }
  if (raw.schemaVersion !== 2) issues.push({ path: "schemaVersion", message: "expected 2" });
  if (typeof raw.revision !== "number" || !Number.isInteger(raw.revision) || raw.revision < 0) {
    issues.push({ path: "revision", message: "expected a non-negative integer" });
  }
  const settingsResult = parseSettingsStrict(raw.settings);
  if (!settingsResult.ok) {
    for (const issue of settingsResult.issues) issues.push({ path: "settings." + issue.path, message: issue.message });
  }
  const meta = validateMeta(raw.meta, issues);
  const pins = validatePins(raw.pins, issues);
  const workspaces = settingsResult.ok ? validateWorkspaces(raw.workspaces, settingsResult.settings, issues) : void 0;
  if (issues.length > 0 || !settingsResult.ok || meta === void 0 || pins === void 0 || workspaces === void 0) {
    return { ok: false, issues };
  }
  return {
    ok: true,
    changed: true,
    state: {
      schemaVersion: 2,
      revision: raw.revision,
      settings: settingsResult.settings,
      pins,
      workspaces,
      meta
    }
  };
}
function pruneReferences(state) {
  const colors = new Set(state.settings.palette.map((entry) => entry.id));
  const tags = new Set(state.settings.tagPalette.map((entry) => entry.id));
  const icons = new Set(state.settings.iconPalette.map((entry) => entry.id));
  const pruned = { colors: 0, tags: 0, icons: 0 };
  for (const [id, metadata] of Object.entries(state.workspaces)) {
    const next = cloneMetadata(metadata);
    if (next.colorId !== void 0 && !colors.has(next.colorId)) {
      delete next.colorId;
      pruned.colors += 1;
    }
    if (next.tagId !== void 0 && !tags.has(next.tagId)) {
      delete next.tagId;
      pruned.tags += 1;
    }
    if (next.iconId !== void 0 && !icons.has(next.iconId)) {
      delete next.iconId;
      pruned.icons += 1;
    }
    if (Object.keys(next).length === 0) delete state.workspaces[id];
    else state.workspaces[id] = next;
  }
  return pruned;
}
function applyWorkspacePatch(state, workspaceId, rawPatch, now, issues) {
  if (!isWorkspaceId(workspaceId)) {
    issues.push({ path: "workspaceId", message: "expected a Workspace id" });
    return false;
  }
  if (!isRecord2(rawPatch)) {
    issues.push({ path: "patch", message: "expected an object" });
    return false;
  }
  for (const key of Object.keys(rawPatch)) {
    if (!["colorId", "tagId", "iconId", "note"].includes(key)) {
      issues.push({ path: "patch." + key, message: "unknown field" });
    }
  }
  const current = state.workspaces[workspaceId];
  const next = current === void 0 ? {} : cloneMetadata(current);
  let changed = false;
  const colors = new Set(state.settings.palette.map((entry) => entry.id));
  const tags = new Set(state.settings.tagPalette.map((entry) => entry.id));
  const icons = new Set(state.settings.iconPalette.map((entry) => entry.id));
  const refs = [
    ["colorId", colors, "colour"],
    ["tagId", tags, "tag"],
    ["iconId", icons, "icon"]
  ];
  for (const [field, library, label] of refs) {
    if (!Object.hasOwn(rawPatch, field)) continue;
    const value = rawPatch[field];
    if (value === null) {
      if (next[field] !== void 0) {
        delete next[field];
        changed = true;
      }
    } else if (typeof value !== "string" || !isValidId(value) || !library.has(value)) {
      issues.push({ path: "patch." + field, message: "unknown " + label });
    } else if (next[field] !== value) {
      next[field] = value;
      changed = true;
    }
  }
  if (Object.hasOwn(rawPatch, "note")) {
    const value = rawPatch.note;
    if (value === null) {
      if (next.note !== void 0) {
        delete next.note;
        changed = true;
      }
    } else if (!isRecord2(value) || typeof value.text !== "string") {
      issues.push({ path: "patch.note", message: "expected { text } or null" });
    } else {
      for (const key of Object.keys(value)) {
        if (key !== "text") issues.push({ path: "patch.note." + key, message: "unknown field" });
      }
      const validation = validateCommentText(value.text, state.settings.commentMaxChars);
      if (!validation.ok) {
        for (const issue of validation.issues) issues.push({ path: "patch.note.text", message: issue });
      } else {
        next.note = { text: validation.value, updatedAt: now };
        changed = true;
      }
    }
  }
  if (issues.length > 0) return false;
  if (!changed) return false;
  if (Object.keys(next).length === 0) delete state.workspaces[workspaceId];
  else state.workspaces[workspaceId] = next;
  return true;
}
function applyLegacyImport(state, rawLegacy, now, issues) {
  if (!isRecord2(rawLegacy)) {
    issues.push({ path: "legacy", message: "expected an object" });
    return { changed: false };
  }
  if (state.meta.legacyLocalStorageMigrated) return { changed: false };
  const colors = new Set(state.settings.palette.map((entry) => entry.id));
  const tags = new Set(state.settings.tagPalette.map((entry) => entry.id));
  const addPin = new Set(state.pins);
  if (Array.isArray(rawLegacy.pins)) {
    for (const value of rawLegacy.pins) {
      if (addPin.size >= LIMITS.pinEntries) break;
      if (!isWorkspaceId(value) || addPin.has(value)) continue;
      addPin.add(value);
      state.pins = [...state.pins, value];
    }
  }
  const metadataFor = (id) => {
    state.workspaces[id] ??= {};
    return state.workspaces[id];
  };
  if (isRecord2(rawLegacy.colors)) {
    for (const [id, value] of Object.entries(rawLegacy.colors)) {
      if (!isWorkspaceId(id) || typeof value !== "string" || !colors.has(value)) continue;
      const metadata = metadataFor(id);
      if (metadata.colorId === void 0) metadata.colorId = value;
    }
  }
  if (isRecord2(rawLegacy.tags)) {
    for (const [id, value] of Object.entries(rawLegacy.tags)) {
      if (!isWorkspaceId(id) || typeof value !== "string" || !tags.has(value)) continue;
      const metadata = metadataFor(id);
      if (metadata.tagId === void 0) metadata.tagId = value;
    }
  }
  if (isRecord2(rawLegacy.notes)) {
    for (const [id, value] of Object.entries(rawLegacy.notes)) {
      if (!isWorkspaceId(id) || !isRecord2(value) || typeof value.text !== "string") continue;
      const validation = validateCommentText(value.text, NOTE_LIMITS.max);
      if (!validation.ok) continue;
      const metadata = metadataFor(id);
      if (metadata.note !== void 0) continue;
      const updatedAt = typeof value.updatedAt === "number" && Number.isFinite(value.updatedAt) && value.updatedAt >= 0 ? Math.floor(value.updatedAt) : 0;
      metadata.note = { text: validation.value, updatedAt };
    }
  }
  for (const [id, metadata] of Object.entries(state.workspaces)) {
    if (Object.keys(metadata).length === 0) delete state.workspaces[id];
  }
  state.settings = applyCompatSettings(state.settings, rawLegacy.settingsCompat);
  state.meta = { ...state.meta, legacyLocalStorageMigrated: true };
  return { changed: true };
}
function applyStateMutation(current, mutation, now = Date.now()) {
  if (!isRecord2(mutation) || typeof mutation.kind !== "string") {
    return { ok: false, issues: [{ path: "mutation", message: "expected a mutation object" }] };
  }
  const issues = [];
  const state = cloneState(current);
  let changed = true;
  let pruned;
  switch (mutation.kind) {
    case "settings.replace": {
      const parsed = parseSettingsStrict(mutation.settings);
      if (!parsed.ok) return { ok: false, issues: parsed.issues };
      state.settings = parsed.settings;
      pruned = pruneReferences(state);
      if (pruned.colors + pruned.tags + pruned.icons > 0) {
      }
      break;
    }
    case "workspace.patch": {
      const done = applyWorkspacePatch(state, mutation.workspaceId, mutation.patch, now, issues);
      if (issues.length > 0) return { ok: false, issues };
      changed = done;
      break;
    }
    case "pins.replace": {
      const pins = validatePins(mutation.pins, issues);
      if (!pins || issues.length > 0) return { ok: false, issues };
      changed = JSON.stringify(pins) !== JSON.stringify(state.pins);
      state.pins = pins;
      break;
    }
    case "legacy.import": {
      const result = applyLegacyImport(state, mutation.legacy, now, issues);
      if (issues.length > 0) return { ok: false, issues };
      changed = result.changed;
      break;
    }
    case "state.import": {
      const parsed = validateStateDocument(mutation.state);
      if (!parsed.ok) return { ok: false, issues: parsed.issues };
      if (parsed.state.schemaVersion !== 2) return { ok: false, issues: [{ path: "schemaVersion", message: "unsupported schema version" }] };
      state.settings = parsed.state.settings;
      state.pins = [...parsed.state.pins];
      state.workspaces = {};
      for (const [id, metadata] of Object.entries(parsed.state.workspaces)) state.workspaces[id] = cloneMetadata(metadata);
      state.meta = {
        ...parsed.state.meta,
        legacyLocalStorageMigrated: true,
        ...parsed.state.meta.createdAt === void 0 && state.meta.createdAt !== void 0 ? { createdAt: state.meta.createdAt } : {}
      };
      break;
    }
    default:
      return { ok: false, issues: [{ path: "kind", message: "unknown mutation kind" }] };
  }
  if (!changed) return { ok: true, state: current, changed: false, ...pruned === void 0 ? {} : { pruned } };
  state.revision = current.revision + 1;
  state.meta = { ...state.meta, ...state.meta.createdAt === void 0 ? { createdAt: now } : {}, updatedAt: now };
  return { ok: true, state, changed: true, ...pruned === void 0 ? {} : { pruned } };
}
function readBoundedComment(state, workspaceId, workspaceTitle) {
  const note = state.workspaces[workspaceId]?.note;
  if (note === void 0) return { workspaceId, workspaceTitle, comment: null, limit: state.settings.commentMaxChars };
  const validation = validateCommentText(note.text, NOTE_LIMITS.max);
  const text = validation.ok ? validation.value : note.text.trim();
  const count = validation.graphemes;
  const limit = state.settings.commentMaxChars;
  const overLimit = count > limit;
  const bounded = overLimit ? truncateGraphemes(text, limit) : text;
  return {
    workspaceId,
    workspaceTitle,
    limit,
    comment: {
      text: bounded,
      updatedAt: note.updatedAt,
      truncated: overLimit,
      originalGraphemes: count,
      overLimit
    }
  };
}

// src/host/comment-tool.ts
var COMMENT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["text", "updatedAt", "truncated", "originalGraphemes", "overLimit"],
  properties: {
    text: { type: "string" },
    updatedAt: { type: "number" },
    truncated: { type: "boolean" },
    originalGraphemes: { type: "number" },
    overLimit: { type: "boolean" }
  }
};
function createCommentToolDefinition(store, workspaces) {
  return {
    name: "read_workspace_comment",
    description: "Read the user's local comment for the Workspace of the current Session. Returns the comment text bounded by the Workspace comment length limit, its edit timestamp, and truncation flags; returns null when no comment exists. Read-only: never reads Session content and cannot modify state.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    output: {
      schema: {
        type: "object",
        additionalProperties: false,
        required: ["workspaceId", "workspaceTitle", "limit", "comment"],
        properties: {
          workspaceId: { type: "string" },
          workspaceTitle: { type: "string" },
          limit: { type: "number" },
          comment: { oneOf: [{ type: "null" }, COMMENT_SCHEMA] }
        }
      },
      render: (_args, value) => [{ type: "text", text: JSON.stringify(value, void 0, 2) }]
    },
    execute: async (_args, exec) => {
      const agentId = exec.agent?.id;
      if (typeof agentId !== "string" || agentId === "") {
        throw new Error("read_workspace_comment requires a current Session.");
      }
      const ready = await store.whenReady();
      if (!ready.ok) throw new Error(ready.message);
      const list = workspaces.list();
      const workspace = list.find((candidate) => Array.isArray(candidate.sessionIds) && candidate.sessionIds.includes(agentId));
      if (workspace === void 0) {
        throw new Error("Cannot resolve the current Session's Workspace.");
      }
      return readBoundedComment(ready.state, String(workspace.id), String(workspace.title));
    }
  };
}

// src/host/http.ts
var STATE_ROUTE_PATH = "/api/workspace-view-tools/state";
var MAX_BODY_BYTES = 2 * 1024 * 1024;
function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}
function unavailable(message) {
  return json(503, { ok: false, error: "unavailable", message });
}
function validBaseRevision(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}
function createStateRoute(store) {
  return {
    path: STATE_ROUTE_PATH,
    methods: ["GET", "POST"],
    requestBody: "buffered",
    fetch: async (request) => {
      if (request.method === "GET") {
        const ready = await store.whenReady();
        if (!ready.ok) return unavailable(ready.message);
        return json(200, { ok: true, state: ready.state });
      }
      if (request.method !== "POST") return json(405, { ok: false, error: "method" });
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) return json(413, { ok: false, error: "invalid", issues: [{ path: "body", message: "request body is too large" }] });
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        return json(400, { ok: false, error: "invalid", issues: [{ path: "body", message: "invalid JSON" }] });
      }
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        return json(400, { ok: false, error: "invalid", issues: [{ path: "body", message: "expected an object" }] });
      }
      const payload = parsed;
      if (!validBaseRevision(payload.baseRevision)) {
        return json(400, { ok: false, error: "invalid", issues: [{ path: "baseRevision", message: "expected a non-negative integer" }] });
      }
      if (payload.mutation === null || typeof payload.mutation !== "object" || Array.isArray(payload.mutation)) {
        return json(400, { ok: false, error: "invalid", issues: [{ path: "mutation", message: "expected an object" }] });
      }
      const result = await store.mutate(payload.baseRevision, payload.mutation);
      if (result.ok) {
        return json(200, {
          ok: true,
          changed: result.changed,
          ...result.pruned === void 0 ? {} : { pruned: result.pruned },
          state: result.state
        });
      }
      if (result.error === "conflict") return json(409, { ok: false, error: "conflict", state: result.state });
      if (result.error === "invalid") return json(400, { ok: false, error: "invalid", issues: result.issues });
      return unavailable(result.message);
    }
  };
}

// src/host/state-schema.ts
import { z } from "zod";
var stateSchema = z.custom(
  (value) => validateStateDocument(upgradeStoredStateDocument(value)).ok,
  { message: "Invalid workspace view tools state document" }
);
var STATE_DOMAIN_SPEC = Object.freeze({
  name: "workspace_view_tools_state",
  version: 1,
  tables: {},
  global: {
    schema: stateSchema,
    initial: createInitialState()
  }
});

// src/host/store.ts
var LEGACY_FIELDS = [
  "featurePins",
  "featureArchiveHiding",
  "featureIndicators",
  "featureRootIndicator",
  "featureSubagentActivity",
  "featureFolderColors",
  "folderColorTitle",
  "featureTags",
  "featureComments",
  "commentMarkdown",
  "commentDisplay",
  "commentMaxChars",
  "statusDisplay",
  "statusCollapse",
  "palette",
  "tagPalette"
];
function isRecord3(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function configValue(config, field) {
  if (!isRecord3(config)) return void 0;
  const raw = config[field];
  if (raw !== null && typeof raw === "object" && typeof raw.get === "function") {
    return raw.get();
  }
  return raw;
}
function legacySettingsFromConfig(config) {
  const raw = {};
  for (const field of LEGACY_FIELDS) {
    const value = configValue(config, field);
    if (value !== void 0) raw[field] = value;
  }
  const legacyGlyph = configValue(config, "folderColorGlyph");
  if (raw.folderIconColor === void 0 && typeof legacyGlyph === "boolean" && configValue(config, "folderIconColor") === void 0) {
    raw.folderIconColor = legacyGlyph;
  }
  const settings = normalizeSettings(raw);
  return upgradeLegacyDefaults(settings, raw);
}
var HostStateStore = class {
  constructor(config, logger) {
    this.config = config;
    this.logger = logger;
  }
  domain;
  state;
  error;
  starting;
  ready = false;
  closed = false;
  tail = Promise.resolve();
  /** Open the domain once; never throws to the caller. */
  start(storageDomain) {
    if (this.starting !== void 0) return;
    this.starting = (async () => {
      try {
        const domain = await storageDomain.open(STATE_DOMAIN_SPEC);
        this.domain = domain;
        if (this.closed) {
          await domain.close();
          return;
        }
        const stored = domain.global.get();
        const parsed = validateStateDocument(upgradeStoredStateDocument(stored));
        if (!parsed.ok) {
          this.error = "Stored workspace view tools state is invalid: " + parsed.issues[0]?.path + " " + parsed.issues[0]?.message;
          this.logger?.error("[workspace-view-tools] " + this.error);
          return;
        }
        const settings = legacySettingsFromConfig(this.config);
        const isBootInitial = parsed.state.revision === 0 && parsed.state.meta.legacyLocalStorageMigrated === false && Object.keys(parsed.state.workspaces).length === 0 && parsed.state.pins.length === 0;
        this.state = isBootInitial ? createInitialState(settings) : parsed.state;
        this.ready = true;
      } catch (error) {
        this.error = "Workspace view tools storage is unavailable: " + (error instanceof Error ? error.message : String(error));
        this.logger?.error("[workspace-view-tools] " + this.error, error);
      }
    })();
  }
  async close() {
    this.closed = true;
    await this.starting;
    const domain = this.domain;
    this.domain = void 0;
    this.ready = false;
    this.state = void 0;
    if (domain !== void 0) {
      try {
        await domain.close();
      } catch (error) {
        this.logger?.warn("[workspace-view-tools] state domain close failed", error);
      }
    }
  }
  readyState() {
    if (this.ready && this.state !== void 0) return { ok: true, state: this.state };
    return { ok: false, message: this.error ?? "Workspace view tools state is still loading" };
  }
  async whenReady() {
    await this.starting;
    return this.readyState();
  }
  enqueue(task) {
    const next = this.tail.then(task, task);
    this.tail = next.then(() => void 0, () => void 0);
    return next;
  }
  async mutate(baseRevision, mutation) {
    await this.starting;
    return this.enqueue(async () => {
      const ready = this.readyState();
      if (!ready.ok) return { ok: false, error: "unavailable", message: ready.message };
      if (typeof baseRevision !== "number" || !Number.isInteger(baseRevision) || baseRevision < 0) {
        return { ok: false, error: "invalid", issues: [{ path: "baseRevision", message: "expected a non-negative integer" }] };
      }
      if (baseRevision !== ready.state.revision) {
        return { ok: false, error: "conflict", state: ready.state };
      }
      const applied = applyStateMutation(ready.state, mutation);
      if (!applied.ok) return { ok: false, error: "invalid", issues: applied.issues };
      if (!applied.changed) {
        return { ok: true, state: ready.state, changed: false, ...applied.pruned === void 0 ? {} : { pruned: applied.pruned } };
      }
      try {
        if (this.domain === void 0 || this.closed) {
          return { ok: false, error: "unavailable", message: "Workspace view tools storage is closed" };
        }
        await this.domain.global.set(applied.state);
      } catch (error) {
        const message = "Saving workspace view tools state failed: " + (error instanceof Error ? error.message : String(error));
        this.logger?.error("[workspace-view-tools] " + message, error);
        return { ok: false, error: "unavailable", message };
      }
      this.state = applied.state;
      return { ok: true, state: applied.state, changed: true, ...applied.pruned === void 0 ? {} : { pruned: applied.pruned } };
    });
  }
};

// src/host/config.ts
import Schema from "@deepseek-ai/schemastery";
var Config = Schema.object({
  featurePins: Schema.boolean().default(true).volatile(),
  featureArchiveHiding: Schema.boolean().default(true).volatile(),
  featureIndicators: Schema.boolean().default(true).volatile(),
  featureRootIndicator: Schema.boolean().default(true).volatile(),
  featureSubagentActivity: Schema.boolean().default(true).volatile(),
  featureFolderColors: Schema.boolean().default(true).volatile(),
  folderColorTitle: Schema.boolean().default(true).volatile(),
  featureTags: Schema.boolean().default(true).volatile(),
  featureComments: Schema.boolean().default(true).volatile(),
  commentMarkdown: Schema.boolean().default(true).volatile(),
  commentDisplay: Schema.union([Schema.const("dialog"), Schema.const("popover")]).default("dialog").volatile(),
  commentMaxChars: Schema.number().default(DEFAULT_SETTINGS.commentMaxChars).volatile(),
  statusDisplay: Schema.union([Schema.const("dialog"), Schema.const("popover")]).default("popover").volatile(),
  statusCollapse: Schema.union([Schema.const("all"), Schema.const("top-folders"), Schema.const("subagents")]).default("subagents").volatile(),
  palette: Schema.array(Schema.object({
    id: Schema.string(),
    label: Schema.string(),
    light: Schema.string(),
    dark: Schema.string()
  })).default(DEFAULT_PALETTE.map((entry) => ({ ...entry }))).volatile(),
  tagPalette: Schema.array(Schema.object({
    id: Schema.string(),
    label: Schema.string(),
    emoji: Schema.string()
  })).default(DEFAULT_TAGS.map((entry) => ({ ...entry }))).volatile()
});

// src/host/index.ts
function apply(ctx, config) {
  const store = new HostStateStore(config, ctx.logger);
  ctx.inject(["storageDomain"], (scope) => {
    const storageDomain = scope.storageDomain;
    if (storageDomain === void 0) return;
    scope.effect(() => {
      store.start(storageDomain);
      return () => {
        void store.close();
      };
    }, "wvt: state storage");
  });
  ctx.inject(["connection"], (scope) => {
    const connection = scope.connection;
    if (connection === void 0) return;
    scope.effect(() => connection.fetch.register(createStateRoute(store)), "wvt: state route");
  });
  ctx.inject(["tools", "workspaceRegistry"], (scope) => {
    const tools = scope.tools;
    const workspaces = scope.workspaceRegistry;
    if (tools === void 0 || workspaces === void 0) return;
    scope.effect(() => tools.register(createCommentToolDefinition(store, workspaces)), "wvt: comment tool");
  });
  ctx.inject(["settings"], (scope) => {
    const settings = scope.settings;
    if (settings === void 0) return;
    scope.effect(() => settings.configure({ auto: false }, ctx.fiber), "wvt: auto page");
  });
}
export {
  Config,
  apply
};
//# sourceMappingURL=index.js.map
