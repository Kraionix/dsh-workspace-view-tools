// src/host/config.ts
import Schema from "@deepseek-ai/schemastery";

// src/shared/defaults.ts
var DEFAULT_PALETTE = Object.freeze([
  { id: "indigo", label: "Indigo", light: "#4b4fc4", dark: "#a5b4ff" },
  { id: "violet", label: "Violet", light: "#7c3aed", dark: "#c4b5fd" },
  { id: "teal", label: "Teal", light: "#0f766e", dark: "#5eead4" },
  { id: "cyan", label: "Cyan", light: "#0e7490", dark: "#67e8f9" },
  { id: "rose", label: "Rose", light: "#be123c", dark: "#fda4af" },
  { id: "copper", label: "Copper", light: "#9a542f", dark: "#e7b08c" },
  { id: "slate", label: "Slate", light: "#526273", dark: "#b0bec9" }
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
  { id: "longterm", label: "Long term", emoji: "\u{1F331}" }
]);
var DEFAULT_SETTINGS = Object.freeze({
  featurePins: true,
  featureArchiveHiding: true,
  featureIndicators: true,
  featureRootIndicator: true,
  featureSubagentActivity: true,
  featureFolderColors: true,
  folderColorGlyph: true,
  folderColorTitle: true,
  featureTags: true,
  featureComments: true,
  commentMarkdown: true,
  commentDisplay: "dialog",
  commentMaxChars: 8192,
  statusDisplay: "popover",
  statusCollapse: "subagents",
  palette: DEFAULT_PALETTE,
  tagPalette: DEFAULT_TAGS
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
  labelChars: 40,
  statusRows: 50
});
var NOTE_LIMITS = Object.freeze({ min: 256, max: 32768, default: DEFAULT_SETTINGS.commentMaxChars });
var COMPAT_SETTINGS = Object.freeze([
  "commentDisplay",
  "statusDisplay",
  "statusCollapse",
  "commentMaxChars"
]);
var SETTINGS_FIELDS = Object.freeze([
  "featurePins",
  "featureArchiveHiding",
  "featureIndicators",
  "featureRootIndicator",
  "featureSubagentActivity",
  "featureFolderColors",
  "folderColorGlyph",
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
]);

// src/host/config.ts
var Config = Schema.object({
  featurePins: Schema.boolean().default(true).volatile(),
  featureArchiveHiding: Schema.boolean().default(true).volatile(),
  featureIndicators: Schema.boolean().default(true).volatile(),
  featureRootIndicator: Schema.boolean().default(true).volatile(),
  featureSubagentActivity: Schema.boolean().default(true).volatile(),
  featureFolderColors: Schema.boolean().default(true).volatile(),
  folderColorGlyph: Schema.boolean().default(true).volatile(),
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
function apply(ctx) {
  ctx.inject(["settings"], (scope) => {
    scope.effect(() => scope.settings.configure({ auto: false }, ctx.fiber));
  });
}
export {
  Config,
  apply
};
//# sourceMappingURL=index.js.map
