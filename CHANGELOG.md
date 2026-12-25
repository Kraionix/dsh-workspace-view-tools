# Changelog

All notable changes to `@kraionix/dsh-workspace-view-tools` are documented here.

## 0.2.3 — 2026-12-25

### Fixed

- **Settings preview scrolling and hover stability.** The dynamic-height Preview dock no longer double-compensates scroll: native scroll anchoring is disabled on the settings content while the dock keeps exactly one manual scroll adjustment, so rows under the pointer stay still while the preview grows or shrinks. Pointer entry on the grown dock now holds the current preview target and leaving the dock releases it, preventing the dock from covering a hovered row, collapsing, and flickering in a loop. Keyboard focus and pointer hover follow last-input-wins instead of a stationary pointer suppressing keyboard focus.
- **Comment saving** preserves validated grapheme-bounded text intact instead of slicing UTF-16 code units, so emoji and other multi-codepoint comments are no longer silently shortened.
- **Settings JSON editor** remembers its resized geometry: `settings-json` is now persisted with the other resizable surfaces under `dsh.workspace.layout.v1`.
- **Status dot right-click** no longer opens the comment editor (and no longer ignores `commentRightClickEdit`); right-click comment editing remains limited to the comment widget and popover.
- **Archived only** sessions filter omits Workspaces without archived Sessions while keeping ancestors of visible archived descendants and pinned Workspaces; the Interactive preview matches.
- **Workspace hover status** is restored after the shipped HoverCard remounts its content when toggling the copied state.
- **Library reordering** keeps keyboard focus on the moved row's control because rows use stable entry keys; Move up/down can be pressed repeatedly.
- **Live locale switches** refresh settings previews and the Interactive preview fixture instead of leaving previously localized labels cached; the settings section now uses the framework's fresh per-revision `t` seat.

### Changed

- Documentation and diagnostics references updated for DSH 0.3.0-rc.5 and plugin version 0.2.3.

## 0.2.2 — 2026-12-19

### Added

- **Popover movement** setting (`popoverMovement`, default `free`): choose Free (draggable) or Fixed for plugin popovers, status/comment surfaces, pickers, menus, and dialogs in Settings → Data & advanced. Fixed withholds drag handles; the Interactive preview follows the draft setting live. Stored state documents missing the field are forward-migrated to `free` on read.
- **Preview display** setting (`previewMode`, default `hover`): choose **Always** or **On hover** in Settings → Data & advanced. On hover shows the settings preview and its row highlight only while a pointer rests on a setting or keyboard focus is inside it; Always keeps the preview and highlight on the last previewed setting (starting with Pins). Stored state documents missing the field migrate to `hover` on read.
- **Diagnostics** now reports Plugin version and Interface language alongside DSH version, Host state, writability, revision, sidebar contract, and view mode in a compact uniform two-column tile grid with status pills and error callouts. Data & advanced is reorganized into a **Preview & popovers** card (Settings preview, Preview display, Popover movement), a **Backups & JSON** card with a clean 2×2 action-button grid and no redundant descriptions, and the Diagnostics card.
- Sidebar rows: every top-level feature row reserves the disclosure column, so features with and without children share the same label and switch columns; nested labels and switches align with their parent row, and the tree guide/branch lines connect cleanly to the nested subpanel. The disclosure button sits outside the hover/preview target box, so the highlighted box covers only the setting content and switch.
- Interactive preview: Session hover actions now include Pin/Unpin session in stock order (menu, archive, pin) and pinned Sessions sort first in nested and flat views; the simulator description spans the full width above the action buttons and was shortened.

### Fixed

- Settings preview and its row highlight are strictly live again: they appear only after the pointer rests on a setting row/editor/library row (30 ms hover intent) or keyboard focus moves into it, and disappear after the pointer leaves (100 ms grace) or focus leaves; mouse clicks no longer latch the highlight or preview. The preview dock keeps its natural dynamic content height (all preview rows and colours stay visible, never cropped) and compensates the settings scroll position when its height changes, so appearing/disappearing never moves rows under the pointer or causes hover flicker. It uses a compact idle hint, no backdrop blur, and no fixed-height empty box.
- Top-level feature rows now keep the disclosure button and empty gutter outside the preview target/highlight box; hovering the chevron or gutter never highlights the row or changes the preview, and the highlight covers the entire hoverable setting box. Nested rows keep their inset highlight.

## 0.2.1 — 2026-12-19

### Added

- **Interactive preview Workspace simulator** (preview-only, local component state): the Workspace three-dot menu now offers **Rename**, **Archive all sessions**, **Delete workspace**, and the existing plugin actions; the Session three-dot menu offers **Pin session**, **Rename**, **Cycle status**, and **Archive/Unarchive session**; hovering a Session reveals an archive/unarchive icon; the header add button creates a new Workspace and the Workspace hover button creates a new Session; Session pins sort pinned-first and show a pin indicator. Rename and delete use the shared modal shell, and none of these controls appear in compact settings previews.
- Floating surfaces can be moved: comment/status popovers by their header/title, dialogs by their modal header, color/emoji/icon pickers from their non-interactive chrome, and menu cards from their non-interactive chrome. Drag positions clamp to the viewport and reset when the surface closes.

### Fixed

- Folder colours now key the dark palette off the resolved DSH theme (`body[data-ds-dark-theme]`) instead of the preference attribute or a media query, so Light, Dark, and System select the matching light/dark colours.
- **Disable all features** in the Interactive preview now also hides folder icons.
- The settings preview highlight on nested rows now starts inside its subpanel instead of covering the tree guide line and list gutter; top-level features keep the full-row highlight.
- Colour, tag, and icon library rows stay on one line in Russian and other longer locales: the name input shrinks automatically while swatches, colour chips, and remove buttons keep their width.
- Settings JSON editor: removed the nested dialog-body scroll that scrolled past the end and required extra scrolling back; the highlight layer now matches the textarea scroll extent (including trailing newlines) and re-syncs after format/reset; the tokenizer scans real tokens instead of per-character matching and avoids per-string slices, and parse errors also report line numbers from `line N` messages.

### Changed

- Interactive preview footer demo buttons were removed in favour of the stock-style row menus and hover actions; the preview hint and tip copy describe the new simulator controls.

## 0.2.0 — 2026-12-18

### Added

- Host state v2: one durable profile document per profile in DSH `storageDomain` (`schemaVersion: 2`) with strict validation, revision-fenced mutations, the owner-only exact Fetch route `/api/workspace-view-tools/state`, one-time legacy Config/localStorage migration, Settings diagnostics, full-state JSON export/import, and a raw settings JSON editor with live validation, change summary, prune warnings, formatting, and copy/download. Resizable overlay sizes stay device-local.
- Read-only agent tool `read_workspace_comment` returning only the current Workspace's comment bounded by the active limit.
- Accessible Markdown comment editor: icon formatting toolbar with Paragraph and Heading 1–3 levels plus keyboard shortcuts, lossless lightweight Markdown highlight layer, `.md`/`.markdown`/`.txt` upload/download/drag-and-drop with strict validation and replacement confirmation, grapheme-cluster length counting with configurable `commentMaxChars` (default 8192, range 256–32768), right-click editing, inline delete confirmation, and resizable dialog/popover surfaces.
- Expanded Color Science default palette (12 OKLCH hues + 2 neutrals, up to 24 entries), built-in 18-glyph folder icon catalog with a per-Workspace icon picker via the contracted leading hook (up to 24 entries, default 10), 16 default workflow tags with curated grid and free single-emoji input (up to 32 entries), and reorderable library editors with drag ghost and keyboard move controls.
- Settings has two top tabs, **Settings** and **Interactive preview**. The Interactive preview header opens a stock-style sidebar options menu with **Group by** (Workspace Tree, Workspace, In one list) and **Filter sessions** (Hide archived, All conversations (show archived), Archived only), plus local-only demo controls over eight Workspaces, eleven Sessions, and nested subagents.
- Localized UI dictionaries and plugin metadata/detail docs in English, Russian, and Chinese, plus full README translations. Built-in palette, tag, and icon labels localize by stable ID at display time; custom labels stay exactly as stored.

### Changed

- Settings, pins, libraries, and Workspace metadata persist in Host state; live state no longer uses Host Config forms or localStorage preferences. Legacy values are read once for migration and left untouched as a backup; the removed `folderColorGlyph` field is mapped to `folderIconColor` only while migrating an older stored state document.
- `folderIconColor` now lives under Folder colours and controls accent colouring of the native folder glyph and the selected built-in folder icon independently of the Folder icons switch. The folder icon picker offers a localized **Default icon** option that clears the icon.
- Comments render safe Markdown (GFM tables and KaTeX, raw HTML kept literal, no remote image fetches, only `http`/`https`/`mailto` links); `commentDisplay` selects dialog or compact view-only popover, and `commentSyntaxHighlight` controls the editor highlight layer. Comment and status overlays share the canonical preview kit and resizable surfaces.
- Settings uses four static top-level groups (Sidebar rows, Appearance, Comments, Data & advanced) that do not collapse; feature blocks inside them remain collapsible beneath thin tree guide lines, nested switches right-align with their parent switch, and library editors collapse independently while their feature is on.
- One sticky canonical **Preview** dock above the groups follows hover, focus, or click on setting rows, editor cards, and library rows through a dedicated focus store; only active rows and the memoized dock rerender. The active row gets an inset light-blue fill with a dark-blue left accent spanning the same width as its parent feature row. Off features simply omit their part from the live preview without grey-out or Off placeholders, and `settingsPreviews` hides the dock while leaving the Interactive preview tab available.
- Library row previews cycle consecutive entries in visual Workspace order: the first visual Workspace takes the focused entry, the second takes the next, and the last entry wraps to the first. The colour picker opens on the channel matching the active DSH theme and keeps the settings Light/Dark chip highlight in sync when switched.
- Settings preview scenarios use the actual draft settings: pins ordering/actions, archive dimming, subagent activity and status dialog/popover/collapse framing, comment display/Markdown/limit/syntax-highlight/right-click editor, and appearance library edits all update live. The subagent activity preview uses the production `StatusTree` with subagent rows and states, and archive previews visibly include an archived Session.
- Interactive preview renders the canonical `WorkspacePreview` over local-only state, including pins, status details with subagent trees and **Mark all as read**, Session/subagent status cycling, archive toggling, folder collapse, colours, icons, tags, comments/editor, and row menus/overlays without touching real storage.
- Package renamed to `@kraionix/dsh-workspace-view-tools`; `engines.dsh` widened to `>=0.3.0-0`; npm metadata and publish gate added. The architecture diagram was redrawn at 16:9 with wrapped text, and documentation images were regenerated from the synthetic preview only.

### Fixed

- Overlay menus and pickers open at deterministic, visible anchors with captured anchor snapshots and viewport clamping instead of 8,8 on zero-size or detached triggers.
- Markdown highlight metrics stay aligned with the editable textarea, failed comment saves keep the draft, and stored notes longer than a lowered `commentMaxChars` limit remain readable but cannot be saved until shortened.
- Comment editor resizing no longer leaves dead space below a fixed-height textarea or clips the editor at the minimum dialog size; right-click on the comment widget and popover opens edit mode directly when enabled, and the row context menu offers **Open comment…** when a note exists or **Comment…** when none exists.
- The Markdown editor toolbar uses icon buttons with Paragraph and Heading 1–3 levels, inserts empty Markdown markers instead of hardcoded placeholder text, toggles line prefixes, and keeps highlight tokens weight-neutral for matching text metrics.
- The settings JSON editor tokenizer merges plain runs and scrolls large documents without lag; stored state documents missing newer boolean settings migrate to defaults on read.
- When a feature is off, its nested block is dimmed and disabled, remains collapsible, carries no Requires caption, and disabled child rows or editors no longer take preview focus or highlight. The disabled block background and nested active-row highlights span the full width of the parent feature row instead of a narrower inset.
- Settings preview construction uses synthetic fixtures only and no longer squeezes cards into a narrow side column; library editors show separate limit labels for colours, folder icons, and tags.
- Status details previews and preview actions work for nested subagent Session ids, not only top-level Sessions; Session status cycling and archive toggling work in the Interactive preview for subagent rows as well.

## 0.1.4 — 2026-12-17

### Changed
- **Status details** controls moved from a separate Settings card into the **Folder indicators** nested settings inside **Features** (`Status details display` and `Collapse by default`), with the same live previews and parent-off disabling.
- **Collapse by default** semantics corrected: **Subagent sessions** keeps every Workspace folder open and collapses only subagent groups; **Top-level folders** collapses depth-1 folders while leaving deeper folders and subagent groups open; **Everything** collapses all non-root folders and subagent groups. The root Workspace always starts open. Manual overrides now use stable row keys and reset when the mode or root changes.
- **Interactive preview** now has a local **Tree / List / Flat** view switch mapped to the shipped `groupBy` values; Flat renders a native-like Session list without Workspace rows or plugin decorations. The synthetic fixture includes explicit nested subagent Sessions with varied states, and preview actions select, cycle, archive, and mark read recursively, including **Mark all as read** for subagents.
- Comment edit dialog textarea now fills the remaining dialog height and automatically grows or shrinks when the dialog is resized; auxiliary hint/counter/error rows stay fixed.

### Fixed
- Comment editor resizing no longer leaves dead space below a fixed-height textarea or clips the editor at the minimum dialog size.
- Preview status details and footer controls now work for subagent Session ids, not only top-level Sessions.

## 0.1.3 — 2026-12-17

### Added
- **Status details** display setting with **Popover** (default) and **Dialog** modes, configurable in Settings; the dialog uses the shared modal shell and the popover the shared anchored card, both resizable with persisted sizes.
- Collapsible Workspace folders and subagent Sessions in Status details, with subagent states and running counts; the **Collapse by default** setting offers **Subagent sessions** (default), **Top-level folders**, and **Everything**, with the root Workspace always open.
- **Mark all as read** in Status details for unread Sessions in the opened Workspace subtree, including subagents and excluding archived Sessions, through the public Session status service.
- **Comment length limit** setting (default 8192 characters, range 256–32768); **Comment length limit** preview card and status-tree preview cards for both status settings.
- Bottom-right resize grip for status popover/dialog and comment popover/dialog, with arrow-key resizing and persisted sizes in `dsh.workspace.layout.v1`.
- Inline delete confirmation for comments in both the popover and the read dialog; Escape cancels the confirmation only.

### Changed
- The stale-Host settings compatibility cache now covers `commentDisplay`, `statusDisplay`, `statusCollapse`, and `commentMaxChars`; the legacy `dsh.workspace.commentDisplay.v1` key remains supported.
- Subagent Session rows open through `sessions.subagentAddress` when the Session Controller exposes it.
- The Settings **Status details** card is disabled with a hint while `Root workspace indicator` (`featureIndicators`) is off.
- Comment length defaults to 8192 characters instead of 2000; notes longer than a lowered limit stay readable but cannot be saved until shortened.

### Fixed
- Switching the DSH sidebar between tree, list, and flat views now updates plugin decorations without a manual page reload: the client watches the shipped view-mode key for same-tab writes and reattaches the DOM surface when the sidebar replaces its tree.
- Adapter tests preload jsdom before React so React does not fall back to its legacy IE input-event polyfill in the test environment; the adapter runner also caps its Node heap.

## 0.1.2 — 2026-12-16

### Added
- `Comment display` setting under **Comments** with a stock-shaped dropdown offering **Dialog** and **Popover**, plus a live preview card for both modes.
- Compact view-only comment popover with Edit and Delete actions, bounded height, and internal scrolling for long Markdown comments; Edit still opens the existing modal editor in edit mode.
- New `commentDisplay` Host Config field (default `dialog`) with fail-closed normalization.

### Changed
- The row menu item for an existing comment is now **Open comment…** (it opens the comment view, not the editor); the comment control's accessible label and tooltip match.
- Shared popover surfaces use the stock menu material fill, backdrop blur, and elevation.
- Interactive preview and settings preview cards exercise the selected comment display mode.
- No user-data persistence or DSH package changes.

### Fixed
- Settings saves no longer reset or report **Settings changed elsewhere** when a running DSH Host predates the `commentDisplay` field: the client omits unsupported fields from the Host write and caches the mode locally until the Host exposes it, and the form ignores its own save revision bump.

## 0.1.1 — 2026-12-16

### Changed
- Unified the Workspace settings preview cards and Interactive preview on one canonical visual kit shared with production rows: stock 32px rows, 36px Workspaces header, 28px header buttons, standard sidebar fill with menu backdrop blur and elevation.
- Preview folders now collapse and expand; preview rows support selection and shared menus/overlays, and the resting pin indicator is hidden whenever row actions are visible.
- Reworked documentation screenshots to render from the synthetic preview; added `npm run probe:preview` and `npm run docs:capture`.
- No user-data persistence or DSH package changes.

## 0.1.0 — 2026-12-15

### Added
- Initial release of `@local/dsh-workspace-view-tools` for DSH `0.3.0-rc.2`: archive-aware Workspace folders, local pins with pinned-first ordering, folder colours and emoji tags, one local comment note per Workspace, and status rollup.
- Settings page with live preview cards and interactive preview, English-only UI copy, read-only browser preferences.
- Main branch uses DOM injection compatible with stock DSH; `workspace-row-slots` branch uses the native Workspace-row slot variant.
