# Workspace view tools

Workspace sidebar enhancements for **DeepSeek Harness (DSH) 0.3.0-rc.2** with one explicit native action: **Mark all as read** in Status details.

Workspace view tools adds pins, folder colours, emoji tags, local notes, status rollups, archive-aware visibility, and live settings previews to the DSH Workspace list. The live preview cards and the Interactive preview tab render one canonical Workspace preview that shares the production row widgets and matches the stock sidebar geometry. It never changes Workspace archive state, titles, or Session content; the only Session-data change is clearing native unread markers when you press **Mark all as read**.

![Workspace view tools — Interactive preview tab](docs/assets/interactive-preview.png)

*The Interactive preview tab: a scrollable synthetic Workspace tree for trying every feature without touching real data.*

## Highlights

- **Status at rest** — the native Workspace status rollup, including running subagents, with a details tree and hover summary. Status details opens as a resizable dialog or compact popover, supports configurable folder and subagent collapse defaults, shows subagent states, and offers **Mark all as read** for unread Sessions in the opened Workspace subtree.
- **Pins** — local Workspace pins, a static resting indicator, a hover action, and pinned-first ordering (per sibling group in tree view, global in list view).
- **Folder colours** — seven editable light/dark colour pairs for the folder glyph and/or Workspace title.
- **Tags and comments** — one configurable emoji tag and one local note per Workspace; comments render safe Markdown, GFM tables, and KaTeX. The **Comment display** setting opens a saved comment in the modal dialog or a compact, scrollable popover with Edit, confirmed Delete, and a configurable length limit. Comment and status surfaces can be resized from the bottom-right grip, and the sizes persist locally; the comment editor textarea grows and shrinks with its dialog.
- **Archive-aware folders** — hide and dim Workspaces whose own Sessions are archived, while keeping pinned rows visible.
- **DOM-injected row widgets** — status, tag/comment controls, pins, and hover actions render through React portals into contracted containers injected into shipped Workspace rows; the hover card gains status lines and rows get folder/title colour, archive hide/dim, and pinned-first CSS order.
- **One canonical Workspace preview** — every feature row, nested setting, status-details control, palette editor, and tag editor includes a compact live preview over one synthetic fixture. Workspace cards render the same canonical preview as the Interactive preview tab with shared row widgets, production DOM hooks, and the stock 32px row / 14px title / 36px header geometry; status previews render the production status tree; the larger tab adds row menus, overlays, and demo-only toolbar controls.

## Requirements

- **DSH 0.3.0-rc.2** (`engines.dsh: ^0.3.0-rc.2`).
- Node.js 22+ and npm for local development and building from source.

The main branch targets stock DSH 0.3.0-rc.2 and needs no fork or extra slot declarations. The plugin watches the shipped Workspace row grammar (`[role="tree"]`, Workspace rows with a direct `rowActions` child inside `groupSection`) and fails closed while that surface is absent; **Settings → Workspace view tools** reports `Workspace rows: waiting for the sidebar` or `Workspace rows: not available; features are off.`

> The experimental slot-based variant for DSH builds exposing Workspace-row child slots is kept on the `workspace-row-slots` branch. It is not needed for stock DSH.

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

- **Contracted DOM surface** — `DomRowSurface` is the only module that injects row containers: `span[data-wvt-resting]` between the title and native action strip, and `span[data-wvt-actions]` inside the native `rowActions` strip. React portals render the internal feature slots into those containers; the same adapter applies `data-wvt-*` presentation hooks, archive hide/dim, and CSS `order`. `WorkspaceHoverStatus` appends status lines to the open native hover card and resolves the card by its CSS anchor name.
- **One visual kit** — `src/client/ui/workspace/row-widgets.tsx` holds the shared presentational status, tag, comment, pin indicator, and pin action widgets. Feature modules only register behavior and menus; `DomRowSurface` (and the slot branch) render the same widgets as the preview. `WorkspacePreview` is the single Workspace row/tree shell; it speaks the production DOM contract (`data-wvt-row`, colour attributes, `.wvt-resting`, `.wvt-actions`, widget classes), uses the standard DSH sidebar fill with the standard translucent material backdrop blur, and reads `WORKSPACE_VIEW_METRICS` (32px rows, 14px/20px titles, 16×20px leading slot, 36px header, 28px header buttons). `PreviewFrame` owns the compact/full viewport; `preview-model.ts` owns the one synthetic fixture and local-only preview transitions, and `preview-scenarios.ts` declares each card's fixture slice and feature variation.
- **Public shell slots** — only the stock `settings.section`, `settings.section.icon`, and `shell.overlay` slots are used (the last owns the plugin stylesheet and popovers). No native Workspace-row slots are required.
- **Fail-closed contract gate** — features activate only when settings, a tree snapshot, and an active decoration mode are present; the DOM surface waits for the shipped tree and rows, then verifies the row contract and reports failures instead of decorating unknown markup.
- **No fork or monkey patch** — the plugin does not shadow the sidebar, fork DSH, or patch shipped modules. All cleanup removes injected nodes, hooks, observers, portals, styles, and listeners on suspension or disposal.
- **View-mode and tree reactivity** — the plugin watches the shipped `dsh.workspace.view.<version>` key for same-tab changes and reattaches its DOM surface after the sidebar replaces its tree, so switching between tree, list, and flat views updates decorations without a reload.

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

- The plugin targets stock DSH 0.3.0-rc.2 and depends on its shipped Workspace row DOM grammar; a future markup change makes the contract probe fail closed until the selectors are updated. Preview geometry mirrors the shipped sidebar through `WORKSPACE_VIEW_METRICS`; update it when the supported DSH row geometry changes and rerun `npm run probe:preview`.
- Folder/title colour, archive hide/dim, pinned-first order, and injected row widgets all depend on the contracted row anchors (`projectRow`, direct `rowActions`, `groupSection`, `hoverContent`).
- Flat view has no Workspace rows and is an explicit non-goal.
- DSH 0.3 has no per-Workspace archive API; native **Archive all sessions** remains the only workspace-level archive action.
- Session pins remain the shipped DSH feature; this plugin pins Workspace folders only.

## License

MIT. See [LICENSE](LICENSE).
