# Workspace view tools

**English** | [Русский](README.ru.md) | [简体中文](README.zh.md)

Workspace sidebar enhancements for **DeepSeek Harness (DSH) 0.3.0** with one explicit native action: **Mark all as read** in Status details.

Workspace view tools adds archive-aware folders, local pins and ordering, folder colours, built-in folder icons, emoji tags, one local comment per Workspace, status rollups with recursive subagent details, and live settings previews to the DSH Workspace list. Plugin settings, libraries, pins, and Workspace metadata live in one Host-stored state document with JSON editing and export/import. The plugin never changes Workspace archive state, titles, or Session content; the only Session-data change is clearing native unread markers through the public status service when you press **Mark all as read**.

The plugin is published on npm as [`@kraionix/dsh-workspace-view-tools`](https://www.npmjs.com/package/@kraionix/dsh-workspace-view-tools) and can be installed with the standard DSH plugin command.

![Workspace view tools — Interactive preview tab](docs/assets/interactive-preview.png)

*The Interactive preview tab: a scrollable synthetic Workspace tree for trying every feature without touching real data.*

## Highlights

- **Status at rest and Status details** — the native Workspace status rollup, including running subagents, with a hover summary. Status details opens as a resizable dialog or compact popover, includes Workspaces, Sessions, and recursive subagent Sessions with states, supports configurable collapse defaults, and offers **Mark all as read** for unread Sessions in the opened Workspace subtree (subagents included, archived excluded).
- **Pins** — local Workspace pins, a static resting indicator, a hover action, and pinned-first ordering (per sibling group in tree view, global in list view).
- **Folder colours** — a Color Science default palette of 12 evenly spaced OKLCH hues and 2 neutrals, editable light/dark colour pairs, **Colour folder icon** and **Colour Workspace title** switches, and a collapsible palette editor with add, remove, reorder, reset, and custom colours (up to 24 entries, stable IDs). Hovering, focusing, or clicking a palette row previews that colour on the first Workspace and the next entry on the second, wrapping to the top at the list end. The colour picker opens on the channel matching the active DSH theme and keeps the active light/dark chip in sync when switched.
- **Folder icons** — a built-in catalog of 18 refined SVG glyphs, a collapsible configurable icon library (up to 24 entries, default 10), a per-Workspace icon picker with a **Default icon** option, and a folder icon injected through the contracted leading hook while the native hover chevron still works. Accent colouring of the native folder glyph and the selected folder icon is controlled by **Colour folder icon** under Folder colours, independently of the Folder icons switch. Library row previews cycle icons the same way as colours.
- **Tags** — 16 workflow defaults, one emoji tag per Workspace, a curated grid plus free single-emoji input, label editing, reorder, and a scrollable tag menu (up to 32 entries). Tag library previews follow the same next-entry cycling and wrap as colours and icons.
- **Comments** — one comment per Workspace with an accessible Markdown editor: formatting toolbar with Paragraph and Heading 1–3 levels plus keyboard shortcuts, a lightweight lossless syntax-highlight layer, upload/download/drag-and-drop of .md/.markdown/.txt files with validation and replacement confirmation, grapheme-cluster length counting with a configurable limit (default 8192, range 256–32768), resizable dialog and popover, right-click edit (toggleable under Comments settings), and inline delete confirmation. Safe Markdown rendering supports GFM tables and KaTeX, never injects raw HTML, and never fetches remote images.
- **Archive-aware folders** — hide and dim Workspaces whose own Sessions are archived, while keeping pinned rows visible.
- **Settings** — grouped into static **Sidebar rows**, **Appearance**, **Comments**, and **Data & advanced** sections; feature blocks inside them collapse under thin tree guide lines. When a feature is off its nested block is dimmed and disabled, but its collapse control still works, disabled rows do not take preview focus, and no separate Requires captions are shown. A single sticky **Preview** dock above the groups follows the hovered, focused, or clicked setting and renders its live effect on the synthetic sidebar; the active row gets a light-blue fill and dark-blue left accent bar spanning the full width of its parent feature row. When a feature is off its part of the preview simply disappears, with no grey-out or Off annotation, and **Settings preview** hides the dock. Library editors collapse independently, and hovering, focusing, or clicking a colour, icon, or tag row previews that entry while the next visual Workspace previews the following entry. Data & advanced provides a raw settings JSON editor with live validation, diff and prune warnings, formatting, copy/download, full-state JSON export/import with destructive confirmation, reset-to-defaults, and Host diagnostics.
- **Localization** — UI copy, plugin metadata, detail docs, and READMEs in English, Russian, and Simplified Chinese. Built-in palette/tag/icon labels localize by stable ID at display time; custom labels stay exactly as typed.
- **Read-only agent tool** — `read_workspace_comment` returns only the current Workspace's comment, bounded by the active length limit, or a typed error when the Session or Host storage cannot be resolved.
- **One canonical preview kit** — production rows, the sticky settings preview, and the Interactive preview tab share the same Workspace preview, status tree, comment card/editor, overlays, and synthetic fixture. Screenshots and previews never read real Workspace data.

## Requirements

- **DSH `>=0.3.0-0`** (accepts 0.3.0 alpha/rc/stable and newer stable releases under DSH prerelease-aware matching). Built and tested against 0.3.0-rc.2.
- Node.js 22+ and npm for local development and building from source.

The `workspace-row-slots` branch targets a locally extended DSH build that exposes the three native Workspace-row child slots (`sidebar.workspaces.workspace.row.trailing`, `.action`, `.hover`) plus `shell.overlay` (fork `Kraionix/deepseek-harness`, branch `feat/workspace-row-slots`). Native slots own trailing row widgets, hover actions, and hover details; a narrow `DomRowSurface` enhancer applies presentation hooks (archive hide/dim, colours, CSS order) and injects the folder-icon leading node into the folder slot. On stock DSH the plugin fails closed and **Settings → Workspace view tools** reports diagnostics.

> The stock-DSH contracted DOM-injection variant lives on the `main` branch. It needs no fork or extra slot declarations.

## Install

### From npm

The plugin is published on npm and can be installed with the standard DSH plugin manager command:

```sh
dsh plugin --profile <name> add @kraionix/dsh-workspace-view-tools
```

Or open **Plugins → Add plugin** and enter `@kraionix/dsh-workspace-view-tools`.

### From GitHub

Open **Plugins → Add plugin** and enter the repository address:

```text
https://github.com/Kraionix/dsh-workspace-view-tools
```

The repository includes the prebuilt `dist/` bundles, so DSH can install it without a local build step. Enable the bundle, then open **Settings → Workspace view tools**.

### From a local checkout

1. Clone this repository and install the build dependencies:

   ```sh
   npm install
   npm run build
   ```

2. In DSH, open **Plugins → Add plugin** and add the checkout with a `link:` spec:

   ```text
   link:/absolute/path/to/dsh-workspace-view-tools
   ```

3. Enable the bundle, then open **Settings → Workspace view tools**.

### Command line

```sh
dsh plugin --profile <name> add link:/absolute/path/to/dsh-workspace-view-tools
```

After an in-place rebuild, reload the plugin from its DSH manager or restart the Web process.

## Settings

The plugin adds **Settings → Workspace view tools**, with two top tabs: **Settings** and **Interactive preview**.

### Settings tab

- **Sidebar rows** — Pins; Folder indicators (collapsible group: Root workspace indicator, Subagent activity, Status details display, Collapse by default); Archive-aware folders.
- **Appearance** — Folder colours with Colour folder icon and Colour Workspace title switches plus the collapsible palette editor; Folder icons with the collapsible icon library; Tags with the collapsible tag library.
- **Comments** — Comments switch, Comment display (Dialog or Popover, default Dialog), Render Markdown, Syntax highlighting, Right-click to edit, and Comment length limit (default 8192, range 256–32768).
- **Data & advanced** — Settings preview switch, Settings JSON editor, Export state JSON, Import state JSON, Reset settings to defaults, and Host diagnostics.

The four top-level group headings are static and do not collapse. Feature blocks inside them (such as Folder indicators, Folder colours, Folder icons, Tags, and Comments) remain collapsible beneath thin tree guide lines. Turning a feature off dims and disables its whole nested block without adding Requires captions, while the feature's disclosure and library collapse controls still work and disabled nested rows or editors do not take preview focus. Hover, focus, or click any setting (or editor card, or a library row) to update the single sticky Preview dock above the groups; the active row (including nested rows) is highlighted with a light-blue fill and a dark-blue left bar spanning the same width as its parent feature row. Off features simply omit their part from the live preview — no Off annotation and no greyed preview. Stored comments longer than a lowered limit remain readable but must be shortened before saving an edit.

![Settings tab with static group headings, collapsible feature blocks, and the sticky settings preview](docs/assets/settings-cards.png)

*The Settings tab: static group headings, collapsible feature blocks, one sticky live preview, and synthetic fixture data only.*

![Comment editor with heading levels, formatting toolbar, and Markdown syntax highlighting](docs/assets/comment-editor.png)

*The comment editor: heading levels, formatting toolbar, and lossless Markdown highlighting over synthetic data.*

### Interactive preview tab

The **Interactive preview** tab renders the canonical preview as a larger, scrollable synthetic world with eight Workspaces, eleven Sessions, and nested subagent Sessions. It uses production projection and shared row widgets over local component state, so you can exercise pins, status details (subagent trees and Mark all as read), Session/subagent status cycling, folder colours, folder icons, tags, comments, the Markdown editor, and archive state while editing the draft settings.

- The preview header's sliders button opens the stock-style sidebar options menu: **Group by** chooses **Workspace Tree**, **Workspace**, or **In one list** (Flat has no Workspace rows or plugin decorations), and **Filter sessions** chooses **Hide archived** (default), **All conversations (show archived)**, or **Archived only**.
- **Disable all features** turns every plugin feature off for the preview only; **Reset demo** restores the fixture.
- Selecting a Session exposes **cycle status** and **archive/restore** demo controls.
- Clicking a folder glyph or hover chevron collapses or expands that subtree.

## Architecture

![Workspace view tools architecture](docs/assets/architecture.svg)

- **Host state v2** — one durable plugin document per profile (`schemaVersion: 2`) stored in the DSH `storageDomain` JSON backend: settings and libraries, ordered pins, per-Workspace metadata (colour, icon, tag, comment), and migration bookkeeping. The Host exposes an owner-only exact Fetch route `/api/workspace-view-tools/state` (GET and revision-fenced POST) that re-runs strict validation on every mutation, prunes dangling library references atomically, and reports conflicts and field-path issues. Storage unavailability fails closed with a Settings diagnostic; there is no silent localStorage fallback. Legacy Host Config fields and old localStorage keys are read once for migration and then ignored; the old keys remain untouched as a backup.
- **Client state layer** — `FetchHostStatePort` refreshes on focus/visibility/pageshow and low-cadence polling, serializes writes, applies only authoritative Host revisions, and exposes typed conflicts/unavailability. `WorkspaceStateService` projects normalized settings and typed mutations; feature actions and Settings use it. Resizable overlay sizes stay device-local in `dsh.workspace.layout.v1`.
- **Native slot surface** — native Workspace-row slots (`sidebar.workspaces.workspace.row.trailing`, `.action`, `.hover`) own in-row trailing widgets, hover actions, and hover details; `shell.overlay` owns the stylesheet and popovers. `DomRowSurface` is a narrow enhancer: it applies only `data-wvt-*` presentation hooks (colours, `data-wvt-icon`, archive hide/dim, CSS `order`) and inserts `span[data-wvt-leading]` into the folder slot when folder icons are enabled, preserving the native hover chevron. It never creates resting, action, or hover containers, and its DOM work is scoped to the native Workspace tree so preview hooks inside dialogs stay untouched.
- **One visual kit** — `row-widgets.tsx` holds shared presentational status, tag, comment, pin indicator, and pin action widgets; `WorkspacePreview` is the single Workspace row/tree shell with DSH-parity geometry; `StatusTree`, `CommentCard`, `CommentEditor`, shared overlays, and `preview-model.ts` (one synthetic fixture) serve production features, settings previews, and the Interactive preview.
- **Shared primitives** — anchored overlay positioning uses captured anchor snapshots with deterministic fallbacks and viewport clamping; `ReorderList` provides pointer drag and keyboard move controls; the comment editor and JSON editor share a lossless highlight-over-textarea approach with matching metrics; the preview kit and safe Markdown rendering remain single implementations.
- **Public slots and services** — the three native Workspace-row child slots plus stock `settings.section`, `settings.section.icon`, and `shell.overlay` slots are used, wired through public client services (`slots`, `locale`, `contextMenus`, `workspaces`, `sessions`, `uiSession`, `uiSession.sessionStatus`, `uiWorkspace`, `modules`) and `ctx.effect`. No shipped modules are patched.
- **Fail-closed activation** — features activate only when Host state is available, a tree snapshot exists, the view mode allows decorations, and all three native Workspace-row slots are registered; on stock DSH features stay off and **Settings → Workspace view tools** reports diagnostics. The folder-slot enhancer refuses to decorate when the slot is missing while folder icons are enabled.
- **View-mode reactivity** — the plugin watches the shipped `dsh.workspace.view.<version>` key for same-tab changes; native slots update through runtime revisions and the narrow enhancer reattaches after the sidebar replaces its tree, so switching between tree, list, and flat views updates decorations without a reload.

## Privacy and local data

Workspace view tools is read-only toward native DSH data except for one explicit user action:

- **Plugin-owned state only.** Settings, pins, palette/tag/icon libraries, and Workspace metadata (chosen colour/icon/tag and local comment) are stored in the profile's DSH storage domain. No native Workspace titles, paths, archive state, Session membership, or Session content are copied into that document.
- **Mark all as read** calls the public `uiSession.sessionStatus.mark(sessionId, false)` service for unread Sessions in the opened Workspace subtree (including subagents, excluding archived Sessions) only when you press it. It writes no Session storage directly.
- **Agent tool** `read_workspace_comment` is read-only, resolves the Workspace from the executing Session, and returns only that Workspace's comment bounded by the active length limit. It never returns Session content or other Workspaces' metadata and performs no writes.
- **Device-local data** — overlay sizes stay in `dsh.workspace.layout.v1`; the view-mode key is read-only. Legacy localStorage keys are read once for migration and left untouched as a backup.
- **Local files** — comment uploads are read in the browser, validated, and replaced only in the editor draft; downloads are generated locally. Nothing is sent to external services.
- **Previews and docs** — settings previews, the Interactive preview, and documentation screenshots use the synthetic fixture only and contain no real Workspace data.
- **Markdown safety** — comment Markdown never injects raw HTML, never fetches remote images, and allows only `http`, `https`, and `mailto` links; GFM tables and KaTeX math are supported.

## Development

All commands run from the repository root:

```sh
npm install
npm run typecheck
npm test              # domain/application/host tests + jsdom adapter tests
npm run build         # dist/index.js and dist/client.js
node scripts/smoke-dist.mjs
npm run check         # typecheck + tests + build
npm run probe               # optional live DSH Web DOM contract probe
npm run probe:preview       # optional live preview-vs-sidebar geometry parity probe
npm run docs:capture        # regenerate docs screenshots from the live canonical preview
```

The live probes expect CDP at `http://127.0.0.1:9222` and the DSH Web app at `http://127.0.0.1:3079`; override with `DSH_CDP_URL` and `DSH_APP_URL`. `npm run probe` is read-only and captures no screenshots. `npm run docs:capture` writes documentation images from the synthetic preview only and restores the original theme without capturing the real sidebar. Adapter tests preload jsdom and cap the Node heap.

See [AGENTS.md](AGENTS.md) for contributor instructions and [docs/BEHAVIOR.md](docs/BEHAVIOR.md) for the full behavior and storage/contract details.

## Limitations

- The plugin targets DSH builds exposing the three native Workspace-row child slots (local fork extension); on stock DSH it fails closed. Folder icons additionally depend on the folder slot and fail closed when it is missing. Preview geometry mirrors the shipped sidebar through `WORKSPACE_VIEW_METRICS`; rerun `npm run probe:preview` when DSH row geometry changes.
- Flat view has no Workspace rows and is an explicit non-goal.
- DSH has no per-Workspace archive API; native **Archive all sessions** remains the only workspace-level archive action. There is no separate folder-favourites feature; pins are the single bookmark/order concept.
- Session pins remain the shipped DSH feature; this plugin pins Workspace folders only.
- Comment file upload accepts one `.md`, `.markdown`, or `.txt` file bounded by the active comment limit and a derived byte guard; preserving an over-limit draft requires shortening before saving.
- The agent comments tool is read-only in 0.2.0; agent-authored comment writes are out of scope.
- If Host storage is unavailable, features and settings fail closed with diagnostics rather than falling back to local storage.

## License

MIT. See [LICENSE](LICENSE).
