/** Read-only browser parity probe: canonical preview rows vs the live DSH sidebar. */
import assert from 'node:assert/strict'

const CDP = process.env.DSH_CDP_URL ?? 'http://127.0.0.1:9222'
const APP = process.env.DSH_APP_URL ?? 'http://127.0.0.1:3079'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

const OPEN_SETTINGS = `(async () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const click = el => { if (!el) return false; el.click(); return true; };
  let dialog = document.querySelector('[role="dialog"]');
  if (!dialog) {
    if (!click([...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Account menu'))) return 'no account menu';
    await wait(350);
    if (!click([...document.querySelectorAll('[role="menuitem"]')].find(e => (e.textContent || '').trim() === 'Settings'))) return 'no Settings menu item';
    await wait(700);
    dialog = document.querySelector('[role="dialog"]');
  }
  if (!dialog) return 'no Settings dialog';
  const nav = [...dialog.querySelectorAll('button')].find(b => (b.textContent || '').trim() === 'Workspace view tools');
  if (!click(nav)) return 'no Workspace view tools settings entry';
  await wait(500);
  const settingsTab = [...dialog.querySelectorAll('[role="tab"]')].find(t => (t.textContent || '').trim() === 'Settings');
  if (!click(settingsTab)) return 'no Settings tab';
  await wait(350);
  return 'ok';
})()`

const CLOSE_DIALOG = `(() => {
  const dialog = document.querySelector('[role="dialog"]');
  if (!dialog) return 'none';
  const close = [...dialog.querySelectorAll('button')].find(b => (b.textContent || '').trim() === 'Close' || b.getAttribute('aria-label') === 'Close');
  if (close) { close.click(); return 'closed'; }
  return 'no close';
})()`

const measure = `(async (variant) => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { width: r.width, height: r.height }; };
  const computed = (el, prop) => el ? getComputedStyle(el)[prop] : null;
  const computedSize = el => el ? { width: parseFloat(getComputedStyle(el).width), height: parseFloat(getComputedStyle(el).height) } : null;
  const rowInfo = (row, title, leading) => ({
    row: rect(row),
    title: { text: title?.textContent ?? null, fontSize: computed(title, 'fontSize'), lineHeight: computed(title, 'lineHeight'), fontWeight: computed(title, 'fontWeight') },
    leading: rect(leading),
    paddingLeft: computed(row, 'paddingLeft'),
    paddingRight: computed(row, 'paddingRight'),
    columnGap: computed(row, 'columnGap'),
  });
  const prodRow = [...document.querySelectorAll('[data-row-key^="workspace:"][role="treeitem"]')].find(r => r.closest('[role="dialog"]') === null);
  const prodTitle = prodRow?.querySelector('[class*="projectText"] [class*="title"]');
  const prodLeading = prodRow?.querySelector('[class*="folder"]');
  const prodHeader = [...document.querySelectorAll('[class*="sectionHeader"]')].find(h => h.closest('[role="dialog"]') === null);
  const prodHeaderLabel = prodHeader?.querySelector('[class*="sectionLabel"]');
  const prodHeaderButtons = [...(prodHeader?.querySelectorAll('button') ?? [])].map(rect);
  const selector = '.wvt-preview-frame.is-' + variant;
  const frame = document.querySelector(selector);
  const prevBody = frame?.querySelector('.wvt-wp-body');
  const prevRow = frame?.querySelector('.wvt-wp-project-row');
  const prevTitle = frame?.querySelector('.wvt-wp-title');
  const prevLeading = frame?.querySelector('.wvt-wp-slot');
  const prevHeader = frame?.querySelector('.wvt-wp-header');
  const prevHeaderLabel = frame?.querySelector('.wvt-wp-heading');
  const prevHeaderButtons = [...(frame?.querySelectorAll('.wvt-wp-head-button') ?? [])].map(rect);
  const status = frame?.querySelector('.wvt-status');
  const comment = frame?.querySelector('.wvt-comment-action');
  const pin = frame?.querySelector('.wvt-pin-action');
  const pinIndicator = frame?.querySelector('[data-wvt-slot="pinIndicator"]');
  return {
    theme: document.documentElement.getAttribute('data-ds-theme-source') ?? document.documentElement.getAttribute('data-theme') ?? 'unknown',
    production: {
      ...rowInfo(prodRow, prodTitle, prodLeading),
      header: { height: rect(prodHeader)?.height ?? null, label: prodHeaderLabel?.textContent?.trim() ?? null, labelSize: computed(prodHeaderLabel, 'fontSize'), labelLine: computed(prodHeaderLabel, 'lineHeight'), textTransform: computed(prodHeaderLabel, 'textTransform'), buttons: prodHeaderButtons },
    },
    preview: {
      found: frame !== null,
      body: prevBody ? { clientHeight: prevBody.clientHeight, scrollHeight: prevBody.scrollHeight } : null,
      ...rowInfo(prevRow, prevTitle, prevLeading),
      header: { height: rect(prevHeader)?.height ?? null, label: prevHeaderLabel?.textContent?.trim() ?? null, labelSize: computed(prevHeaderLabel, 'fontSize'), labelLine: computed(prevHeaderLabel, 'lineHeight'), textTransform: computed(prevHeaderLabel, 'textTransform'), buttons: prevHeaderButtons },
      widgets: { status: computedSize(status), comment: computedSize(comment), pin: computedSize(pin), pinIndicator: computedSize(pinIndicator) },
    },
  };
})`

async function main() {
  let targets
  try {
    targets = await (await fetch(CDP + '/json')).json()
  } catch (error) {
    throw new Error('cannot reach CDP at ' + CDP + ': ' + (error instanceof Error ? error.message : String(error)))
  }
  const page = targets.find(target => target.type === 'page' && target.url.startsWith(APP))
  assert.ok(page, 'no Web page at ' + APP)
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  let id = 0
  const pending = new Map()
  ws.onmessage = event => {
    const message = JSON.parse(event.data)
    const resolve = pending.get(message.id)
    if (resolve !== undefined) { pending.delete(message.id); resolve(message) }
  }
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
  const send = (method, params) => new Promise(resolve => {
    const next = ++id
    pending.set(next, resolve)
    ws.send(JSON.stringify({ id: next, method, params: params ?? {} }))
  })
  const evaluate = async (expression, ...args) => {
    const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (response.result?.exceptionDetails !== undefined) throw new Error(response.result.exceptionDetails.text)
    return response.result?.result?.value
  }

  const opened = await evaluate(OPEN_SETTINGS)
  assert.equal(opened, 'ok', opened)
  await sleep(450)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
  await sleep(150)
  const stability = await evaluate(`(() => {
    const row = document.querySelector('[data-preview-target="status-display"]');
    if (!row) return null;
    row.scrollIntoView({ block: 'center' });
    const rect = row.getBoundingClientRect();
    return {
      x: Math.round(rect.left + 150),
      y: Math.round(rect.top + rect.height / 2),
      top: rect.top,
      anchor: getComputedStyle(document.querySelector('.wvt-settings-page')).overflowAnchor,
    };
  })()`)
  assert.ok(stability !== null, 'status-display preview row is absent')
  assert.equal(stability.anchor, 'none', 'settings page must opt out of native scroll anchoring')
  await sleep(200)
  const beforeHover = await evaluate(`(() => {
    const row = document.querySelector('[data-preview-target="status-display"]');
    return { top: row.getBoundingClientRect().top };
  })()`)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: stability.x, y: stability.y })
  await sleep(350)
  const afterHover = await evaluate(`(() => {
    const row = document.querySelector('[data-preview-target="status-display"]');
    const stage = document.querySelector('[data-wvt-preview-stage="settings"]');
    return {
      top: row.getBoundingClientRect().top,
      focus: stage?.getAttribute('data-preview-focus'),
      idle: stage?.hasAttribute('data-preview-idle'),
    };
  })()`)
  assert.equal(afterHover.focus, 'status-display', 'real pointer hover must activate its preview')
  assert.equal(afterHover.idle, false, 'hovered preview must be active')
  assert.ok(Math.abs(afterHover.top - beforeHover.top) < 1, 'dynamically sized preview must not move the hovered row')
  await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: stability.x, y: stability.y, deltaX: 0, deltaY: 40 })
  await sleep(180)
  const afterWheel = await evaluate(`(() => {
    const el = document.elementFromPoint(${stability.x}, ${stability.y});
    const row = el?.closest?.('[data-preview-target]');
    const stage = document.querySelector('[data-wvt-preview-stage="settings"]');
    return {
      under: row?.getAttribute('data-preview-target') ?? null,
      focus: stage?.getAttribute('data-preview-focus') ?? null,
      idle: stage?.hasAttribute('data-preview-idle'),
    };
  })()`)
  assert.equal(afterWheel.focus, afterWheel.under, 'preview target must stay synced with the row under the pointer while scrolling')
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
  await sleep(220)
  await evaluate(`(() => {
    let node = document.querySelector('.wvt-settings-page')?.parentElement;
    while (node) {
      const style = getComputedStyle(node);
      if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight) { node.scrollTop = 0; break; }
      node = node.parentElement;
    }
    return true;
  })()`)
  await sleep(150)
  const hovered = await evaluate(`(async () => {
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const row = document.querySelector('[data-preview-target="pins"]');
    if (!row) return 'no pins row';
    row.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await wait(150);
    return 'ok';
  })()`)
  assert.equal(hovered, 'ok', hovered)
  const compact = await evaluate(`(${measure})('compact')`)
  await evaluate("[...document.querySelectorAll('[role=\"tab\"]')].find(t => (t.textContent || '').trim() === 'Interactive preview').click()")
  await sleep(450)
  const full = await evaluate(`(${measure})('full')`)
  const interaction = await evaluate(`(async () => {
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const frame = document.querySelector('.wvt-preview-frame.is-full');
    const row = frame?.querySelector('.wvt-wp-project-row[data-row-key="workspace:ws-research"]');
    if (!row) return null;
    const indicator = () => frame.querySelector('[data-wvt-workspace="ws-research"] [data-wvt-slot="pinIndicator"]');
    const before = indicator() ? getComputedStyle(indicator()).display : null;
    row.click();
    await wait(90);
    const after = indicator() ? getComputedStyle(indicator()).display : null;
    const selected = row.classList.contains('is-selected');
    const pinAction = frame.querySelector('[data-wvt-workspace="ws-research"] [data-wvt-anchor="pin"]');
    const pinActionWidth = pinAction?.getBoundingClientRect().width ?? 0;
    const collapse = frame.querySelector('[data-wvt-collapse="ws-research"]');
    const sessionsBefore = frame.querySelectorAll('[data-wvt-workspace="ws-research"] [data-wvt-session]').length;
    collapse?.click();
    await wait(90);
    const sessionsCollapsed = frame.querySelectorAll('[data-wvt-workspace="ws-research"] [data-wvt-session]').length;
    const expanded = collapse?.getAttribute('aria-expanded') ?? null;
    collapse?.click();
    await wait(90);
    const sessionsRestored = frame.querySelectorAll('[data-wvt-workspace="ws-research"] [data-wvt-session]').length;
    return { before, after, selected, pinActionWidth, sessionsBefore, sessionsCollapsed, expanded, sessionsRestored };
  })()`)

  const assertParity = (variant, report) => {
    const { production: prod, preview: prev } = report
    assert.equal(prev.found, true, variant + ' preview frame is absent')
    assert.equal(prev.row?.height, 32, variant + ' preview row height')
    assert.equal(prev.row?.height, prod.row?.height, variant + ' row height differs from sidebar')
    assert.equal(prev.title.fontSize, prod.title.fontSize, variant + ' title size differs from sidebar')
    assert.equal(prev.title.lineHeight, prod.title.lineHeight, variant + ' title line height differs from sidebar')
    assert.equal(prev.leading?.width, prod.leading?.width, variant + ' leading width differs from sidebar')
    assert.equal(prev.leading?.height, prod.leading?.height, variant + ' leading height differs from sidebar')
    assert.equal(prev.paddingLeft, prod.paddingLeft, variant + ' left padding differs from sidebar')
    assert.equal(prev.columnGap, prod.columnGap, variant + ' gap differs from sidebar')
    assert.equal(prev.header.height, prod.header.height, variant + ' header height differs from sidebar')
    assert.equal(prev.header.height, 36, variant + ' header height')
    assert.equal(prev.header.label, prod.header.label, variant + ' header label differs from sidebar')
    assert.equal(prev.header.label, 'Workspaces', variant + ' header label')
    assert.equal(prev.header.labelSize, prod.header.labelSize, variant + ' header label size differs')
    assert.equal(prev.header.labelLine, prod.header.labelLine, variant + ' header label line differs')
    assert.equal(prev.header.textTransform, 'none', variant + ' header label must be normal case')
    assert.deepEqual(prev.header.buttons, prod.header.buttons, variant + ' header icon buttons differ from sidebar')
    assert.ok(prev.header.buttons.every(button => button.width === 28 && button.height === 28), variant + ' header icon buttons must be 28px')
  }
  assertParity('compact', compact)
  assert.ok(compact.preview.body !== null, 'compact preview body is absent')
  assert.ok(compact.preview.body.clientHeight >= 100, 'compact preview workspace body is collapsed below the full compact height')
  assertParity('full', full)
  assert.deepEqual(full.preview.widgets.status, { width: 14, height: 14 }, 'status widget size')
  assert.deepEqual(full.preview.widgets.comment, { width: 18, height: 20 }, 'comment widget size')
  assert.deepEqual(full.preview.widgets.pin, { width: 24, height: 24 }, 'pin action hit area')
  assert.deepEqual(full.preview.widgets.pinIndicator, { width: 16, height: 20 }, 'pin indicator slot size')
  assert.ok(interaction !== null, 'interactive preview row is absent')
  assert.ok(interaction.before !== 'none', 'resting pin indicator must be visible at rest')
  assert.equal(interaction.after, 'none', 'resting pin indicator must hide when row actions are shown')
  assert.equal(interaction.selected, true, 'row selection')
  assert.ok(interaction.pinActionWidth > 0, 'pin action must be visible on the selected row')
  assert.ok(interaction.sessionsBefore > 0, 'collapsible row must own sessions')
  assert.equal(interaction.sessionsCollapsed, 0, 'collapsed row hides its sessions')
  assert.equal(interaction.expanded, 'false', 'collapse toggle aria-expanded')
  assert.equal(interaction.sessionsRestored, interaction.sessionsBefore, 'expanded row restores its sessions')

  await evaluate(CLOSE_DIALOG)
  console.log(JSON.stringify({ ok: true, theme: compact.theme, compact, full }, null, 2))
  ws.close()
  process.exit(0)
}

main().catch(error => {
  console.error('preview parity probe failed:', error instanceof Error ? error.message : String(error))
  process.exit(1)
})
