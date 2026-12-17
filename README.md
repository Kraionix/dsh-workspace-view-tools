# Workspace view tools

Workspace sidebar enhancements for **DeepSeek Harness (DSH) 0.3.0-rc.2** with one explicit native action: **Mark all as read** in Status details.

> This branch keeps the native Workspace-row slot variant. It requires a DSH build that exposes the three Workspace-row child slots (fork branch `feat/workspace-row-slots`). The `main` branch uses contracted DOM injection and works on stock DSH 0.3.0-rc.2 without a fork.

Workspace view tools adds pins, folder colours, emoji tags, local notes, status rollups, archive-aware visibility, and live settings previews to the DSH Workspace list. The live preview cards and the Interactive preview tab render one canonical Workspace preview that shares the production row widgets and matches the stock sidebar geometry. It never changes Workspace archive state, titles, or Session content; the only Session-data change is clearing native unread markers when you press **Mark all as read**.

![Workspace view tools — Interactive preview tab](docs/assets/interactive-preview.png)

*The Interactive preview tab: a scrollable synthetic Workspace tree for trying every feature without touching real data.*

## Highlights

- **Status at rest** — the native Workspace status rollup, including running subagents, with a details tree and hover summary. Status details opens as a resizable dialog or compact popover, supports configurable folder and subagent collapse defaults, shows subagent states, and offers **Mark all as read** for unread Sessions in the opened Workspace subtree.
- **Pins** — local Workspace pins, a static resting indicator, a hover action, and pinned-first ordering (per sibling group in tree view, global in list view).
- **Folder colours** — seven editable light/dark colour pairs for the folder glyph and/or Workspace title.
- **Tags and comments** — one configurable emoji tag and one local note per Workspace; comments render safe Markdown, GFM tables, and KaTeX. The **Comment display** setting opens a saved comment in the modal dialog or a compact, scrollable popover with Edit, confirmed Delete, and a configurable length limit. Comment and status surfaces can be resized from the bottom-right grip, and the sizes persist locally; the comment editor textarea grows and shrinks with its dialog.
- **Archive-aware folders** — hide and dim Workspaces whose own Sessions are archived, while keeping pinned rows visible.
- **Native-slot integration** — status, tag/comment controls, pins, hover actions, and hover status lines use the three native Workspace-row child slots; a narrow DOM enhancer applies only folder/title colour, archive hide/dim, and pinned-first CSS order.
- **One canonical Workspace preview** — every feature row, nested setting, status-details control, palette editor, and tag editor includes a compact live preview over one synthetic fixture. Workspace cards render the same canonical preview as the Interactive preview tab with shared row widgets, production DOM hooks, and the stock 32px row / 14px title / 36px header geometry; status previews render the production status tree; the larger tab adds row menus, overlays, and demo-only toolbar controls.

## Requirements

- **DSH 0.3.0-rc.2** (`engines.dsh: ^0.3.0-rc.2`).
- A DSH build exposing the three native Workspace-row slots in `@deepseek-ai/dsh-client-ui-workspace`:
  - `sidebar.workspaces.workspace.row.trailing`
  - `sidebar.workspaces.workspace.row.action`
  - `sidebar.workspaces.workspace.row.hover`
- Node.js 22+ and npm for local development and building from source.

On stock DSH 0.3.0-rc.2 without those slot declarations, the plugin still loads in a fail-closed state: decorations stay off and **Settings → Workspace view tools** reports `Native row slots: waiting for the sidebar`.

## Install

### From GitHub

Open **Plugins → Add plugin** and enter the repository address:

```text
https://github.com/owner/repository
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

Add the package to `dsh.profile.bundles` and restart if your DSH version does not do it automatically. After an in-place rebuild, reload the plugin from its DSH manager or restart the Web process.

## Settings

The plugin adds **Settings → Workspace view tools**, with two top tabs:

### Settings tab

The Settings tab keeps the feature switches, nested sub-settings, palette editor, tag editor, and Save/Discard bar. Every feature row, nested setting, palette editor, and tag editor includes a compact live preview card over the synthetic fixture with one to three Session rows. Cards are inert viewports of the same preview components used by the Interactive preview tab; they follow the draft settings and theme, mute when their feature is off, and never read real Workspace data.

![Settings tab with live preview cards](docs/assets/settings-cards.png)

*The Settings tab shows the canonical Workspace preview in the Pins card; the screenshot uses only synthetic data.*

- **Folder indicators** — `Root workspace indicator`, `Subagent activity`, `Status details display` (Popover or Dialog, default Popover), and `Collapse by default` (Subagent sessions, Top-level folders, or Everything). The root Workspace always starts open; `Subagent sessions` keeps every Workspace folder open and collapses only subagent groups, `Top-level folders` collapses depth-1 folders while leaving deeper folders and subagents open, and `Everything` collapses every folder below the root and every subagent group. Manual chevron toggles are local to the open window. These controls are disabled while Folder indicators is off.
- **Folder colours** — `Colour folder glyph` and `Colour Workspace title`.
- **Comments** — `Comment display` (Dialog or Popover dropdown, default Dialog), `Comment length limit` (default 8192 characters, range 256–32768), and `Render Markdown`. The popover is view-only; `Edit` still opens the modal editor directly in edit mode. Stored comments longer than a lowered limit remain readable and require shortening before saving an edit.
- **Archive-aware folders** — top-level switch.
- **Folder colours** and **Tags** stay separate collapsible editor cards and grey out when their feature is off.

### Interactive preview tab

The **Interactive preview** tab renders the same canonical preview as a larger, scrollable synthetic Workspace world with eight Workspaces, eleven Sessions, and nested subagent Sessions with varied states. It uses the production projection logic and shared row widgets over local component state, so you can use the row menu and icons to exercise pins, status details (including subagent trees and Mark all as read), Session/subagent status cycling, folder colours, tags, comments, subagent activity, and archive state while editing the palette or tags in the draft. A preview-only **Tree / List / Flat** switch demonstrates the three shipped sidebar views: Flat shows a native-like Session list with no Workspace rows or plugin decorations, consistent with the plugin non-goal. The shared overlays (tag menu, colour menu, comment dialog and popover, status tree, Markdown renderer) stay one implementation.

- **Disable all features** turns every plugin feature off for the preview snippet only; it does not change your settings or saved preferences.
- **Hide archived / Show archived** toggles archive-aware hiding and dimming.
- **Reset demo** restores the synthetic fixture.
- **Tree / List / Flat** switches the preview view locally without changing settings or storage.
- Selecting a Session exposes **cycle status** and **archive/restore** demo buttons in the footer outside the simulated rows.
- Clicking a folder glyph or its hover chevron collapses or expands that Workspace subtree.

## Architecture

![Workspace view tools architecture](docs/assets/architecture.svg)

- **Native slots** — `NativeSlotSource` registers status, tag/comment/pin widgets, hover actions, and hover details through `sidebar.workspaces.workspace.row.trailing`, `...row.action`, `...row.hover`, and `shell.overlay` (stylesheet and popovers). Row components subscribe to the runtime with `useSyncExternalStore`.
- **Narrow DOM enhancer** — `DomRowSurface` is the only module touching shipped row markup. It selects only `[data-row-key^="workspace:"][role="treeitem"]` and `[class*="groupSection"]` and applies contracted presentation hooks (`data-wvt-*`, `wvt-hidden`, `wvt-dim`, CSS `order`); it clears all hooks on suspension or disposal.
- **One visual kit** — `src/client/ui/workspace/row-widgets.tsx` holds the shared presentational status, tag, comment, pin indicator, and pin action widgets. Feature modules only register behavior and menus; native slot components render the same widgets as the preview. `WorkspacePreview` is the single Workspace row/tree shell; it speaks the production DOM contract (`data-wvt-row`, colour attributes, `.wvt-resting`, `.wvt-actions`, widget classes), uses the standard DSH sidebar fill with the standard translucent material backdrop blur, and reads `WORKSPACE_VIEW_METRICS` (32px rows, 14px/20px titles, 16×20px leading slot, 36px header, 28px header buttons). `PreviewFrame` owns the compact/full viewport; `preview-model.ts` owns the one synthetic fixture and local-only preview transitions, and `preview-scenarios.ts` declares each card's fixture slice and feature variation.
- **Public slots** — the stock `settings.section` and `settings.section.icon` slots register the settings page; `shell.overlay` owns the plugin stylesheet and popovers; the three native Workspace-row child slots own in-row widgets.
- **Fail-closed contract gate** — features activate only when settings, a tree snapshot, all three native row slots, and an active decoration mode are present. There is no compatibility allow-list or forced mode.
- **No shadow sidebar or monkey patch** — the plugin does not shadow the sidebar, fork DSH, or patch shipped modules.
- **View-mode and tree reactivity** — the plugin watches the shipped `dsh.workspace.view.<version>` key for same-tab changes and refreshes native slot widgets and row decorations, so switching between tree, list, and flat views updates the sidebar without a reload.

## Privacy and local data

Workspace view tools is read-only toward DSH data except for one explicit user action:

- No Host-side persistence of Workspace, Session, archive, or title data.
- **Mark all as read** calls the public `uiSession.sessionStatus.mark(sessionId, false)` service for unread Sessions in the opened Workspace subtree, including subagents and excluding archived Sessions, only when you press it. It writes no Session storage directly.
- Pins, colours, tags, and notes live only in browser `localStorage` under `dsh.workspace.pins.v1`, `dsh.workspace.colors.v1`, `dsh.workspace.tags.v1`, and `dsh.workspace.notes.v1`. Overlay sizes live under `dsh.workspace.layout.v1`.
- While a running Host schema predates a setting, that value uses the local `dsh.workspace.settings-compat.v1` cache (and the existing `dsh.workspace.commentDisplay.v1` key for the legacy comment-display value); the unsupported fields are omitted from Host writes until the schema exposes them.
- The newest `dsh.workspace.view.<version>` key is read for the current view mode and never written.
- Settings previews and the Interactive preview tab use synthetic fixtures only; screenshots in this README contain no real Workspace data.
- Comment Markdown never injects raw HTML, never fetches remote images, and allows only `http`, `https`, and `mailto` links.

## Development

All commands run from the repository root:

```sh
npm install
npm run typecheck
npm test              # domain/application tests + jsdom adapter tests
npm run build         # dist/index.js and dist/client.js
node scripts/smoke-dist.mjs
npm run check         # typecheck + tests + build
npm run probe               # optional live DSH Web DOM contract probe
npm run probe:preview       # optional live preview-vs-sidebar geometry parity probe
npm run docs:capture        # regenerate docs screenshots from the live canonical preview (dark and light)
```

The live probes expect CDP at `http://127.0.0.1:9222` and the DSH Web app at `http://127.0.0.1:3079`; override with `DSH_CDP_URL` and `DSH_APP_URL`. `npm run probe` is read-only and captures no screenshots. `npm run probe:preview` opens **Settings → Workspace view tools** (both preview tabs) and compares computed row, header, leading-slot, padding, gap, and widget sizes against the live sidebar without changing settings or storage. `npm run docs:capture` writes the documentation images from the synthetic preview only, toggles the app theme to capture light/dark detail images, and restores the original theme without capturing the real sidebar.

See [AGENTS.md](AGENTS.md) for contributor and coding-agent instructions, and [docs/BEHAVIOR.md](docs/BEHAVIOR.md) for the full behavior and DOM contract.

## Limitations

- The plugin requires a DSH build exposing the three Workspace-row slots; a stock DSH 0.3.0-rc.2 release without them leaves decorations off. Preview geometry mirrors the shipped sidebar through `WORKSPACE_VIEW_METRICS`; update it when the supported DSH row geometry changes and rerun `npm run probe:preview`.
- Folder/title colour, archive hide/dim, and pinned-first order depend on the contracted row anchors (`projectRow`, `groupSection`); markup changes degrade only those effects while native slots keep status, actions, and hover content working.
- Flat view has no Workspace rows and is an explicit non-goal.
- DSH 0.3 has no per-Workspace archive API; native **Archive all sessions** remains the only workspace-level archive action.
- Session pins remain the shipped DSH feature; this plugin pins Workspace folders only.

## License

MIT. See [LICENSE](LICENSE).
