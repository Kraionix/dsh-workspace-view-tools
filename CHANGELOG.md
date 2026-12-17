# Changelog

All notable changes to `@local/dsh-workspace-view-tools` are documented here.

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
- Switching the DSH sidebar between tree, list, and flat views now updates native slot widgets and row decorations without a manual page reload: the client watches the shipped view-mode key for same-tab writes instead of relying only on cross-tab storage events.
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
