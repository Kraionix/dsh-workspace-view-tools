# Stock atom manifest

Sources are read from the running DSH installation
(`@deepseek-ai/dsh-client-ui-primitives` 0.3.0-rc.2,
`@deepseek-ai/dsh-client-ui-workspace` 0.3.0-rc.2). The plugin must not
import those packages at runtime, so the atoms are reproduced here.

| Atom | Source | Deviation |
|---|---|---|
| Pin glyph | `dsh-client-ui-primitives/src/client/icons/artwork.ts:120-121` (`pin-outline`, `pin-fill`) | Paths are copied verbatim into an inline 14 px SVG; the document sprite is not used. |
| State dot | `dsh-client-ui-primitives/src/client/StateDot.tsx`, `StateDot.module.css` | The DOM and every selector are reproduced with a `wvt-` class prefix: 10 px slot with a 6 px core, and the 14 px ongoing loader (track, rotor, two clipped breathing half-arcs, 1.5 s keyframes, forced-colors and reduced-motion rules). The `step` appearance is not needed. |
| Loader clock | `dsh-client-ui-primitives/src/client/ongoingLoaderClock.ts` (231 lines), `useOngoingLoaderClock.ts` (18 lines) | Copied verbatim; only the explanatory path header was added to the hook. It writes `--dsh-state-dot-phase` and toggles `data-state-dot-restart`, so every loader stays phase-aligned. |
| Tooltip | `dsh-client-ui-primitives/src/client/Tooltip.tsx` and helpers | Reimplemented: 500 ms delay, bottom placement aligned to the rendered child's end, Escape and pointer dismissal, `role="tooltip"`. The wrapper uses `display: contents`, so the position is measured from its first element child. |
| Button | `dsh-client-ui-primitives/src/client/Button.tsx`, `Button.module.css` | Reproduced markup: md 36 px / sm 28 px, ghost, outline (inset stroke), primary; a danger variant adds the error-text outline for Delete. The `toolbar` variant is not needed. |
| Switch | `dsh-client-ui-primitives/src/client/Switch.tsx`, `Switch.module.css` | Copied verbatim apart from the class prefix and a local class join: 36x20 capsule, `corner-shape: round`, 16 px thumb, `aria-describedby`, className forwarding, disabled opacity .5, and the shipped focus-ring tokens. |
| Modal / settings cards | `dsh-client-ui-primitives/src/client/Modal.module.css`, `dsh-client-ui-settings-general/src/client/GeneralSection.module.css`, `SettingsRoot.module.css` | Geometry, radii, elevation, and `--dsw-alias-settings-card-*` tokens are imitated for the shared DialogShell, the tag dialog, and the settings section. The section relies on the shell's options column for scroll and padding. No DSH component is imported. |
| Settings controls (text) | `dsh-client-ui-primitives/src/client/Input.module.css` | Tier 2: 28 px field, layer-1 fill, `.5px` border, focus border in the business colour. |
| Settings selector | `dsh-client-ui-permission-presets/src/client/PermissionRow.tsx`, `PermissionRow.module.css` | Reproduced the 36 px pill trigger: 14 px/22 px label, 12 px gap, 14 px side padding, `--dsw-alias-bg-module-platform` fill, `--dsw-radius-md`, hover fill, and a 16 px chevron. The menu reuses the plugin's shared `MenuCard` and `MenuCheckGlyph`; no DSH primitive is imported. |

No file in this directory may be edited without recording the change here and
re-checking it against the supported release, DSH 0.3.0-rc.2.
