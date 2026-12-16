# Changelog

All notable changes to `@local/dsh-workspace-view-tools` are documented here.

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
