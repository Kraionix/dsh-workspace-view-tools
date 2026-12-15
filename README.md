# Workspace view tools

Read-only Workspace sidebar enhancements for **DeepSeek Harness (DSH) 0.3.0-rc.2**.

> This branch keeps the native Workspace-row slot variant. It requires a DSH build that exposes the three Workspace-row child slots (fork branch `feat/workspace-row-slots`). The `main` branch uses contracted DOM injection and works on stock DSH 0.3.0-rc.2 without a fork.

Workspace view tools adds pins, folder colours, emoji tags, local notes, status rollups, archive-aware visibility, and live settings previews to the DSH Workspace list. It never changes Workspace or Session data, archive state, or titles.

![Workspace view tools — Interactive preview tab](docs/assets/interactive-preview.png)

*The Interactive preview tab: a scrollable synthetic Workspace tree for trying every feature without touching real data.*

## Highlights

- **Status at rest** — the native Workspace status rollup, including running subagents, with a details tree and hover summary.
- **Pins** — local Workspace pins, a static resting indicator, a hover action, and pinned-first ordering (per sibling group in tree view, global in list view).
- **Folder colours** — seven editable light/dark colour pairs for the folder glyph and/or Workspace title.
- **Tags and comments** — one configurable emoji tag and one local note per Workspace; comments render safe Markdown, GFM tables, and KaTeX.
- **Archive-aware folders** — hide and dim Workspaces whose own Sessions are archived, while keeping pinned rows visible.
- **Native-slot integration** — in-row widgets use the three native Workspace-row child slots; a narrow DOM enhancer handles only folder/title colour, archive hide/dim, and pinned-first CSS order.
- **Live previews** — every feature row and editor includes an HTML/CSS/inline-SVG preview of a synthetic Workspace fragment, plus a larger Interactive preview tab.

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

The Settings tab keeps the feature switches, nested sub-settings, palette editor, tag editor, and Save/Discard bar. Every feature row, nested switch, palette editor, and tag editor includes a live preview card of a synthetic Workspace fragment with one to three placeholder Session rows. Previews use inline HTML, CSS, and SVG only; they follow the draft settings and theme, mute when their feature is off, and never read real Workspace data.

![Settings tab with live preview cards](docs/assets/settings-cards.png)

*The Settings tab shows live previews for each feature and editor; the screenshot uses only synthetic data.*

- **Folder indicators** — `Root workspace indicator` and `Subagent activity`.
- **Folder colours** — `Colour folder glyph` and `Colour Workspace title`.
- **Comments** — `Render Markdown`.
- **Archive-aware folders** — top-level switch.
- **Folder colours** and **Tags** stay separate collapsible editor cards and grey out when their feature is off.

### Interactive preview tab

The **Interactive preview** tab renders a larger, scrollable synthetic Workspace tree with eight Workspaces and eleven Sessions. It reuses the production projection logic over local component state, so you can click through pins, status details, Session status cycling, folder colours, tags, comments, subagent activity, and archive state while editing the palette or tags in the draft.

- **Disable all features** turns every plugin feature off for the preview snippet only; it does not change your settings or saved preferences.
- **Hide archived / Show archived** toggles archive-aware hiding and dimming.
- **Reset demo** restores the synthetic fixture.

## Architecture

![Workspace view tools architecture](docs/assets/architecture.svg)

- **Native slots** — status, tag/comment/pin widgets, hover actions, and hover details register through the three Workspace-row slots and `shell.overlay`; the stylesheet and popovers live in the overlay layer.
- **Narrow DOM enhancer** — `DomRowSurface` only selects `[data-row-key^="workspace:"][role="treeitem"]` and `[class*="groupSection"]` and applies contracted presentation hooks (`data-wvt-*`, `wvt-hidden`, `wvt-dim`, CSS `order`). It clears all hooks on suspension or disposal.
- **Fail-closed contract gate** — features activate only when settings, a tree snapshot, all three native row slots, and an active decoration mode are present.
- **No fork or monkey patch** — the plugin does not shadow the sidebar, fork DSH, or patch shipped modules.

## Privacy and local data

Workspace view tools is read-only toward DSH data:

- No Host-side persistence of Workspace, Session, archive, or title data.
- Pins, colours, tags, and notes live only in browser `localStorage` under `dsh.workspace.pins.v1`, `dsh.workspace.colors.v1`, `dsh.workspace.tags.v1`, and `dsh.workspace.notes.v1`.
- The newest `dsh.workspace.view.<version>` key is read for the current view mode and never written.
- Settings previews and the Interactive preview tab use synthetic fixtures only; screenshots in this README contain no real Workspace data.
- Comment Markdown never injects raw HTML, never fetches remote images, and allows only `http`, `https`, and `mailto` links.

## Development

All commands run from the repository root:

```sh
npm install
npm run typecheck
npm test              # 46 domain/application tests + 17 jsdom adapter tests
npm run build         # dist/index.js and dist/client.js
node scripts/smoke-dist.mjs
npm run check         # typecheck + tests + build
node scripts/probe-surface.mjs   # optional live DSH Web probe
```

The live probe is read-only and expects CDP at `http://127.0.0.1:9222` and the DSH Web app at `http://127.0.0.1:3079`; override with `DSH_CDP_URL` and `DSH_APP_URL`. It prints JSON assertions and captures no screenshots.

See [AGENTS.md](AGENTS.md) for contributor and coding-agent instructions, and [docs/BEHAVIOR.md](docs/BEHAVIOR.md) for the full behavior and slot contract.

## Limitations

- The plugin requires a DSH build exposing the three Workspace-row slots; a stock DSH 0.3.0-rc.2 release without them leaves decorations off.
- Folder/title colour, archive hide/dim, and pinned-first order depend on the contracted row anchors; markup changes degrade only those effects while native slots keep status, actions, and hover content working.
- Flat view has no Workspace rows and is an explicit non-goal.
- DSH 0.3 has no per-Workspace archive API; native **Archive all sessions** remains the only workspace-level archive action.
- Session pins remain the shipped DSH feature; this plugin pins Workspace folders only.

## License

MIT. See [LICENSE](LICENSE).
