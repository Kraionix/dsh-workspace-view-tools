/** Metrics shared by the canonical Workspace preview shell and parity tests.
 * Values mirror the shipped DSH 0.3.0-rc.2 sidebar/Workspace row source:
 * dsh-client-ui-workspace rows/Rows.module.css, rows/WorkspaceBrowser.module.css,
 * and dsh-client-ui-sidebar SidebarRoot.module.css. Update this file together with
 * the contract test when the supported DSH row geometry changes. */

export const WORKSPACE_VIEW_METRICS = Object.freeze({
  rowHeight: 32,
  titleSize: 14,
  titleLine: 20,
  leadingWidth: 16,
  leadingHeight: 20,
  rowGap: 2,
  groupGap: 4,
  rowPadding: 12,
  labelGap: 6,
  paintInset: 3,
  indent: 12,
  headerHeight: 36,
  headerLabelSize: 14,
  headerLabelLine: 20,
  headerButton: 28,
  panelPaddingBlock: 6,
  panelPaddingInline: 8,
  panelWidth: 300,
})

export type WorkspaceViewMetrics = typeof WORKSPACE_VIEW_METRICS
