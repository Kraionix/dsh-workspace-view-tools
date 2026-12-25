# Workspace view tools

**English** | [Русский](README.ru.md) | [简体中文](README.zh.md)

Workspace sidebar enhancements for **DeepSeek Harness (DSH) 0.3.0** with one explicit native action: **Mark all as read** in Status details.

Workspace view tools adds archive-aware folders, local pins and ordering, folder colours, built-in folder icons, emoji tags, one local comment per Workspace, status rollups with recursive subagent details, and live settings previews to the DSH Workspace list. Plugin settings, libraries, pins, and Workspace metadata live in one Host-stored state document with JSON editing and export/import. The plugin never changes Workspace archive state, titles, or Session content; the only Session-data change is clearing native unread markers through the public status service when you press **Mark all as read**.

The plugin is published on npm as [`@kraionix/dsh-workspace-view-tools`](https://www.npmjs.com/package/@kraionix/dsh-workspace-view-tools) and can be installed with the standard DSH plugin command.

![Workspace view tools — Interactive preview tab](docs/assets/interactive-preview.png)

*The Interactive preview tab: a scrollable synthetic Workspace tree with local workspace controls for trying every feature without touching real data.*

## Highlights

- **Status at rest and Status details** — the native Workspace status rollup, including running subagents, with a hover summary. Status details opens as a resizable dialog or compact popover, includes Workspaces, Sessions, and recursive subagent Sessions with states, supports configurable collapse defaults, and offers **Mark all as read** for unread Sessions in the opened Workspace subtree (subagents included, archived excluded).
- **Pins** — local Workspace pins, a static resting indicator, a hover action, and pinned-first ordering (per sibling group in tree view, global in list view).
- **Folder colours** — a Color Science default palette of 12 evenly spaced OKLCH hues and 2 neutrals, editable light/dark colour pairs, **Colour folder icon** and **Colour Workspace title** switches, and a collapsible palette editor with add, remove, reorder, reset, and custom colours (up to 24 entries, stable IDs). Hovering or keyboard-focusing a palette row previews that colour on the first Workspace and the next entry on the second, wrapping to the top at the list end. The colour picker opens on the channel matching the active DSH theme and keeps the active light/dark chip in sync when switched.
- **Folder icons** — a built-in catalog of 18 refined SVG glyphs, a collapsible configurable icon library (up to 24 entries, default 10), a per-Workspace icon picker with a **Default icon** option, and a folder icon injected through the contracted leading hook while the native hover chevron still works. Accent colouring of the native folder glyph and the selected folder icon is controlled by **Colour folder icon** under Folder colours, independently of the Folder icons switch. Library row previews cycle icons the same way as colours.
- **Tags** — 16 workflow defaults, one emoji tag per Workspace, a curated grid plus free single-emoji input, label editing, reorder, and a scrollable tag menu (up to 32 entries). Tag library previews follow the same next-entry cycling and wrap as colours and icons.
- **Comments** — one comment per Workspace with an accessible Markdown editor: formatting toolbar with Paragraph and Heading 1–3 levels plus keyboard shortcuts, a lightweight lossless syntax-highlight layer, upload/download/drag-and-drop of .md/.markdown/.txt files with validation and replacement confirmation, grapheme-cluster length counting with a configurable limit (default 8192, range 256–32768), resizable and movable dialog and popover (drag the comment header, pickers, or dialog header), right-click edit (toggleable under Comments settings), and inline delete confirmation. Safe Markdown rendering supports GFM tables and KaTeX, never injects raw HTML, and never fetches remote images.
- **Archive-aware folders** — hide and dim Workspaces whose own Sessions are archived, while keeping pinned rows visible.
- **Settings** — grouped into static **Sidebar rows**, **Appearance**, **Comments**, and **Data & advanced** sections; feature blocks inside them collapse under thin tree guide lines. When a feature is off its nested block is dimmed and disabled, but its collapse control still works, disabled rows do not take preview focus, and no separate Requires captions are shown. A single sticky **Preview** dock above the groups follows the setting that is actually hovered (with a short hover-intent delay) or keyboard-focused and renders its live effect on the synthetic sidebar; mouse clicks never latch it. **Preview display** chooses **On hover** (moving away clears both the preview and its row highlight) or **Always** (the preview and highlight stay on the last previewed setting, starting with Pins). The dock keeps its natural dynamic content height so it never crops previews; when its height changes it compensates the scroll position so hovered rows stay still and do not flicker. It shows a compact idle hint in On hover mode and omits the sidebar backdrop blur for cheap repaint. The hoverable setting box gets a light-blue fill and dark-blue left accent bar covering the whole box; the disclosure button and empty gutter sit outside that box, so hovering the chevron never highlights the row, and nested rows keep the accent inside their subpanel so the tree guide line stays clear. When a feature is off its part of the preview simply disappears, with no grey-out or Off annotation, and **Settings preview** hides the dock. Library editors collapse independently, and hovering or keyboard-focusing a colour, icon, or tag row previews that entry while the next visual Workspace previews the following entry. Data & advanced provides a raw settings JSON editor with live validation, diff and prune warnings, formatting, copy/download, full-state JSON export/import with destructive confirmation, reset-to-defaults, and Host diagnostics.
- **Localization** — UI copy, plugin metadata, detail docs, and READMEs in English, Russian, and Simplified Chinese. Built-in palette/tag/icon labels localize by stable ID at display time; custom labels stay exactly as typed.
- **Read-only agent tool** — `read_workspace_comment` returns only the current Workspace's comment, bounded by the active length limit, or a typed error when the Session or Host storage cannot be resolved.
- **One canonical preview kit** — production rows, the sticky settings preview, and the Interactive preview tab share the same Workspace preview, status tree, comment card/editor, overlays, and synthetic fixture. Screenshots and previews never read real Workspace data.

## Requirements

- **DSH `>=0.3.0-0`** (accepts 0.3.0 alpha/rc/stable and newer stable releases under DSH prerelease-aware matching). Built and tested against 0.3.0-rc.5.
- Node.js 22+ and npm for local development and building from source.

The `main` branch targets stock DSH and needs no fork or extra slot declarations. The plugin watches the shipped Workspace row grammar (`[role="tree"]`, Workspace rows with a direct `rowActions` child inside `groupSection`, and the folder slot when Folder icons are enabled) and fails closed while that surface is absent; **Settings → Workspace view tools** reports diagnostics.

> The experimental slot-based variant for DSH builds exposing Workspace-row child slots is kept on the `workspace-row-slots` branch. It is not needed for stock DSH.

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
- **Data & advanced** — a Preview & popovers card with Settings preview, Preview display (Always or On hover), and Popover movement (Free (draggable) or Fixed); a Backups & JSON card with a clean 2×2 action grid for Edit settings JSON, Export state JSON, Import state JSON, and Reset settings to defaults; and a Diagnostics card with uniform compact tiles including the plugin version and interface language.

The four top-level group headings are static and do not collapse. Feature blocks inside them (such as Folder indicators, Folder colours, Folder icons, Tags, and Comments) remain collapsible beneath thin tree guide lines. Top-level feature rows reserve the disclosure column so features with and without children share the same label and switch columns, and nested rows align with their parent. Turning a feature off dims and disables its whole nested block without adding Requires captions, while the feature's disclosure and library collapse controls still work and disabled nested rows or editors do not take preview focus. Hover a setting (or editor card, or a library row) briefly or move keyboard focus to it to update the single sticky Preview dock above the groups; in On hover mode moving the pointer away clears both the highlight and preview, mouse clicks never latch them, and the dock keeps its full dynamic content height while compensating scroll so rows do not shift or flicker. In Always mode the preview and highlight remain on the last previewed setting. The whole hoverable setting box is highlighted with a light-blue fill and a dark-blue left bar; the disclosure button and empty gutter sit outside that box, and nested rows keep the highlight inside their subpanel so the tree guide line stays clear. Off features simply omit their part from the live preview — no Off annotation and no greyed preview. Stored comments longer than a lowered limit remain readable but must be shortened before saving an edit.

![Settings tab with static group headings, collapsible feature blocks, and the sticky settings preview](docs/assets/settings-cards.png)

*The Settings tab: static group headings, collapsible feature blocks, one sticky live preview, and synthetic fixture data only.*

![Comment editor with heading levels, formatting toolbar, and Markdown syntax highlighting](docs/assets/comment-editor.png)

*The comment editor: heading levels, formatting toolbar, and lossless Markdown highlighting over synthetic data.*

### Interactive preview tab

The **Interactive preview** tab renders the canonical preview as a larger, scrollable synthetic world with eight Workspaces, eleven Sessions, and nested subagent Sessions. It uses production projection and shared row widgets over local component state, so you can exercise pins, status details (subagent trees and Mark all as read), Session/subagent status cycling, folder colours, folder icons, tags, comments, the Markdown editor, and archive state while editing the draft settings. It also works as a small local Workspace simulator: the header add button creates a Workspace, a Workspace's hover button creates a Session, the Workspace three-dot menu offers **Rename**, **Archive all sessions**, **Delete workspace**, and the plugin actions, the Session three-dot menu offers **Pin session**, **Rename**, **Cycle status**, and **Archive/Unarchive session**, and hovering a Session reveals menu, archive/unarchive, and Pin/Unpin controls in stock order; pinned Sessions sort first. Rename and delete use the shared modal shell; all simulator changes stay in local component state and never touch real Workspaces or storage.

- The preview header's sliders button opens the stock-style sidebar options menu: **Group by** chooses **Workspace Tree**, **Workspace**, or **In one list** (Flat has no Workspace rows or plugin decorations), and **Filter sessions** chooses **Hide archived** (default), **All conversations (show archived)**, or **Archived only**.
- **Disable all features** turns every plugin feature off for the preview only; **Reset demo** restores the fixture.
- Workspace and Session hover actions and three-dot menus expose standard sidebar actions plus plugin features; compact settings previews never gain these interactive controls.
- Clicking a folder glyph or hover chevron collapses or expands that subtree.

## Architecture

![Workspace view tools architecture](docs/assets/architecture.svg)

- **Host state v2** — one durable plugin document per profile (`schemaVersion: 2`) stored in the DSH `storageDomain` JSON backend: settings and libraries, ordered pins, per-Workspace metadata (colour, icon, tag, comment), and migration bookkeeping. The Host exposes an owner-only exact Fetch route `/api/workspace-view-tools/state` (GET and revision-fenced POST) that re-runs strict validation on every mutation, prunes dangling library references atomically, and reports conflicts and field-path issues. Storage unavailability fails closed with a Settings diagnostic; there is no silent localStorage fallback. Legacy Host Config fields and old localStorage keys are read once for migration and then ignored; the old keys remain untouched as a backup.
- **Client state layer** — `FetchHostStatePort` refreshes on focus/visibility/pageshow and low-cadence polling, serializes writes, applies only authoritative Host revisions, and exposes typed conflicts/unavailability. `WorkspaceStateService` projects normalized settings and typed mutations; feature actions and Settings use it. Resizable overlay sizes stay device-local in `dsh.workspace.layout.v1`.
- **Contracted DOM surface** — `DomRowSurface` is the only module that injects row containers: `span[data-wvt-resting]` between the title and native action strip, `span[data-wvt-actions]` inside the native `rowActions` strip, and a `span[data-wvt-leading]` icon node inside the shipped folder slot when folder icons are enabled. React portals render feature slots into those containers; the same adapter applies `data-wvt-*` presentation hooks (including `data-wvt-icon`), archive hide/dim, and CSS `order`. `WorkspaceHoverStatus` appends status lines to the open native hover card. The contract probe validates the row shape and required folder slot and fails closed when markup does not match.
- **One visual kit** — `row-widgets.tsx` holds shared presentational status, tag, comment, pin indicator, and pin action widgets; `WorkspacePreview` is the single Workspace row/tree shell with DSH-parity geometry; `StatusTree`, `CommentCard`, `CommentEditor`, shared overlays, and `preview-model.ts` (one synthetic fixture) serve production features, settings previews, and the Interactive preview.
- **Shared primitives** — anchored overlay positioning uses captured anchor snapshots with deterministic fallbacks and viewport clamping; the Popover movement setting switches floating popovers, pickers, menus, and dialogs between draggable (default) and fixed, with drag offsets clamped inside the viewport; `ReorderList` provides pointer drag and keyboard move controls; the comment editor and JSON editor share a lossless highlight-over-textarea approach with matching metrics; the preview kit and safe Markdown rendering remain single implementations.
- **Public shell slots and services** — only stock `settings.section`, `settings.section.icon`, and `shell.overlay` slots are used, wired through public client services (`slots`, `locale`, `contextMenus`, `workspaces`, `sessions`, `uiSession`, `uiWorkspace`, `modules`) and `ctx.effect`. No shipped modules are patched.
- **Fail-closed activation** — features activate only when Host state is available, a tree snapshot exists, and the view mode allows decorations; the DOM contract probe reports failures instead of decorating unknown markup.
- **View-mode reactivity** — the plugin watches the shipped `dsh.workspace.view.<version>` key for same-tab changes and reattaches its DOM surface after the sidebar replaces its tree, so switching between tree, list, and flat views updates decorations without a reload.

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

- The plugin depends on the shipped DSH Workspace row DOM grammar, including the folder slot when folder icons are enabled; a future markup change makes the contract probe fail closed until selectors are updated. Preview geometry mirrors the shipped sidebar through `WORKSPACE_VIEW_METRICS`; rerun `npm run probe:preview` when DSH row geometry changes.
- Flat view has no Workspace rows and is an explicit non-goal.
- DSH has no per-Workspace archive API; native **Archive all sessions** remains the only workspace-level archive action. There is no separate folder-favourites feature; pins are the single bookmark/order concept.
- Session pins remain the shipped DSH feature; this plugin pins Workspace folders only.
- Comment file upload accepts one `.md`, `.markdown`, or `.txt` file bounded by the active comment limit and a derived byte guard; preserving an over-limit draft requires shortening before saving.
- The agent comments tool is read-only in 0.2.0; agent-authored comment writes are out of scope.
- If Host storage is unavailable, features and settings fail closed with diagnostics rather than falling back to local storage.

## License

MIT. See [LICENSE](LICENSE).
