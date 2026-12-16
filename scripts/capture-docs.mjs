/** Regenerate documentation screenshots from the live DSH app's canonical preview
 * host with synthetic data only. Requires CDP (:9222) and DSH Web (:3079).
 * It never captures the real sidebar; it toggles the app theme and restores it. */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CDP = process.env.DSH_CDP_URL ?? 'http://127.0.0.1:9222'
const APP = process.env.DSH_APP_URL ?? 'http://127.0.0.1:3079'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

const SETTINGS_SCRIPT = `(async () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const click = el => { if (!el) return false; el.click(); return true; };
  let dialog = document.querySelector('[role="dialog"]');
  if (!dialog) {
    if (!click([...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Account menu'))) return 'no account menu';
    await wait(350);
    if (!click([...document.querySelectorAll('[role="menuitem"]')].find(e => (e.textContent || '').trim() === 'Settings'))) return 'no Settings item';
    await wait(700);
    dialog = document.querySelector('[role="dialog"]');
  }
  if (!dialog) return 'no dialog';
  if (!click([...dialog.querySelectorAll('button')].find(b => (b.textContent || '').trim() === 'Workspace view tools'))) return 'no plugin nav';
  await wait(500);
  return 'ok';
})()`

const THEME_SCRIPT = theme => `(async () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const dialog = document.querySelector('[role="dialog"]');
  if (!dialog) return 'no dialog';
  const general = [...dialog.querySelectorAll('button')].find(b => (b.textContent || '').trim() === 'General');
  if (!general) return 'no General';
  general.click();
  await wait(450);
  const button = [...dialog.querySelectorAll('button')].find(b => (b.textContent || '').trim() === ${JSON.stringify(theme === 'light' ? 'Light' : 'Dark')});
  if (!button) return 'no theme button';
  button.click();
  await wait(650);
  return 'ok';
})()`

const OPEN_PLUGIN_SCRIPT = `(async () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const dialog = document.querySelector('[role="dialog"]');
  if (!dialog) return 'no dialog';
  const nav = [...dialog.querySelectorAll('button')].find(b => (b.textContent || '').trim() === 'Workspace view tools');
  if (!nav) return 'no plugin nav';
  nav.click();
  await wait(500);
  return 'ok';
})()`

const TAB_SCRIPT = tab => `(async () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const dialog = document.querySelector('[role="dialog"]');
  if (!dialog) return 'no dialog';
  const button = [...dialog.querySelectorAll('[role="tab"]')].find(t => (t.textContent || '').trim() === ${JSON.stringify(tab)});
  if (!button) return 'no tab';
  button.click();
  await wait(450);
  return 'ok';
})()`

async function main() {
  const targets = await (await fetch(CDP + '/json')).json()
  const page = targets.find(target => target.type === 'page' && target.url.startsWith(APP))
  if (!page) throw new Error('no Web page at ' + APP)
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
  const evaluate = async expression => {
    const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (response.result?.exceptionDetails !== undefined) throw new Error(response.result.exceptionDetails.text)
    return response.result?.result?.value
  }
  const capture = async (out, selector, options = {}) => {
    const rect = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      el.scrollIntoView({ block: ${JSON.stringify(options.block ?? 'center')}, inline: 'nearest' });
      const body = el.querySelector('.wvt-wp-body');
      if (body) body.scrollTop = 0;
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    })()`)
    if (!rect) throw new Error('missing element ' + selector)
    await sleep(250)
    const width = options.width ?? rect.width
    const height = Math.min(options.height ?? rect.height, rect.height)
    const clip = { x: rect.x, y: rect.y, width, height, scale: options.scale ?? 2 }
    const shot = await send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: false })
    if (!shot.result?.data) throw new Error('screenshot failed for ' + selector)
    writeFileSync(join(root, out), Buffer.from(shot.result.data, 'base64'))
    console.log(JSON.stringify({ out, clip }))
  }

  let originalTheme = 'dark'
  try {
    originalTheme = await evaluate("document.documentElement.getAttribute('data-ds-theme-source') ?? document.documentElement.getAttribute('data-theme') ?? 'dark'")
    await evaluate("document.querySelector('[role=\"dialog\"] button[aria-label=\"Close\"], [role=\"dialog\"] button')?.blur()")
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1400, deviceScaleFactor: 1, mobile: false })
    await sleep(300)
    if (await evaluate(SETTINGS_SCRIPT) !== 'ok') throw new Error('cannot open plugin settings')
    const darkTheme = await evaluate(THEME_SCRIPT('dark'))
    if (darkTheme !== 'ok') throw new Error('cannot set dark theme: ' + darkTheme)
    const backToPlugin = await evaluate(OPEN_PLUGIN_SCRIPT)
    if (backToPlugin !== 'ok') throw new Error('cannot reopen plugin settings: ' + backToPlugin)
    if (await evaluate(TAB_SCRIPT('Settings')) !== 'ok') throw new Error('cannot open Settings tab')
    const settingsClip = await evaluate(`(async () => {
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
      const page = document.querySelector('.wvt-settings-page');
      if (!page) return null;
      let scroller = page.parentElement;
      while (scroller && !['auto', 'scroll'].includes(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
      if (scroller) scroller.scrollTop = 0;
      await wait(250);
      const pr = page.getBoundingClientRect();
      const sr = scroller ? scroller.getBoundingClientRect() : null;
      const top = Math.max(pr.y, sr ? sr.y : 0);
      const bottom = Math.min(window.innerHeight, sr ? sr.bottom : window.innerHeight);
      return { x: pr.x, y: top, width: pr.width, height: bottom - top, scale: 2 };
    })()`)
    if (!settingsClip) throw new Error('missing settings page')
    const settingsShot = await send('Page.captureScreenshot', { format: 'png', clip: settingsClip, captureBeyondViewport: false })
    if (!settingsShot.result?.data) throw new Error('screenshot failed for settings page')
    writeFileSync(join(root, 'docs/assets/settings-cards.png'), Buffer.from(settingsShot.result.data, 'base64'))
    console.log(JSON.stringify({ out: 'docs/assets/settings-cards.png', clip: settingsClip }))
    if (await evaluate(TAB_SCRIPT('Interactive preview')) !== 'ok') throw new Error('cannot open Interactive preview tab')
    await capture('docs/assets/interactive-preview.png', '.wvt-interactive-preview', { scale: 2 })
    await capture('docs/preview-dark.png', '.wvt-preview-frame.is-full .wvt-wp', { height: 185, scale: 2 })

    if (await evaluate(THEME_SCRIPT('light')) !== 'ok' || await evaluate(OPEN_PLUGIN_SCRIPT) !== 'ok') throw new Error('cannot set light theme')
    if (await evaluate(TAB_SCRIPT('Interactive preview')) !== 'ok') throw new Error('cannot open preview in light theme')
    await capture('docs/preview-light.png', '.wvt-preview-frame.is-full .wvt-wp', { height: 185, scale: 2 })

    if (await evaluate(THEME_SCRIPT(originalTheme)) !== 'ok' || await evaluate(OPEN_PLUGIN_SCRIPT) !== 'ok') throw new Error('cannot restore theme')
    await evaluate("(() => { const d=document.querySelector('[role=\"dialog\"]'); const c=d&&[...d.querySelectorAll('button')].find(b=>(b.textContent||'').trim()==='Close'||b.getAttribute('aria-label')==='Close'); if(c)c.click(); return 'closed'; })()")
  } finally {
    await send('Emulation.clearDeviceMetricsOverride')
    ws.close()
  }
  process.exit(0)
}

main().catch(error => {
  console.error('docs capture failed:', error instanceof Error ? error.message : String(error))
  process.exit(1)
})
