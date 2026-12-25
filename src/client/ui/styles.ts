/** Styles for plugin-owned widgets plus the narrow row-presentation hooks. */

import type { PaletteEntry } from '../../shared/types.ts'

export const ATTR_ROW = 'data-wvt-row'
export const ATTR_COLOR = 'data-wvt-color'
export const ATTR_COLOR_GLYPH = 'data-wvt-color-glyph'
export const ATTR_COLOR_TITLE = 'data-wvt-color-title'
export const ATTR_RESTING = 'data-wvt-resting'
export const ATTR_ACTIONS = 'data-wvt-actions'
export const ATTR_ICON = 'data-wvt-icon'
export const ATTR_LEADING = 'data-wvt-leading'
export const ATTR_ICON_COLOR = 'data-wvt-icon-color'
export const CLASS_HIDDEN = 'wvt-hidden'
export const CLASS_DIM = 'wvt-dim'
export const CLASS_ORDER = 'wvt-order'

/** Palette-specific colour variables and row accent selectors. */
export function paletteCss(palette: readonly PaletteEntry[]): string {
  if (palette.length === 0) return ''
  const light = palette.map(entry => `  --wvt-color-${entry.id}: ${entry.light};`).join('\n')
  const dark = palette.map(entry => `  --wvt-color-${entry.id}: ${entry.dark};`).join('\n')
  const rules = palette
    .map(entry => `[data-row-key^="workspace:"][${ATTR_COLOR}="${entry.id}"] { --wvt-accent: var(--wvt-color-${entry.id}); }`)
    .join('\n')
  // DSH resolves the active scheme onto body[data-ds-dark-theme] for light,
  // dark, and system preferences (data-ds-theme-source is "system" while the
  // preference is system), so the dark palette keys off the resolved body
  // attribute instead of the preference attribute or a media query.
  return `:root {\n${light}\n}\nbody[data-ds-dark-theme] {\n${dark}\n}\n${rules}\n`
}

export const BASE_CSS = `
[data-row-key^="workspace:"].${CLASS_HIDDEN},
.${CLASS_HIDDEN} { display: none !important; }

[data-row-key^="workspace:"].${CLASS_DIM} {
  opacity: 0.55;
  filter: saturate(0.55);
}
[data-row-key^="workspace:"].${CLASS_DIM} > span { color: inherit !important; }
[data-row-key^="workspace:"].${CLASS_DIM} [data-wvt-slot] { opacity: 0.7; }

[data-row-key^="workspace:"][${ATTR_COLOR}][${ATTR_COLOR_GLYPH}] > [class*="folder"],
[data-row-key^="workspace:"][${ATTR_COLOR}][${ATTR_COLOR_TITLE}] [class*="projectText"] > [class*="title"] {
  color: var(--wvt-accent);
}
[data-row-key^="workspace:"][${ATTR_COLOR}][${ATTR_COLOR_GLYPH}] > [class*="folder"] svg { color: var(--wvt-accent); }
[data-row-key^="workspace:"][${ATTR_ICON}] > [class*="folder"] > svg { display: none; }
[data-row-key^="workspace:"][${ATTR_COLOR}][${ATTR_ICON_COLOR}] > [class*="folder"] > [${ATTR_LEADING}] svg { color: var(--wvt-accent); }
.wvt-leading { display: inline-flex; align-items: center; justify-content: center; color: inherit; }
.wvt-leading svg { display: block; }

.${CLASS_ORDER} { display: flex; flex-direction: column; }

.wvt-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
}
.wvt-resting {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  min-width: 0;
}
[data-wvt-hover-status] { display: contents; }
[data-wvt-slot] { display: inline-flex; align-items: center; }

.wvt-icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  margin: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
.wvt-icon-button:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-fill-l2, transparent); }
.wvt-icon-button:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }

/* A pinned folder shows the filled pin at rest; hovering the row removes the
   static slot from layout and reveals the hover-strip button, exactly like a
   Session. display: none is deliberate: visibility would keep the 14px slot
   and both flex gaps, leaving a blank cell beside the comment. */
[data-wvt-slot="pinIndicator"] {
  flex: none;
  justify-content: center;
  width: 16px;
  height: 20px;
  color: var(--dsw-alias-label-caption);
}
[data-row-key^="workspace:"]:not(.wvt-wp-row):hover [data-wvt-slot="pinIndicator"],
[data-row-key^="workspace:"]:not(.wvt-wp-row)[class*="menuOpen"] [data-wvt-slot="pinIndicator"],
.wvt-wp-row.wvt-wp-has-actions:hover [data-wvt-slot="pinIndicator"],
.wvt-wp-row.is-selected [data-wvt-slot="pinIndicator"],
.wvt-wp-row.is-menu-open [data-wvt-slot="pinIndicator"] { display: none; }
.wvt-pin-action { width: 24px; height: 24px; margin: -4px; border-radius: 6px; }

.wvt-status {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  color: var(--dsw-alias-label-tertiary);
}
.wvt-status[data-state="done"] { color: var(--dsw-alias-state-success-primary); }
.wvt-status[data-state="warning"] { color: var(--dsw-alias-state-warn-primary); }
.wvt-status[data-state="error"] { color: var(--dsw-alias-state-error-primary); }

/* Stock solid dot: a 10px layout slot painting one 6px currentColor core. */
.wvt-state-dot {
  position: relative;
  display: inline-block;
  flex: none;
}
.wvt-state-dot::after {
  content: '';
  position: absolute;
  inset: 20%;
  border-radius: 50%;
  background: currentColor;
}
.wvt-state-dot[data-state="done"] { color: var(--dsw-alias-state-success-primary); }
.wvt-state-dot[data-state="warning"] { color: var(--dsw-alias-state-warn-primary); }
.wvt-state-dot[data-state="error"] { color: var(--dsw-alias-state-error-primary); }
.wvt-state-dot[data-state="idle"] { color: var(--dsw-alias-state-idle-primary); }

/* The shipped ongoing loader, reproduced from
   dsh-client-ui-primitives/src/client/StateDot.module.css. The phase lives in
   --dsh-state-dot-phase, written by the copied OngoingLoaderClock. */
:where(.wvt-spinner) { position: relative; }
.wvt-spinner {
  display: inline-block;
  flex: none;
  color: var(--dsw-alias-label-tertiary);
}
.wvt-spinner-track,
.wvt-spinner-arc {
  position: absolute;
  box-sizing: border-box;
  border: var(--dsh-state-dot-stroke) solid currentColor;
  border-radius: 50%;
}
.wvt-spinner-track {
  inset: var(--dsh-state-dot-inset);
  opacity: 0.25;
}
.wvt-spinner-rotor {
  position: absolute;
  inset: 0;
  animation: wvt-state-dot-rotate 1.5s linear infinite;
  animation-delay: var(--dsh-state-dot-phase, 0ms);
  will-change: transform;
}
.wvt-spinner-clip {
  position: absolute;
  top: 0;
  width: 50%;
  height: 100%;
  overflow: hidden;
}
.wvt-spinner-clip[data-side='left'] { left: 0; }
.wvt-spinner-clip[data-side='right'] { right: 0; }
.wvt-spinner-arc {
  top: var(--dsh-state-dot-inset);
  width: calc(200% - 2 * var(--dsh-state-dot-inset));
  height: calc(100% - 2 * var(--dsh-state-dot-inset));
  forced-color-adjust: none;
  will-change: transform;
}
.wvt-spinner-clip[data-side='left'] .wvt-spinner-arc {
  left: var(--dsh-state-dot-inset);
  border-color: currentColor transparent transparent currentColor;
  transform: rotate(81deg);
  animation: wvt-state-dot-breathe-left 1.5s ease-in-out infinite;
  animation-delay: var(--dsh-state-dot-phase, 0ms);
}
.wvt-spinner-clip[data-side='right'] .wvt-spinner-arc {
  right: var(--dsh-state-dot-inset);
  border-color: currentColor currentColor transparent transparent;
  transform: rotate(-81deg);
  animation: wvt-state-dot-breathe-right 1.5s ease-in-out infinite;
  animation-delay: var(--dsh-state-dot-phase, 0ms);
}
.wvt-spinner[data-state-dot-restart] .wvt-spinner-rotor,
.wvt-spinner[data-state-dot-restart] .wvt-spinner-arc {
  animation-name: none;
}
@media (forced-colors: active) {
  .wvt-spinner-clip[data-side='left'] .wvt-spinner-arc {
    border-color: CanvasText transparent transparent CanvasText;
  }
  .wvt-spinner-clip[data-side='right'] .wvt-spinner-arc {
    border-color: CanvasText CanvasText transparent transparent;
  }
}
@keyframes wvt-state-dot-rotate { to { transform: rotate(360deg); } }
@keyframes wvt-state-dot-breathe-left {
  0%, 100% { transform: rotate(99deg); }
  50% { transform: rotate(62.5deg); }
}
@keyframes wvt-state-dot-breathe-right {
  0%, 100% { transform: rotate(-99deg); }
  50% { transform: rotate(-62.5deg); }
}
@media (prefers-reduced-motion: reduce) {
  .wvt-spinner-rotor,
  .wvt-spinner-clip[data-side='left'] .wvt-spinner-arc,
  .wvt-spinner-clip[data-side='right'] .wvt-spinner-arc {
    animation: none;
    will-change: auto;
  }
}

.wvt-tag-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.wvt-tag-action:hover { background: var(--dsw-alias-fill-l2, transparent); }
.wvt-tag-action:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }

.wvt-tooltip {
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
  width: max-content;
  max-width: min(50vw, calc(100vw - 24px));
  padding: 3px 7px;
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-tooltip-bg);
  color: var(--dsw-alias-tooltip-label);
  font-size: 13px;
  line-height: 20px;
  white-space: pre-line;
  overflow-wrap: break-word;
  pointer-events: none;
  animation: wvt-tooltip-in 150ms var(--ds-ease-in-out);
}

/* Status lines appended to the shipped Workspace HoverCard. */
.wvt-hover-status {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.wvt-hover-status-line {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  line-height: 20px;
  color: var(--dsw-alias-hovercard-label-tertiary);
}
.wvt-hover-status-label {
  min-width: 0;
  overflow-wrap: break-word;
}
@keyframes wvt-tooltip-in { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .wvt-tooltip { animation: none; } }

.wvt-popover {
  position: fixed;
  z-index: 10000;
  box-sizing: border-box;
  max-height: 60vh;
  overflow: auto;
  padding: 4px;
  border: 0;
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-2);
  background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-2));
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%));
  backdrop-filter: var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%));
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
  box-shadow: var(--dsw-elevation-prominent);
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
}

/* ---- Draggable overlays ------------------------------------------------- */
.wvt-overlay-dragging, .wvt-overlay-dragging * { cursor: grabbing !important; user-select: none !important; }
.wvt-popover [data-wvt-drag-handle], .wvt-popover[data-wvt-drag-handle],
.wvt-picker [data-wvt-drag-handle], .wvt-emoji-pop[data-wvt-drag-handle],
.wvt-modal-header[data-wvt-drag-handle] { cursor: grab; touch-action: none; user-select: none; }
.wvt-popover.is-dragging, .wvt-picker.is-dragging, .wvt-emoji-pop.is-dragging, .wvt-modal.is-dragging { user-select: none; }
.wvt-popover-title { padding: 6px 8px 2px; font-size: 13px; line-height: 20px; font-weight: 500; }
.wvt-popover-summary { padding: 0 8px 4px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; }
.wvt-comment-action { width: 18px; height: 20px; }

/* ---- Status details tree ---------------------------------------------- */
.wvt-popover-status { padding: 0; }
.wvt-tree { margin-top: 4px; padding-top: 4px; border-top: .5px solid var(--dsw-alias-border-l2); outline: none; }
.wvt-tree-row {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding-right: 8px;
  border-radius: var(--dsw-radius-md);
  cursor: pointer;
  user-select: none;
}
.wvt-tree-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.wvt-tree-row.active { background: var(--dsw-alias-interactive-bg-hover); }
.wvt-tree-row.session .wvt-tree-title { color: var(--dsw-alias-label-secondary); }
.wvt-tree-chevron {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
.wvt-tree-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; line-height: 20px; }
.wvt-tree-meta { flex: none; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.wvt-tree-idle { flex: none; width: 10px; height: 10px; }
.wvt-tree-hint { margin-top: 4px; padding: 6px 8px 4px; border-top: .5px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }

/* ---- Stock-shaped controls -------------------------------------------- */
.wvt-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: none;
  border-radius: var(--dsw-radius-md);
  cursor: pointer;
  font-family: inherit;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
  background: transparent;
  padding: 0 14px;
  height: 36px;
}
.wvt-btn:disabled { cursor: not-allowed; opacity: .4; }
.wvt-btn-sm { height: 28px; font-size: 12px; line-height: 18px; padding: 0 10px; border-radius: var(--dsw-radius-sm); }
.wvt-btn-primary { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); }
@media (hover: hover) { .wvt-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); } }
.wvt-btn-ghost:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.wvt-btn-ghost:active:not(:disabled) { background: var(--dsw-alias-interactive-bg-active); }
.wvt-btn-outline { box-shadow: inset 0 0 0 .5px var(--dsw-alias-border-l3); }
@media (hover: hover) { .wvt-btn-outline:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.wvt-btn-danger { color: var(--dsw-alias-state-error-primary); box-shadow: inset 0 0 0 .5px var(--dsw-alias-state-error-primary); }
@media (hover: hover) { .wvt-btn-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.wvt-btn-icon { display: inline-flex; width: 16px; height: 16px; align-items: center; justify-content: center; }

.wvt-select-trigger {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-module-platform);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}
@media (hover: hover) { .wvt-select-trigger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.wvt-select-trigger:disabled { cursor: default; opacity: .45; }
.wvt-select-trigger:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.wvt-select-value { white-space: nowrap; }
.wvt-select-chevron { display: inline-flex; flex: none; color: var(--dsw-alias-label-caption); transition: transform 120ms ease; }
.wvt-select-chevron.is-open { transform: rotate(180deg); }

.wvt-switch {
  box-sizing: border-box;
  position: relative;
  flex: 0 0 auto;
  width: 36px;
  height: 20px;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-border-l3);
  cursor: pointer;
}
.wvt-switch[aria-checked='true'] { background: var(--dsw-alias-brand-primary); }
.wvt-switch:disabled { cursor: default; opacity: .5; }
.wvt-switch:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.wvt-switch-thumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-label-primary-foreground);
  transition: transform 120ms ease;
}
.wvt-switch[aria-checked='false'] .wvt-switch-thumb { background: var(--dsw-alias-switch-thumb); }
.wvt-switch[aria-checked='true'] .wvt-switch-thumb { transform: translateX(16px); }

.wvt-input {
  box-sizing: border-box;
  height: 28px;
  min-width: 0;
  padding: 0 8px;
  border: .5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  outline: none;
}
.wvt-input:focus { border-color: var(--dsw-alias-state-business-primary); }
.wvt-input.invalid { border-color: var(--dsw-alias-state-error-primary); }

.wvt-iconbtn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.wvt-iconbtn:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }

/* ---- Comment dialog ---------------------------------------------------- */
.wvt-modal-root {
  position: fixed;
  inset: 0;
  z-index: 10020;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
}
.wvt-modal-mask { position: absolute; inset: var(--dsh-frame-chrome-top, 0px) 0 0; backdrop-filter: var(--dsw-mask-blur); }
.wvt-modal-mask::after { content: ''; position: absolute; inset: 0; background: var(--dsw-alias-bg-mask-1); }
.wvt-modal {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(420px, 100%);
  max-height: 100%;
  overflow: hidden;
  border-radius: var(--dsw-radius-panel);
  background: var(--dsw-alias-bg-layer-2);
  box-shadow: var(--dsw-elevation-prominent);
  animation: wvt-modal-enter 160ms var(--ds-ease-in-out);
}
@keyframes wvt-modal-enter { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .wvt-modal { animation: none; } }
.wvt-modal-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 22px 24px 0; }
.wvt-modal-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.wvt-modal-close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.wvt-modal-close:hover { background: var(--dsw-alias-interactive-bg-hover); }
.wvt-modal-body { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 0 24px; }
.wvt-comment-dialog { width: min(720px, 100%); }
.wvt-comment-dialog .wvt-modal-body { gap: 12px; }
.wvt-comment-text { max-height: min(60vh, 560px); overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary); }
.wvt-comment-read { max-height: min(60vh, 560px); overflow: auto; }
.wvt-popover-comment {
  display: flex;
  flex-direction: column;
  width: min(340px, calc(100vw - 24px));
  max-height: min(48vh, 380px);
  padding: 0;
  overflow: hidden;
}
.wvt-comment-card { display: flex; flex-direction: column; min-width: 0; min-height: 0; color: var(--dsw-alias-label-primary); }
.wvt-comment-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 10px 8px 14px; }
.wvt-comment-card-title { font-size: 13px; line-height: 20px; font-weight: 500; }
.wvt-comment-card-close {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.wvt-comment-card-close:hover { background: var(--dsw-alias-interactive-bg-hover); }
.wvt-comment-card-body { display: flex; flex-direction: column; gap: 6px; min-height: 0; overflow: auto; padding: 0 14px 12px; }
.wvt-popover-comment .wvt-comment-card-body { max-height: min(28vh, 220px); }
.wvt-comment-card-body .wvt-comment-text,
.wvt-comment-card-body .wvt-comment-read { max-height: none; overflow: visible; font-size: 13px; line-height: 20px; }
.wvt-comment-card-body .wvt-md { font-size: 13px; line-height: 20px; }
.wvt-comment-card-body .wvt-md-p { margin-bottom: 6px; }
.wvt-comment-card-foot {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px 10px 14px;
  border-top: .5px solid var(--dsw-alias-border-l2);
}
.wvt-comment-hint { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.wvt-comment-meta { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.wvt-modal-footer { display: flex; align-items: center; gap: 8px; padding: 0 24px 24px; }
.wvt-modal-spacer { flex: 1; }
.wvt-textarea {
  box-sizing: border-box;
  width: 100%;
  min-height: 300px;
  max-height: min(55vh, 520px);
  resize: vertical;
  padding: 8px 10px;
  border: .5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  outline: none;
}
.wvt-textarea:focus { border-color: var(--dsw-alias-state-business-primary); }

/* ---- Safe Markdown in the comment read view --------------------------- */
.wvt-md { font-size: 15px; line-height: 24px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
.wvt-md-p { margin: 0 0 8px; }
.wvt-md-p:last-child { margin-bottom: 0; }
.wvt-md-heading { margin: 16px 0 6px; font-weight: 600; }
.wvt-md-heading:first-child { margin-top: 0; }
.wvt-md-heading-1 { font-size: 22px; line-height: 30px; }
.wvt-md-heading-2 { font-size: 19px; line-height: 27px; }
.wvt-md-heading-3 { font-size: 17px; line-height: 25px; }
.wvt-md-heading-4 { font-size: 15px; line-height: 23px; }
.wvt-md-heading-5 { font-size: 14px; line-height: 22px; }
.wvt-md-heading-6 { font-size: 13px; line-height: 20px; }
.wvt-md-list { margin: 6px 0 8px; padding-left: 20px; }
.wvt-md-li { margin: 2px 0; }
.wvt-md-li > .wvt-md-p { margin: 0; }
.wvt-md-quote { margin: 8px 0; padding: 2px 0 2px 10px; border-left: 2px solid var(--dsw-alias-border-l3); color: var(--dsw-alias-label-secondary); }
.wvt-md-pre { margin: 8px 0; padding: 8px 10px; overflow: auto; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-1); font-size: 12px; line-height: 18px; }
.wvt-md-code { padding: 1px 4px; border-radius: 4px; background: var(--dsw-alias-bg-layer-1); font-family: ui-monospace, monospace; font-size: 12px; }
.wvt-md-pre .wvt-md-code { padding: 0; background: transparent; }
.wvt-md-hr { margin: 12px 0; border: 0; border-top: .5px solid var(--dsw-alias-border-l3); }
.wvt-md-link { color: var(--dsw-alias-state-business-primary); text-decoration: underline; }
.wvt-md-link-disabled { color: var(--dsw-alias-label-secondary); }
.wvt-md-image-alt { color: var(--dsw-alias-label-secondary); font-style: italic; }
.wvt-md-table-wrap { margin: 10px 0; max-width: 100%; overflow: auto; }
.wvt-md-table { min-width: 100%; border-collapse: collapse; font-size: 13px; line-height: 20px; }
.wvt-md-th, .wvt-md-td { padding: 6px 10px; border: .5px solid var(--dsw-alias-border-l3); text-align: left; }
.wvt-md-th { background: var(--dsw-alias-bg-layer-1); font-weight: 500; }
.wvt-md-math-block { margin: 10px 0; overflow-x: auto; }
.wvt-md-math-error { color: var(--dsw-alias-state-error-primary); font-family: ui-monospace, monospace; font-size: 12px; }

/* ---- Tag menu ---------------------------------------------------------- */
/* Match the shipped Menu card: content width, 163 px floor, 34 px rows. */
.wvt-popover-tag { width: max-content; min-width: min(163px, calc(100vw - 24px)); max-width: min(360px, calc(100vw - 24px)); }
.wvt-popover-select { width: max-content; min-width: min(176px, calc(100vw - 24px)); max-width: min(280px, calc(100vw - 24px)); }
.wvt-tag-list { display: flex; flex-direction: column; }
.wvt-tag-option { display: flex; align-items: center; gap: 6px; width: 100%; min-height: 34px; padding: 6px 8px; border: 0; border-radius: var(--dsw-radius-md); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; text-align: left; cursor: pointer; }
.wvt-tag-option:hover { background: var(--dsw-alias-interactive-bg-hover); }
.wvt-tag-option[aria-checked='true'] { background: transparent; }
.wvt-tag-option:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }
.wvt-tag-option:disabled { opacity: .45; cursor: default; }
.wvt-tag-option.is-danger { color: var(--dsw-alias-state-error-primary); }
.wvt-tag-option-icon { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; color: var(--dsw-alias-menu-icon); font-size: 14px; line-height: 1; }
.wvt-tag-option-icon svg { display: block; width: 14px; height: 14px; }
.wvt-tag-option-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wvt-tag-option-check { flex: none; width: 14px; height: 14px; color: var(--dsw-alias-label-primary); }
.wvt-tag-separator { height: .5px; margin: 3px 8px; background: var(--dsw-alias-border-l2); }

/* ---- Settings section -------------------------------------------------- */
/* The dock compensates scrollTop for its dynamic height; browser scroll anchoring would otherwise double-adjust and make rows jump under the pointer. */
.wvt-settings-page { display: flex; flex-direction: column; gap: 28px; width: 100%; min-width: 0; padding: 8px 0 96px; overflow-anchor: none; color: var(--dsw-alias-label-primary); }
.wvt-settings-title { margin: 0 0 -4px; font-size: 18px; line-height: 28px; font-weight: 500; }
.wvt-settings-lead { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
.wvt-settings-tabs { display: inline-flex; align-self: flex-start; align-items: center; gap: 4px; margin-top: -12px; padding: 4px; border: .5px solid var(--dsw-alias-border-l3); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
.wvt-settings-tab { height: 30px; padding: 0 12px; border: 0; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; line-height: 18px; font-weight: 500; cursor: pointer; }
.wvt-settings-tab:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.wvt-settings-tab[aria-selected="true"] { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); }
.wvt-settings-tab:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.wvt-tab-panel { display: flex; flex-direction: column; gap: 28px; min-width: 0; }
.wvt-card { min-width: 0; padding: 0 16px; border: .5px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-settings-card-fill); }
.wvt-card-title { margin: 0; padding-top: 16px; font-size: 13px; line-height: 22px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.wvt-card-head { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 12px 0 10px; }
.wvt-card-head .wvt-card-title { flex: none; padding: 0; }
.wvt-library-toggle { display: inline-flex; align-items: center; gap: 4px; min-width: 0; margin: 0; padding: 0; border: 0; border-radius: 8px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.wvt-library-toggle:hover .wvt-card-title { color: var(--dsw-alias-label-primary); }
.wvt-library-toggle:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.wvt-card-body { padding-bottom: 16px; }
.wvt-settings-count { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.wvt-editor-card.is-disabled .wvt-card-title, .wvt-editor-card.is-disabled .wvt-settings-count { color: var(--dsw-alias-label-tertiary); }
.wvt-editor-card.is-disabled .wvt-card-body { opacity: .45; }
.wvt-settings-row { display: flex; align-items: flex-start; gap: 12px; margin: 0 -10px; padding: 14px 10px 14px 16px; border-radius: 10px; }
.wvt-feature-row { display: flex; align-items: flex-start; margin: 0 -10px; padding: 0 0 0 16px; border-radius: 10px; }
.wvt-settings-disclosure {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin-top: -3px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
.wvt-settings-disclosure:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.wvt-settings-disclosure:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.wvt-settings-disclosure-spacer { flex: none; width: 28px; height: 28px; margin-top: -3px; }
.wvt-feature-row > .wvt-settings-disclosure, .wvt-feature-row > .wvt-settings-disclosure-spacer { margin-top: 11px; }
.wvt-feature-row > .wvt-feature-target { flex: 1 1 0; min-width: 0; display: flex; align-items: flex-start; gap: 12px; margin: 0; padding: 14px 10px 14px 12px; border-radius: 10px; }
.wvt-feature-block { min-width: 0; }
.wvt-feature-body { position: relative; display: flex; flex-direction: column; min-width: 0; margin: 0 -10px 8px; padding: 2px 10px 2px 46px; }
.wvt-feature-body::before { content: ''; position: absolute; left: 30px; top: 0; bottom: 0; width: 0; border-left: .5px solid var(--dsw-alias-border-l2); pointer-events: none; }
.wvt-feature-body.is-disabled { background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); border-radius: 8px; }
.wvt-feature-body.is-disabled > * { opacity: .55; }
.wvt-subpanel { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.wvt-subpanel .wvt-settings-row { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; align-items: start; margin: 0 -10px 0 0; padding: 10px 10px 10px 10px; border-bottom: 0; border-radius: 8px; }
.wvt-subpanel .wvt-settings-row::before { content: ''; position: absolute; left: -16px; top: 20px; width: 16px; border-top: .5px solid var(--dsw-alias-border-l2); pointer-events: none; }
.wvt-subrow .wvt-settings-label { font-size: 13px; line-height: 20px; }
.wvt-subrow .wvt-settings-desc { font-size: 12px; line-height: 18px; }
.wvt-settings-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.wvt-settings-label { font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary); }
.wvt-settings-desc { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.wvt-settings-support { display: flex; flex-direction: column; gap: 4px; padding: 16px 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.wvt-settings-support strong { color: var(--dsw-alias-label-primary); font-weight: 500; }
.wvt-settings-warn { color: var(--dsw-alias-state-warn-primary); }
.wvt-settings-error { color: var(--dsw-alias-state-error-primary); }
.wvt-settings-hint { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.wvt-palette { display: flex; flex-direction: column; }
.wvt-color-row { display: flex; flex-wrap: nowrap; align-items: center; gap: 8px; min-width: 0; padding: 10px 0; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.wvt-color-row:last-child { border-bottom: 0; }
.wvt-swatch { width: 28px; height: 28px; flex: none; padding: 0; border: .5px solid var(--dsw-alias-border-l4); border-radius: 8px; cursor: pointer; }
.wvt-color-name { flex: 1 1 0; min-width: 48px; width: auto; }
.wvt-chip { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 6px; border: .5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; white-space: nowrap; cursor: pointer; }
.wvt-chip:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.wvt-chip.active { border-color: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary); }
.wvt-chip-dot { width: 12px; height: 12px; border-radius: 50%; flex: none; }
.wvt-toolbar { display: flex; align-items: center; gap: 8px; padding: 12px 0; border-top: .5px solid var(--dsw-alias-border-l2); }
.wvt-toolbar:first-child { border-top: 0; }
.wvt-spacer { flex: 1; }
.wvt-count { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.wvt-settings-actions {
  position: sticky;
  bottom: 12px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border: .5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-bg-module-platform);
  box-shadow: 0 8px 24px rgba(0, 0, 0, .24), 0 -2px 16px rgba(0, 0, 0, .12), inset 0 0 0 .5px var(--dsw-alias-border-l2);
}
.wvt-btn-primary:disabled {
  opacity: 1;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  box-shadow: inset 0 0 0 .5px var(--dsw-alias-border-l3);
}
.wvt-notice { min-height: 16px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 16px; }
.wvt-notice.error { color: var(--dsw-alias-state-error-primary); }
.wvt-tag-row { display: flex; flex-wrap: nowrap; align-items: center; gap: 8px; min-width: 0; padding: 8px 0; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.wvt-tag-row:last-child { border-bottom: 0; }
.wvt-emoji-button { width: 32px; height: 28px; flex: none; padding: 0; border: .5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-1); font-size: 15px; line-height: 1; cursor: pointer; }
.wvt-tag-name { flex: 1 1 0; min-width: 0; width: auto; }

/* ---- Canonical Workspace preview (setting cards + Interactive preview) */
.wvt-feature-preview { grid-column: 2 / -1; min-width: 0; margin-top: 10px; }
.wvt-subrow-preview { grid-column: 1 / -1; min-width: 0; margin-top: 8px; }
.wvt-preview-frame {
  position: relative;
  box-sizing: border-box;
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 0;
  background: transparent;
}
.wvt-preview-frame.is-compact { align-items: flex-start; }
.wvt-preview-frame.is-full { padding: 0; }
.wvt-preview-frame-stage { width: min(100%, var(--wvt-wp-panel-width, 300px)); min-width: 0; }
.wvt-preview-frame.is-compact .wvt-wp-body { max-height: 112px; overflow: hidden; }
.wvt-preview-frame.is-compact.is-comment-preview .wvt-wp-body { max-height: 170px; }
.wvt-preview-frame.is-compact.is-archive-preview .wvt-wp-body { max-height: 188px; }
.wvt-preview-frame.is-full .wvt-wp-body { max-height: min(52vh, 480px); overflow-y: auto; padding-right: 2px; scrollbar-width: thin; }

.wvt-wp {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: var(--wvt-wp-row-gap, 2px);
  width: 100%;
  padding: var(--wvt-wp-panel-padding-block, 6px) var(--wvt-wp-panel-padding-inline, 8px);
  border-radius: var(--dsw-radius-lg, 14px);
  background: var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-layer-2));
  background: color-mix(in srgb, var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-layer-2)) 80%, transparent);
  -webkit-backdrop-filter: var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%));
  backdrop-filter: var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%));
  box-shadow: var(--dsw-elevation-prominent);
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: var(--wvt-wp-title-size, 14px);
  line-height: var(--wvt-wp-title-line, 20px);
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .wvt-wp { background: var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-layer-2)); }
}
.wvt-wp-header {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  height: var(--wvt-wp-header-height, 36px);
  padding-left: var(--wvt-wp-row-padding, 12px);
  margin-right: -4px;
  box-sizing: border-box;
  border-radius: var(--dsw-radius-md, 8px);
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
}
.wvt-wp-heading {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--wvt-wp-header-label-size, 14px);
  line-height: var(--wvt-wp-header-label-line, 20px);
  color: var(--dsw-alias-label-secondary);
}
.wvt-wp-head-actions { flex: none; display: inline-flex; align-items: center; gap: 4px; }
.wvt-wp-head-button { display: inline-flex; align-items: center; justify-content: center; width: var(--wvt-wp-header-button, 28px); height: var(--wvt-wp-header-button, 28px); padding: 0; border: 0; border-radius: var(--dsw-radius-sm, 6px); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; }
.wvt-wp-head-button-action { cursor: pointer; }
.wvt-wp-head-button-action:hover, .wvt-wp-head-button-action[aria-expanded="true"] { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.wvt-wp-head-button-action:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: -2px; }
.wvt-wp-head-button svg { display: block; }
.wvt-wp-body { display: flex; flex-direction: column; gap: var(--wvt-wp-group-gap, 4px); min-width: 0; }
.wvt-wp-group { display: flex; flex-direction: column; gap: var(--wvt-wp-row-gap, 2px); min-width: 0; }
.wvt-wp-row {
  display: flex;
  align-items: center;
  gap: var(--wvt-wp-label-gap, 6px);
  box-sizing: border-box;
  border-radius: var(--dsw-radius-md, 8px);
  border-inline: var(--wvt-wp-paint-inset, 3px) solid transparent;
  background-clip: padding-box;
  padding: 0 8px;
  padding-inline-start: calc(var(--wvt-wp-row-padding, 12px) - var(--wvt-wp-paint-inset, 3px) + var(--wvt-wp-indent, 0px));
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
}
.wvt-wp-project-row, .wvt-wp-session-row { height: var(--wvt-wp-row-height, 32px); }
.wvt-wp-session-row { gap: 0; }
@media (hover: hover) { .wvt-wp-row:hover { background-color: var(--dsw-alias-interactive-bg-hover); } }
.wvt-wp-row.is-selected { background-color: var(--dsw-alias-interactive-bg-hover); }
.wvt-wp-row:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: -2px; }
.wvt-wp-toggle {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--wvt-wp-leading-width, 16px);
  height: var(--wvt-wp-leading-height, 20px);
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-xs, 4px);
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.wvt-wp-toggle:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 0; }
.wvt-wp-slot { flex: none; width: var(--wvt-wp-leading-width, 16px); height: var(--wvt-wp-leading-height, 20px); display: inline-flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-tertiary); }
.wvt-wp-folder { color: var(--dsw-alias-label-secondary); }
.wvt-wp-folder.is-active { color: var(--dsw-alias-state-business-primary); }
.wvt-wp-chevron { display: none; color: var(--dsw-alias-label-caption); }
.wvt-wp-chevron svg { transform: rotate(90deg); }
.wvt-wp-project-row[aria-expanded="false"] .wvt-wp-chevron svg { transform: none; }
@media (hover: hover) {
  .wvt-wp-project-row:hover .wvt-wp-chevron { display: inline-flex; }
  .wvt-wp-project-row:hover .wvt-wp-folder { display: none; }
}
.wvt-wp-projectText { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.wvt-wp-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--wvt-wp-title-size, 14px); line-height: var(--wvt-wp-title-line, 20px); }
.wvt-wp-rowActions { flex: none; display: none; align-items: center; gap: 12px; height: 20px; }
.wvt-wp-preview-actions .wvt-wp-rowActions { display: inline-flex; }
.wvt-wp-preview-actions [data-wvt-slot="pinIndicator"] { display: none; }
@media (hover: hover) {
  .wvt-wp-row:hover .wvt-wp-rowActions,
  .wvt-wp-row.is-selected .wvt-wp-rowActions,
  .wvt-wp-row.is-menu-open .wvt-wp-rowActions { display: inline-flex; }
}
@media (hover: none) { .wvt-wp-rowActions { display: inline-flex; } }
@media (hover: none) { .wvt-wp-row.wvt-wp-has-actions [data-wvt-slot="pinIndicator"] { display: none; } }
.wvt-wp-menu-button {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: -4px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-xs, 4px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
.wvt-wp-menu-button:hover { color: var(--dsw-alias-label-primary); }
.wvt-wp-menu-button svg { display: block; width: 14px; height: 14px; }
.wvt-wp-session-slot { flex: none; width: var(--wvt-wp-leading-width, 16px); height: var(--wvt-wp-leading-height, 20px); display: inline-flex; align-items: center; justify-content: center; color: var(--dsw-alias-label-tertiary); }
.wvt-wp-session-title { flex: 1; min-width: 0; margin: 0 12px 0 var(--wvt-wp-label-gap, 6px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--wvt-wp-title-size, 14px); line-height: var(--wvt-wp-title-line, 20px); }
.wvt-wp-session-rest { flex: none; display: inline-flex; align-items: center; gap: 6px; font-size: 10px; line-height: 16px; color: var(--dsw-alias-label-tertiary); }
.wvt-wp-session-pin { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 20px; color: var(--dsw-alias-label-caption); }
.wvt-wp-session-actions { flex: none; display: none; align-items: center; gap: 12px; height: 20px; margin-left: 4px; }
.wvt-wp-session-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: -4px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-xs, 4px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}
.wvt-wp-session-icon:hover { color: var(--dsw-alias-label-primary); }
.wvt-wp-session-pin-toggle.is-active { color: var(--dsw-alias-label-primary); }
.wvt-wp-session-icon svg { display: block; width: 14px; height: 14px; }
@media (hover: hover) {
  .wvt-wp-session-row.wvt-wp-has-actions:hover .wvt-wp-session-actions,
  .wvt-wp-session-row.wvt-wp-has-actions:focus-within .wvt-wp-session-actions,
  .wvt-wp-session-row.wvt-wp-has-actions.is-menu-open .wvt-wp-session-actions { display: inline-flex; }
  .wvt-wp-session-row.wvt-wp-has-actions:hover .wvt-wp-session-rest,
  .wvt-wp-session-row.wvt-wp-has-actions:focus-within .wvt-wp-session-rest,
  .wvt-wp-session-row.wvt-wp-has-actions.is-menu-open .wvt-wp-session-rest { display: none; }
}
@media (hover: none) {
  .wvt-wp-session-row.wvt-wp-has-actions .wvt-wp-session-actions { display: inline-flex; }
  .wvt-wp-session-row.wvt-wp-has-actions .wvt-wp-session-rest { display: none; }
}
.wvt-wp-session-row.is-archived .wvt-wp-session-title { color: var(--dsw-alias-label-caption); }
.wvt-wp-comment-preview { padding: 2px 8px 6px calc(8px + var(--wvt-wp-indent, 0px) + 26px); }
.wvt-wp-comment-preview.is-dialog { display: flex; justify-content: center; padding: 6px 8px 8px; border-radius: 8px; background: var(--dsw-alias-bg-mask-1); }
.wvt-wp-comment-preview .wvt-comment-card { width: 100%; overflow: hidden; border: .5px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); box-shadow: var(--dsw-elevation-prominent); }
.wvt-wp-comment-preview.is-popover .wvt-comment-card { width: min(100%, 236px); margin-left: auto; background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-2)); }
.wvt-wp-comment-preview .wvt-comment-card-head { padding: 8px 8px 4px 10px; }
.wvt-wp-comment-preview .wvt-comment-card-body { max-height: 72px; padding: 0 10px 8px; }
.wvt-wp-comment-preview .wvt-comment-card-body .wvt-md,
.wvt-wp-comment-preview .wvt-comment-card-body .wvt-comment-text,
.wvt-wp-comment-preview .wvt-comment-card-body .wvt-comment-read { font-size: 12px; line-height: 18px; }
.wvt-wp-comment-preview .wvt-comment-card-body .wvt-md-p { margin-bottom: 0; }
.wvt-wp-comment-preview .wvt-comment-card-foot { gap: 6px; padding: 6px 8px 8px 10px; }
.wvt-wp-comment-preview .wvt-btn-sm { height: 24px; padding: 0 8px; font-size: 11px; line-height: 16px; }
/* ---- Interactive preview toolbar and footer --------------------------- */
.wvt-interactive-preview { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.wvt-preview-toolbar { display: flex; flex-direction: column; align-items: stretch; gap: 8px; }
.wvt-preview-actions { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
.wvt-view-options { display: flex; flex-direction: column; min-width: 200px; }
.wvt-view-options-label { padding: 6px 8px 4px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.wvt-preview-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.wvt-preview-disabled-hint { padding: 7px 10px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; }
.wvt-preview-footer { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.wvt-preview-chip { display: inline-flex; align-items: center; height: 24px; padding: 0 8px; border: .5px solid var(--dsw-alias-border-l3); border-radius: 999px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; line-height: 16px; cursor: pointer; }
.wvt-preview-chip:hover { background: var(--dsw-alias-interactive-bg-hover); }
.wvt-preview-chip[aria-pressed="true"] { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.wvt-preview-chip:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.wvt-preview-tip { flex: 1; min-width: 220px; color: var(--dsw-alias-label-tertiary); font-size: 10px; line-height: 14px; }
.wvt-preview-prompt-input { width: 100%; height: 36px; font-size: 14px; }

/* ---- Colour picker and emoji popover ---------------------------------- */
.wvt-picker {
  position: fixed;
  z-index: 10030;
  width: 248px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: .5px solid var(--dsw-alias-border-l4);
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-2);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
}
.wvt-picker-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.wvt-picker-title { font-size: 12px; line-height: 18px; font-weight: 500; }
.wvt-picker-tabs { display: inline-flex; padding: 2px; border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-1); }
.wvt-picker-tab { height: 22px; padding: 0 8px; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; cursor: pointer; }
.wvt-picker-tab[aria-selected='true'] { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); box-shadow: 0 0 0 .5px var(--dsw-alias-border-l4); }
.wvt-picker-sv { position: relative; height: 118px; border-radius: 8px; overflow: hidden; cursor: crosshair; touch-action: none; background: #f00; }
.wvt-picker-sv-white { position: absolute; inset: 0; background: linear-gradient(to right, #fff, rgba(255, 255, 255, 0)); }
.wvt-picker-sv-black { position: absolute; inset: 0; background: linear-gradient(to top, #000, rgba(0, 0, 0, 0)); }
.wvt-picker-knob { position: absolute; width: 12px; height: 12px; border: 2px solid #fff; border-radius: 50%; box-shadow: 0 0 0 1px rgba(0, 0, 0, .45); transform: translate(-50%, -50%); pointer-events: none; }
.wvt-picker-hue { position: relative; height: 12px; border-radius: 999px; cursor: pointer; touch-action: none; background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); }
.wvt-picker-hue-knob { position: absolute; top: 50%; width: 14px; height: 14px; border: 2px solid #fff; border-radius: 50%; box-shadow: 0 0 0 1px rgba(0, 0, 0, .45); transform: translate(-50%, -50%); pointer-events: none; }
.wvt-picker-foot { display: flex; align-items: center; gap: 8px; }
.wvt-picker-preview { display: inline-flex; align-items: center; justify-content: center; min-width: 32px; height: 28px; padding: 0 8px; border-radius: var(--dsw-radius-sm); border: .5px solid var(--dsw-alias-border-l4); font-size: 12px; font-weight: 500; }
.wvt-picker-hex { flex: 1; font-family: ui-monospace, monospace; }
.wvt-picker-presets { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
.wvt-picker-preset { width: 100%; aspect-ratio: 1; padding: 0; border: .5px solid var(--dsw-alias-border-l4); border-radius: 6px; cursor: pointer; }
.wvt-emoji-pop { position: fixed; z-index: 10030; display: grid; grid-template-columns: repeat(8, 28px); gap: 4px; padding: 8px; border: .5px solid var(--dsw-alias-border-l4); border-radius: 12px; background: var(--dsw-alias-bg-layer-2); box-shadow: var(--dsw-elevation-prominent); }
.wvt-emoji-cell { width: 28px; height: 28px; padding: 0; border: 0; border-radius: 6px; background: transparent; font-size: 16px; line-height: 1; cursor: pointer; }
.wvt-emoji-cell:hover { background: var(--dsw-alias-interactive-bg-hover); }

/* ---- Resizable overlays, status actions, confirmations ------------------ */
.wvt-popover.is-resizable { max-height: none; overflow: hidden; display: flex; flex-direction: column; }
.wvt-popover.is-resizable .wvt-tree { flex: 1 1 auto; min-height: 0; overflow: auto; }
.wvt-popover-status { display: flex; flex-direction: column; }
.wvt-popover-status .wvt-popover-title,
.wvt-popover-status .wvt-popover-summary,
.wvt-popover-status .wvt-tree-hint,
.wvt-popover-status .wvt-status-actions { flex: none; }
.wvt-popover-comment.is-resizable { max-height: none; padding: 0; }
.wvt-popover-comment .wvt-comment-card { flex: 1 1 auto; min-height: 0; }
.wvt-popover-comment .wvt-comment-card-body { flex: 1 1 auto; min-height: 0; max-height: none; }
.wvt-resize-grip {
  position: absolute;
  right: 2px;
  bottom: 2px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: nwse-resize;
  touch-action: none;
  opacity: .7;
}
.wvt-resize-grip:hover { opacity: 1; background: var(--dsw-alias-interactive-bg-hover); }
.wvt-resize-grip:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: -1px; }
.wvt-modal.is-resizable .wvt-modal-body { flex: 1 1 auto; min-height: 0; overflow: auto; }
.wvt-modal.is-resizable .wvt-textarea { max-height: none; }
.wvt-comment-dialog .wvt-modal-header,
.wvt-comment-dialog .wvt-modal-footer { flex: none; }
.wvt-comment-dialog.is-editing .wvt-modal-body {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
}
.wvt-comment-dialog.is-editing .wvt-textarea {
  flex: 1 1 0;
  height: auto;
  min-height: 120px;
  max-height: none;
  resize: none;
}
.wvt-comment-dialog.is-editing .wvt-comment-hint,
.wvt-comment-dialog.is-editing .wvt-comment-meta,
.wvt-comment-dialog.is-editing .wvt-comment-error { flex: none; }
.wvt-status-dialog .wvt-modal-body { display: flex; flex-direction: column; min-height: 0; overflow: hidden; gap: 8px; }
.wvt-status-dialog .wvt-tree { flex: 1 1 auto; min-height: 0; overflow: auto; }
.wvt-status-dialog .wvt-popover-title,
.wvt-status-dialog .wvt-popover-summary,
.wvt-status-dialog .wvt-tree-hint,
.wvt-status-dialog .wvt-status-actions { flex: none; }
.wvt-status-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding: 8px; border-top: .5px solid var(--dsw-alias-border-l2); }
.wvt-status-dialog .wvt-status-actions { padding: 8px 24px 20px; }
.wvt-status-error { color: var(--dsw-alias-state-error-primary); font-size: 11px; line-height: 16px; }
.wvt-confirm-delete { display: inline-flex; align-items: center; gap: 6px; }
.wvt-confirm-text { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.wvt-comment-error { color: var(--dsw-alias-state-error-primary); font-size: 11px; line-height: 16px; }
.wvt-comment-meta.is-error { color: var(--dsw-alias-state-error-primary); }
.wvt-number-input { width: 110px; }
.wvt-tree-row.subagent .wvt-tree-title { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.wvt-status-preview { display: flex; flex-direction: column; width: 100%; max-height: 230px; overflow: auto; scrollbar-width: thin; padding: 6px 8px; box-sizing: border-box; border: .5px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-layer-2)); }
.wvt-status-preview.is-popover { background: var(--dsw-alias-bg-layer-2); box-shadow: var(--dsw-elevation-prominent); }
.wvt-status-preview.is-dialog { border-radius: 14px; background: var(--dsw-alias-bg-layer-2); box-shadow: var(--dsw-elevation-prominent); }
.wvt-status-preview-dialog-title { padding: 6px 6px 0; font-size: 13px; line-height: 20px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.wvt-preview-frame.is-status-preview.is-popover .wvt-preview-frame-stage { width: min(100%, 300px); }
.wvt-preview-frame.is-status-preview.is-dialog .wvt-preview-frame-stage { width: min(100%, 360px); }
.wvt-status-preview .wvt-popover-title { padding-top: 0; }
.wvt-status-preview .wvt-tree { overflow: visible; }
.wvt-status-preview .wvt-tree-row { cursor: default; }
.wvt-status-preview .wvt-tree-hint { display: none; }
/* ---- Comment editor: toolbar, Markdown highlight layer, file workflow ----- */
.wvt-comment-editor { display: flex; flex-direction: column; flex: 1 1 auto; gap: 8px; min-width: 0; min-height: 0; }
.wvt-comment-editor.is-dragging { outline: 2px dashed var(--dsw-alias-state-business-primary); outline-offset: 4px; border-radius: var(--dsw-radius-sm); }
.wvt-editor-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; flex: none; padding: 6px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-2); }
.wvt-editor-toolgroup { display: inline-flex; align-items: center; gap: 2px; }
.wvt-editor-heading { height: 26px; padding: 0 6px; border: .5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; }
.wvt-editor-heading:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.wvt-editor-toolbar .wvt-btn { height: 26px; }
.wvt-editor-tool { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 26px; padding: 0; border: .5px solid transparent; border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; font-weight: 500; cursor: pointer; }
.wvt-editor-tool:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.wvt-editor-tool:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.wvt-editor-tool.is-text { padding: 0 8px; border-color: var(--dsw-alias-border-l4); }
.wvt-editor-confirm { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; flex: none; padding: 6px 10px; border: .5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-2); }
.wvt-editor-confirm-text { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-primary); }
.wvt-editor-surface { position: relative; display: flex; flex: 0 0 auto; min-height: 260px; border: .5px solid var(--dsw-alias-border-l4); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.wvt-editor-surface:focus-within { border-color: var(--dsw-alias-state-business-primary); }
.wvt-editor-surface .wvt-editor-textarea,
.wvt-editor-surface .wvt-editor-textarea:focus { position: absolute; inset: 0; width: 100%; height: 100%; min-height: 0; max-height: none; margin: 0; padding: 12px 14px; border: 0; border-radius: 0; background: transparent; resize: none; z-index: 1; font: inherit; font-size: 14px; line-height: 22px; white-space: pre-wrap; overflow-wrap: anywhere; box-sizing: border-box; }
.wvt-editor-surface.is-highlighted .wvt-editor-textarea { color: transparent; -webkit-text-fill-color: transparent; caret-color: var(--dsw-alias-label-primary); }
.wvt-editor-surface.is-highlighted .wvt-editor-textarea::selection { background: var(--dsw-alias-interactive-bg-active); color: transparent; }
.wvt-editor-surface .wvt-editor-textarea.is-composing { color: var(--dsw-alias-label-primary); -webkit-text-fill-color: currentColor; }
.wvt-comment-highlight { position: absolute; inset: 0; z-index: 0; box-sizing: border-box; margin: 0; padding: 12px 14px; overflow: hidden; pointer-events: none; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary); }
.wvt-comment-highlight code { font: inherit; }
.wvt-md-token.is-heading { color: var(--dsw-alias-state-business-primary); }
.wvt-md-token.is-list { color: var(--dsw-alias-label-primary); }
.wvt-md-token.is-quote { color: var(--dsw-alias-label-secondary); }
.wvt-md-token.is-table { color: var(--dsw-alias-state-done-primary); }
.wvt-md-token.is-fence,
.wvt-md-token.is-code { color: var(--dsw-alias-state-warn-primary); }
.wvt-md-token.is-inlineCode { color: var(--dsw-alias-state-warn-primary); }
.wvt-md-token.is-bold { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent); border-radius: 2px; }
.wvt-md-token.is-italic { color: var(--dsw-alias-state-done-primary); }
.wvt-md-token.is-link { color: var(--dsw-alias-link); text-decoration: underline; }
.wvt-editor-foot { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; flex: none; }
.wvt-editor-hints { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.wvt-editor-foot .wvt-comment-meta { flex: none; }
.wvt-comment-dialog.is-editing .wvt-comment-editor { flex: 1 1 auto; min-height: 0; }
.wvt-comment-dialog.is-editing .wvt-editor-surface { flex: 1 1 0; min-height: 120px; }
.wvt-comment-card-foot { flex-wrap: wrap; }
.wvt-comment-card > .wvt-comment-error { padding: 0 14px 8px; }
/* ---- Settings groups, focus previews, reorder lists, JSON editor ---------- */
.wvt-settings-group { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.wvt-settings-group-heading { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0 4px; font: inherit; }
.wvt-settings-group-chevron { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 22px; color: var(--dsw-alias-label-tertiary); }
.wvt-settings-group-title { font-size: 15px; line-height: 22px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.wvt-settings-group-hint { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.wvt-settings-group-body { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.wvt-settings-card { padding: 6px 16px; }
.wvt-preview-dock { position: sticky; top: 0; z-index: 4; margin: -8px 0 -6px; padding: 6px 0 8px; overflow-anchor: none; background: var(--dsw-alias-bg-layer-2); }
.wvt-preview-stage { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 8px 10px 10px; border: .5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-bg-layer-2); box-shadow: 0 8px 24px rgba(0, 0, 0, .22); }
.wvt-preview-stage-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; min-width: 0; min-height: 18px; }
.wvt-preview-stage-label { font-size: 11px; line-height: 16px; text-transform: uppercase; letter-spacing: .04em; color: var(--dsw-alias-label-tertiary); }
.wvt-preview-stage-target { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; line-height: 18px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.wvt-preview-stage-body { display: flex; align-items: center; justify-content: center; min-width: 0; }
.wvt-preview-stage-body.is-idle { align-items: center; justify-content: center; box-sizing: border-box; min-height: 56px; padding: 0 24px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; text-align: center; }
.wvt-preview-stage-body .wvt-preview-frame.is-compact .wvt-preview-frame-stage { width: min(100%, 340px); }
.wvt-preview-stage .wvt-wp { -webkit-backdrop-filter: none; backdrop-filter: none; }
.wvt-reorder-item.is-preview-target { position: relative; z-index: 0; outline: none; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); box-shadow: inset 3px 0 0 0 var(--dsw-alias-state-business-primary); }
.wvt-settings-row.is-preview-target { position: relative; z-index: 0; outline: none; border-radius: 10px; }
.wvt-settings-row.is-preview-target::after { content: ''; position: absolute; z-index: -1; inset: 0; border-radius: inherit; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); box-shadow: inset 3px 0 0 0 var(--dsw-alias-state-business-primary); pointer-events: none; }
.wvt-editor-target { min-width: 0; }
.wvt-feature-body > .wvt-editor-target { margin-top: 6px; }
.wvt-subpanel .wvt-settings-row .wvt-settings-label { font-size: 13px; line-height: 20px; }
.wvt-subpanel .wvt-settings-row .wvt-settings-desc { font-size: 12px; line-height: 18px; }
.wvt-card-divider { height: .5px; background: var(--dsw-alias-border-l2); }
.wvt-library-shell { margin-top: 4px; }
.wvt-library-shell.is-disabled .wvt-card-title, .wvt-library-shell.is-disabled .wvt-settings-count { color: var(--dsw-alias-label-tertiary); }
.wvt-library-shell.is-disabled .wvt-card-body { opacity: .45; }
.wvt-reorder-list { display: flex; flex-direction: column; }
.wvt-reorder-item { display: flex; align-items: center; gap: 4px; min-width: 0; margin: 0 -6px; padding: 4px 6px; border-radius: 8px; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.wvt-reorder-item:last-child { border-bottom: 0; }
.wvt-reorder-item.is-dragging { opacity: .45; }
.wvt-reorder-item.is-drop-target { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, transparent); }
.wvt-reorder-drag-ghost { display: flex; align-items: center; gap: 4px; box-sizing: border-box; margin: 0; padding: 6px 10px; border: .5px solid var(--dsw-alias-border-l3); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); box-shadow: var(--dsw-elevation-prominent); color: var(--dsw-alias-label-primary); opacity: .96; }
.wvt-reorder-content { flex: 1; min-width: 0; }
.wvt-reorder-content .wvt-color-row, .wvt-reorder-content .wvt-tag-row, .wvt-reorder-content .wvt-icon-row { border-bottom: 0; padding: 4px 0; }
.wvt-reorder-handle { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 28px; color: var(--dsw-alias-label-tertiary); cursor: grab; border-radius: var(--dsw-radius-sm); }
.wvt-reorder-handle:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-secondary); }
.wvt-reorder-buttons { flex: none; display: inline-flex; flex-direction: column; gap: 1px; }
.wvt-reorder-btn { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 16px; padding: 0; border: 0; border-radius: 3px; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
.wvt-reorder-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.wvt-reorder-btn:disabled { opacity: .35; cursor: default; }
.wvt-reorder-btn:focus-visible, .wvt-reorder-handle:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.wvt-icon-row { display: flex; flex-wrap: nowrap; align-items: center; gap: 8px; min-width: 0; padding: 8px 0; border-bottom: .5px solid var(--dsw-alias-border-l2); }
.wvt-icon-row:last-child { border-bottom: 0; }
.wvt-glyph-button { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border: .5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); cursor: pointer; }
.wvt-glyph-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.wvt-icon-name { flex: 1 1 0; min-width: 0; width: auto; }
.wvt-icon-picker { display: flex; flex-direction: column; padding: 8px; }
.wvt-icon-grid { display: grid; grid-template-columns: repeat(6, 32px); gap: 4px; }
.wvt-icon-cell { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border: .5px solid transparent; border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer; }
.wvt-icon-cell:hover, .wvt-icon-cell.is-selected { background: var(--dsw-alias-interactive-bg-hover); border-color: var(--dsw-alias-border-l4); }
.wvt-emoji-pop { display: flex; flex-direction: column; gap: 8px; box-sizing: border-box; max-width: calc(100vw - 24px); }
.wvt-emoji-grid { display: grid; grid-template-columns: repeat(8, 28px); gap: 4px; }
.wvt-emoji-custom { display: flex; align-items: center; gap: 6px; }
.wvt-emoji-input { flex: 1; min-width: 0; }
.wvt-tag-list { max-height: min(50vh, 320px); overflow-y: auto; }
.wvt-card-head-block { flex-direction: column; align-items: flex-start; gap: 2px; padding: 14px 0 10px; }
.wvt-card-head-block .wvt-card-title { padding: 0; font-size: 14px; line-height: 22px; }
.wvt-card-hint { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.wvt-data-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px 0; }
.wvt-data-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; padding: 2px 0 16px; }
.wvt-data-grid > * { min-width: 0; }
.wvt-data-grid .wvt-btn { width: 100%; justify-content: center; }
.wvt-import-confirm { display: flex; flex-direction: column; gap: 6px; margin: 0 0 12px; padding: 10px; border: .5px solid var(--dsw-alias-state-warn-primary); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-2); }
.wvt-diagnostics { padding: 14px 0 16px; }
.wvt-diagnostics > .wvt-card-title { padding-top: 0; font-size: 14px; line-height: 22px; }
.wvt-diagnostics-lead { margin: 4px 0 12px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.wvt-diagnostics-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 8px; margin: 0; }
.wvt-diagnostics-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; min-height: 34px; padding: 5px 10px; box-sizing: border-box; border: .5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); }
.wvt-diagnostics-item dt { flex: none; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; white-space: nowrap; }
.wvt-diagnostics-item dd { margin: 0; min-width: 0; overflow-wrap: anywhere; text-align: right; }
.wvt-diagnostics-value { color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px; font-weight: 500; }
.wvt-diagnostics-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; font-variant-numeric: tabular-nums; }
.wvt-diag-pill { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 2px 9px 2px 7px; border-radius: 999px; font-size: 12px; line-height: 18px; }
.wvt-diag-pill-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.wvt-diag-pill.is-ok { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.wvt-diag-pill.is-pending { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); }
.wvt-diag-pill.is-error { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.wvt-diagnostics-note { margin-top: 8px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.wvt-diagnostics-alert { display: flex; flex-direction: column; gap: 2px; margin-top: 8px; padding: 8px 10px; border: .5px solid var(--dsw-alias-state-error-primary); border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); font-size: 12px; line-height: 18px; }
.wvt-diagnostics-alert-label { color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.wvt-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.wvt-comment-setting-preview { display: flex; flex-direction: column; width: 100%; min-width: 0; }
.wvt-comment-setting-preview.is-dialog { padding: 10px; box-sizing: border-box; border-radius: 12px; background: var(--dsw-alias-bg-mask-1); }
.wvt-comment-setting-card { display: flex; flex-direction: column; width: 100%; max-width: 360px; margin: 0 auto; border: .5px solid var(--dsw-alias-border-l3); border-radius: 14px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.wvt-comment-setting-card.is-popover { max-width: 300px; margin-left: auto; box-shadow: var(--dsw-elevation-prominent); }
.wvt-comment-setting-card.is-dialog { box-shadow: var(--dsw-elevation-prominent); }
.wvt-comment-setting-card .wvt-comment-card { border: 0; border-radius: 0; background: transparent; }
.wvt-comment-setting-card .wvt-comment-card-body { max-height: 120px; }
.wvt-preview-editor { display: flex; flex-direction: column; gap: 6px; width: 100%; max-width: 360px; margin: 0 auto; }
.wvt-preview-editor-surface { display: flex; flex-direction: column; justify-content: center; height: 86px; padding: 10px 12px; box-sizing: border-box; border: .5px solid var(--dsw-alias-border-l4); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.wvt-preview-editor-plain { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-primary); }
.wvt-preview-editor-surface .wvt-comment-highlight.is-preview { position: static; min-height: 0; max-height: none; height: auto; padding: 0; border: 0; border-radius: 0; background: transparent; overflow: hidden; font-size: 13px; line-height: 20px; }
.wvt-preview-editor-foot { display: flex; justify-content: flex-end; }
.wvt-preview-editor-frame { width: 100%; max-width: 360px; margin: 0 auto; }
.wvt-preview-editor-frame .wvt-editor-surface { min-height: 0; height: 82px; }
.wvt-preview-editor-frame .wvt-editor-foot { display: none; }
.wvt-preview-editor-frame .wvt-editor-toolbar .wvt-btn { display: none; }
.wvt-modal.wvt-json-dialog .wvt-modal-body { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; gap: 8px; overflow: hidden; }
.wvt-modal.wvt-json-dialog .wvt-modal-header, .wvt-modal.wvt-json-dialog .wvt-modal-footer { flex: none; }
.wvt-modal.wvt-json-dialog .wvt-settings-hint { margin: 0; }
.wvt-json-toolbar { display: flex; align-items: center; gap: 8px; flex: none; }
.wvt-json-surface { flex: 1 1 auto; height: min(50vh, 440px); min-height: 120px; box-sizing: border-box; contain: layout paint style; }
.wvt-json-surface .wvt-editor-textarea, .wvt-json-highlight { padding: 12px 14px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 18px; box-sizing: border-box; overscroll-behavior: contain; }
.wvt-json-token.is-key { color: var(--dsw-alias-state-business-primary); }
.wvt-json-token.is-string { color: var(--dsw-alias-state-success-primary); }
.wvt-json-token.is-number { color: var(--dsw-alias-state-warn-primary); }
.wvt-json-token.is-literal { color: var(--dsw-alias-state-done-primary); }
.wvt-json-token.is-punctuation { color: var(--dsw-alias-label-secondary); }
.wvt-json-summary { flex: none; display: flex; flex-direction: column; gap: 4px; max-height: 140px; min-height: 0; overflow: auto; overscroll-behavior: contain; }
.wvt-json-diff, .wvt-json-issues { margin: 0; padding-left: 18px; font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }

`
