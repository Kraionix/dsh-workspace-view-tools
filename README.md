# Workspace view tools

Read-only Workspace sidebar enhancements for **DeepSeek Harness (DSH) 0.3.0-rc.2**.

Workspace view tools adds pins, folder colours, emoji tags, local notes, status rollups, archive-aware visibility, and live settings previews to the DSH Workspace list. It never changes Workspace or Session data, archive state, or titles.

![Workspace view tools — Interactive preview tab](docs/assets/interactive-preview.png)

*The Interactive preview tab: a scrollable synthetic Workspace tree for trying every feature without touching real data.*

## Highlights

- **Status at rest** — the native Workspace status rollup, including running subagents, with a details tree and hover summary.
- **Pins** — local Workspace pins, a static resting indicator, a hover action, and pinned-first ordering (per sibling group in tree view, global in list view).
- **Folder colours** — seven editable light/dark colour pairs for the folder glyph and/or Workspace title.
- **Tags and comments** — one configurable emoji tag and one local note per Workspace; comments render safe Markdown, GFM tables, and KaTeX.
- **Archive-aware folders** — hide and dim Workspaces whose own Sessions are archived, while keeping pinned rows visible.
- **DOM-injected row widgets** — status, tag/comment controls, pins, and hover actions render through React portals into contracted containers injected into shipped Workspace rows; the hover card gains status lines and rows get folder/title colour, archive hide/dim, and pinned-first CSS order.
- **Live previews** — every feature row and editor includes an HTML/CSS/inline-SVG preview of a synthetic Workspace fragment, plus a larger Interactive preview tab.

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

- **Contracted DOM surface** — `DomRowSurface` is the only module that injects row containers: `span[data-wvt-resting]` between the title and native action strip, and `span[data-wvt-actions]` inside the native `rowActions` strip. React portals render the internal feature slots into those containers; the same adapter applies `data-wvt-*` presentation hooks, archive hide/dim, and CSS `order`. `WorkspaceHoverStatus` appends status lines to the open native hover card and resolves the card by its CSS anchor name.
- **Public shell slots** — only the stock `settings.section`, `settings.section.icon`, and `shell.overlay` slots are used (the last owns the plugin stylesheet and popovers). No native Workspace-row slots are required.
- **Fail-closed contract gate** — features activate only when settings, a tree snapshot, and an active decoration mode are present; the DOM surface waits for the shipped tree and rows, then verifies the row contract and reports failures instead of decorating unknown markup.
- **No fork or monkey patch** — the plugin does not shadow the sidebar, fork DSH, or patch shipped modules. All cleanup removes injected nodes, hooks, observers, portals, styles, and listeners on suspension or disposal.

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
npm test              # 46 domain/application tests + 23 jsdom adapter tests
npm run build         # dist/index.js and dist/client.js
node scripts/smoke-dist.mjs
npm run check         # typecheck + tests + build
node scripts/probe-surface.mjs   # optional live DSH Web probe
```

The live probe is read-only and expects CDP at `http://127.0.0.1:9222` and the DSH Web app at `http://127.0.0.1:3079`; override with `DSH_CDP_URL` and `DSH_APP_URL`. It prints JSON assertions and captures no screenshots.

See [AGENTS.md](AGENTS.md) for contributor and coding-agent instructions, and [docs/BEHAVIOR.md](docs/BEHAVIOR.md) for the full behavior and DOM contract.

## Limitations

- The plugin targets stock DSH 0.3.0-rc.2 and depends on its shipped Workspace row DOM grammar; a future markup change makes the contract probe fail closed until the selectors are updated.
- Folder/title colour, archive hide/dim, pinned-first order, and injected row widgets all depend on the contracted row anchors (`projectRow`, direct `rowActions`, `groupSection`, `hoverContent`).
- Flat view has no Workspace rows and is an explicit non-goal.
- DSH 0.3 has no per-Workspace archive API; native **Archive all sessions** remains the only workspace-level archive action.
- Session pins remain the shipped DSH feature; this plugin pins Workspace folders only.

## License

MIT. See [LICENSE](LICENSE).
