# Workspace view tools

Read-only enhancements for the shipped Workspace list, version 0.1.2 on DSH
0.3.0-rc.2. The plugin never changes Workspace or Session data, archive state,
or titles. Settings live in Host Config; pins, colours, tags, and comments live
in the browser's existing local-storage keys.

## Features

- **DOM-injected row widgets.** `DomRowSurface` injects two containers per
  Workspace row: `span[data-wvt-resting]` between the title and native action
  strip, and `span[data-wvt-actions]` inside the direct native `rowActions`
  child. A plugin React root on `body` (`div[data-wvt-root]`) portals the
  internal feature slots into those containers. `WorkspaceHoverStatus` appends
  `.wvt-hover-status` to the open native hover card's `.hoverContent`, matching
  the card to its row by CSS anchor name. The stock `shell.overlay` slot owns
  the plugin stylesheet and popovers.
- **Status at rest.** The resting container shows the shipped status indicator. A
  pinned Workspace also shows the static pin indicator. Running parents and idle
  parents with running direct subagents use the shipped loader; waiting, failed,
  and unread states use the shipped solid dot. `Root workspace indicator`
  suppresses path roots in tree view only; the control is disabled with a hint
  in Workspace-list view.
- **Subagent activity.** The rollup reads the native
  `projectionsBySession[parent].values.subagentCatalog` and the native status map.
  Precedence is pending, failed/unread, running parent, running subagent, idle.
  The native hover card and status details show a `N subagents running`
  secondary line. The `Subagent activity` switch drops both the state
  contribution and the count; a running parent still counts.
- **Resting controls and hover pin.** The resting container renders status, the tag
  button when the Workspace has a tag, the comment button when it has a note,
  and the static pin at rest; tag and comment remain clickable without hovering
  the row. Native context menu and New Session precede the injected action
  container, which carries the pin button. The resting pin indicator is hidden by CSS while the
  row is hovered or its native menu is open to avoid a duplicate pin affordance.
- **Pins.** Local pin state, the static indicator, the hover action, and the
  context-menu action remain. Pinned rows lead siblings in tree view and lead
  globally in Workspace-list view; unpinned rows keep Host order.
- **Archive-aware folders.** `featureArchiveHiding` hides and dims Workspaces
  whose own Sessions are archived under the native archive filter. In tree view
  a hidden ancestor is restored while an active descendant exists. Pinned rows
  stay visible and dim when archived. Archive data is only projected from
  `archivedSessionIds`; no archive state is mutated.
- **Folder colours.** Editable light/dark pairs with `folderColorGlyph` and
  `folderColorTitle` sub-settings recolour the native folder glyph and/or
  Workspace title. The palette picker has an SV square, hue slider, hex input,
  presets, and Light/Dark tabs.
- **Tags.** One configurable emoji tag per Workspace. The tag control is in the
  resting container only when the Workspace has a tag; the compact menu has
  No tag, every configured tag, a selected check, and immediate apply. The
  `No tag` row uses the primary tag glyph, the same as the context submenu.
- **Comments.** One local note per Workspace (2000 characters). The comment
  control appears in the resting container only when the note exists and opens
  the configured **Comment display** mode. `dialog` shows the 720 px document
  modal; `popover` shows a compact, height-bounded view-only card anchored to
  the row control with internal scrolling for long Markdown, plus **Edit** and
  **Delete** actions. Edit always opens the modal editor directly in edit mode.
  Both read views render safe Markdown: raw HTML is literal, images are not
  fetched, only http/https/mailto links become anchors, and GFM tables plus
  KaTeX math render. The row menu item is **Comment…** without a note and
  **Open comment…** with one; it always opens the comment view, never the editor.
- **DOM surface contract and cleanup.** `DomRowSurface` selects only
  `[role="tree"]`, `[data-row-key^="workspace:"][role="treeitem"]`, the
  direct `[class*="rowActions"]` child, `[class*="groupSection"]`, and the
  hover card's `[class*="hoverContent"]` and `span[style*="anchor-name"]`. It
  applies `data-wvt-row`, `data-wvt-color`, `data-wvt-color-glyph`,
  `data-wvt-color-title`, `wvt-hidden`, `wvt-dim`, and CSS `order` on row
  sections, re-applies after React mutations through a tree observer and one
  coalesced animation frame, and clears injected containers, the root host,
  hooks, observers, hover blocks, and pending frames on suspension or disposal.
  There is no shadow sidebar or fork.
- **One canonical Workspace visual kit.** Shared presentational row widgets in
  `src/client/ui/workspace/row-widgets.tsx` render status, tag, comment, resting pin
  indicator, and hover pin action. Feature modules register behavior, menus, and
  actions but do not duplicate widget markup; production hosts and previews render
  the same components. `WorkspacePreview` is the single synthetic row/tree shell:
  its rows carry `data-wvt-row`, the same colour attributes, `.wvt-resting` /
  `.wvt-actions` containers, and widget classes as production, and its geometry
  comes from `WORKSPACE_VIEW_METRICS` (32px rows, 14px/20px titles, 16×20px
  leading slot, 36px header with 28px buttons, normal-case `Workspaces` label).
  Comment read views share one `CommentCard` presentation for the production
  popover and preview cards. `PreviewFrame` owns the compact card and full preview viewport treatment;
  `preview-model.ts` owns the one synthetic fixture and local-only preview
  transitions; `preview-scenarios.ts` declares each preview card as a fixture
  slice plus feature variation. The Workspace preview surface uses the standard
  DSH sidebar fill (`--dsw-specific-sidebar-fill`) with the standard
  translucent menu backdrop blur (`--dsw-menu-backdrop-filter`) and elevation;
  the resting pin indicator hides whenever row actions are shown. Shared
  overlays (tag menu, colour menu, note
  dialog, status tree, Markdown renderer) stay one implementation.

## Empty and list views

Tree view (`groupBy=workspace-tree`) nests Workspaces, aggregates status into
ancestors, and builds a nested status tree. Workspace-list view
(`groupBy=workspace`) shows every row as a flat root: own status only, a flat
status tree, and no nesting. Flat view (`groupBy=flat`) has no Workspace rows;
the plugin mounts no decorations and documents this as a non-goal. Status-tree
workspace activation calls native `uiWorkspace.openWorkspace`; Sessions use
`uiWorkspace.openSession`.

## Settings

Open **Settings -> Workspace view tools** from the Plugins row. The Features
card is collapsible like the editor cards; it starts open and is component-local.
Every feature row, nested sub-switch, palette editor, and tag editor includes a
compact live preview card rendered from the canonical Workspace preview with one
to three Session rows per card. Cards are inert viewports of the same preview
component and shared row widgets as production and the Interactive preview tab;
they follow the draft settings and theme and contain no screenshots or real
Workspace data.
The settings page has two top tabs: **Settings** and **Interactive preview**.
The preview tab renders the same canonical preview as a larger scrollable
synthetic Workspace tree with eight folders and eleven Sessions. The row menu
and row icons test pins, status details, folder colours, tags, comments, and
subagent activity; selecting a Session exposes status cycling and archive or
restore demo buttons in the footer, clicking a folder glyph or hover chevron
collapses or expands that Workspace subtree, and the palette and tag editors update the
preview from the draft settings. Demo-only controls (Disable all features, Reset
demo, Show/Hide archived, cycle status, archive/restore) stay outside the
simulated rows. **Disable all features** turns every plugin feature off for that
snippet only; **Show archived** toggles archive-aware hiding and dimming.
Under Folder indicators: `Root workspace indicator` and `Subagent activity`.
Under Folder colours: `Colour folder glyph` and `Colour Workspace title`.
Under Comments: `Comment display` (a stock-shaped dropdown with `Dialog` and
`Popover`, defaulting to `dialog`, with a live preview card for both modes) and
`Render Markdown`. `Archive-aware folders` is a top-level
feature switch. A nested control is disabled with a hint while its parent
feature is off. Root indicator is also disabled outside tree view. Folder
colours and Tags remain separate collapsible editor cards and grey out when
their feature is off. Save writes all fields with one revision fence.

## Compatibility and DOM contract

The package declares `engines.dsh: ^0.3.0-rc.2` and works on stock DSH
0.3.0-rc.2 without fork changes or native Workspace-row slots. The DOM probe
waits for the workspace tree and painted rows; a painted tree is accepted only
when every Workspace row has one direct `rowActions` child and sits inside a
`groupSection`. While waiting, the settings section remains usable and reports
`Workspace rows: waiting for the sidebar`; if a painted tree violates the
contract, features stop and the page reports `Workspace rows: not available;
features are off.` There is no force switch or allow-list, and no shadow
sidebar or monkey patch.

The plugin registers only the stock `settings.section`, `settings.section.icon`,
and `shell.overlay` slots; the stylesheet and popovers render in the overlay
layer. `scripts/probe-surface.mjs` is a read-only live check for injected row
containers and widgets, the stylesheet host, row presentation hooks, hover
lines, and the absence of stale legacy hooks.
`scripts/probe-preview.mjs` opens **Settings → Workspace view tools** and checks
the canonical preview geometry against the live sidebar (row/title/leading-slot
dimensions, padding, gap, header label and buttons, widget sizes) in both the
compact and full preview variants. `scripts/capture-docs.mjs` regenerates the
documentation images from the live app's synthetic preview only, including a
light/dark pass and restoring the original theme.

## Local data

The four 2.2.0 keys keep their shape: `dsh.workspace.pins.v1`,
`dsh.workspace.colors.v1`, `dsh.workspace.tags.v1`, and
`dsh.workspace.notes.v1`. The plugin reads the newest
`dsh.workspace.view.<version>` key for the group mode and never writes it.
When a running Host schema predates `commentDisplay`, the client caches that
mode in `dsh.workspace.commentDisplay.v1` and omits the field from Host writes
until the schema exposes it.

## Limitations

- The plugin depends on the stock DSH 0.3.0-rc.2 Workspace row DOM grammar; a
  markup change makes the contract probe fail closed.
- Folder/title colour, archive hide/dim, CSS ordering, and injected row widgets
  depend on the contracted row anchors; markup changes degrade or disable
  those effects.
- Flat view intentionally has no Workspace decorations.
- DSH 0.3 has no per-Workspace archive state or API; `Archive all sessions`
  remains the only workspace-level archive operation.
- Workspace pins are plugin-local; Session pins remain the shipped feature.
- The settings editor open state is component-local and not persisted.
