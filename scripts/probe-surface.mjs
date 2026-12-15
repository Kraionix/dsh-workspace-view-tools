/** Read-only contract probe for the running Web page; no screenshots. */
import assert from 'node:assert/strict'

const CDP = process.env.DSH_CDP_URL ?? 'http://127.0.0.1:9222'
const APP = process.env.DSH_APP_URL ?? 'http://127.0.0.1:3079'

const SURFACE = "(() => {"
  + "const rows=[...document.querySelectorAll('[data-row-key^=\"workspace:\"][role=\"treeitem\"]')];"
  + "const tree=document.querySelector('[role=\"tree\"]');const failures=[];"
  + "if(tree===null)failures.push('workspace tree is absent');if(rows.length===0)failures.push('workspace rows are absent');"
  + "const rootHost=document.querySelector('[data-wvt-root]');"
  + "if(rootHost===null)failures.push('plugin DOM root host is absent');"
  + "const pluginRows=rows.filter(row=>row.querySelector('[data-wvt-actions]')!==null);"
  + "if(pluginRows.length===0)failures.push('injected Workspace-row widgets rendered no plugin actions');"
  + "if(rows.some(row=>row.querySelector(':scope > [data-wvt-resting]')===null))failures.push('a Workspace row has no injected resting container');"
  + "if(rows.some(row=>row.querySelector('[class*=\"rowActions\"] > [data-wvt-actions]')===null))failures.push('a Workspace row has no injected action container');"
  + "if(document.querySelector('style[data-wvt-style]')===null)failures.push('plugin stylesheet host is absent');"
  + "const decorated=rows.filter(row=>row.hasAttribute('data-wvt-row'));"
  + "if(decorated.length===0)failures.push('row presentation hooks are absent');"
  + "const tagRows=rows.filter(row=>row.querySelector('[data-wvt-resting] [data-wvt-anchor=\"tag\"]')!==null);"
  + "const commentRows=rows.filter(row=>row.querySelector('[data-wvt-resting] [data-wvt-anchor=\"comment\"]')!==null);"
  + "if(rows.some(row=>row.querySelector('[class*=\"rowActions\"] [data-wvt-anchor=\"tag\"], [class*=\"rowActions\"] [data-wvt-anchor=\"comment\"]')!==null))failures.push('tag or comment is inside rowActions');"
  + "if(document.querySelector('#wvt-style')!==null)failures.push('stale legacy style hook is present');"
  + "const key=Object.keys(localStorage).filter(name=>name.startsWith('dsh.workspace.view.')).sort().pop();"
  + "let view={groupBy:'unknown'};try{view=key===undefined?view:JSON.parse(localStorage.getItem(key)??'{}')}catch{}"
  + "return {tree:tree!==null,rows:rows.length,pluginRows:pluginRows.length,decoratedRows:decorated.length,restingTagRows:tagRows.length,restingCommentRows:commentRows.length,rootHost:rootHost!==null,view:view.groupBy,archiveWorkspace:document.body.innerText.includes('Archive workspace'),failures}"
  + "})()"

const HOVER = "(() => {"
  + "const content=document.querySelector('[class*=\"hoverContent\"]');if(content===null)return {open:false};"
  + "const card=content.parentElement;const anchorName=card?.style.getPropertyValue('position-anchor').trim()??'';"
  + "const linked=anchorName!==''&&[...document.querySelectorAll('span[style*=\"anchor-name\"]')]"
  + ".some(anchor=>anchor.style.getPropertyValue('anchor-name').trim()===anchorName);"
  + "return {open:true,positionAnchor:anchorName!=='',anchorNameLinked:linked,pluginBlock:content.querySelector('.wvt-hover-status')!==null}"
  + "})()"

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
  const evaluate = async expression => {
    const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (response.result?.exceptionDetails !== undefined) throw new Error(response.result.exceptionDetails.text)
    return response.result?.result?.value
  }

  const report = await evaluate(SURFACE)
  assert.equal(report.tree, true, report.failures.join('; ') || 'workspace tree is absent')
  assert.ok(report.rows > 0, report.failures.join('; ') || 'workspace rows are absent')
  assert.deepEqual(report.failures, [], report.failures.join('; '))
  assert.equal(report.archiveWorkspace, false, 'plugin must not register Archive workspace')

  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await new Promise(resolve => setTimeout(resolve, 300))
  const key = await evaluate("(() => { const rows=[...document.querySelectorAll('[data-row-key^=\"workspace:\"][role=\"treeitem\"]')]; const row=rows.find(candidate=>{const r=candidate.getBoundingClientRect(); return r.height>0&&r.bottom>0&&r.top<window.innerHeight}); return row?.getAttribute('data-row-key') })()")
  const point = await evaluate("(() => { const row=document.querySelector('[data-row-key=\"" + key + "\"]'); const r=row.getBoundingClientRect(); return {x:Math.round(r.x+24),y:Math.round(r.y+r.height/2)} })()")
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y })
  await new Promise(resolve => setTimeout(resolve, 1500))
  const hover = await evaluate(HOVER)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 })
  assert.equal(hover.open, true, 'Workspace hover card did not open')
  assert.equal(hover.positionAnchor, true, 'hover card has no position-anchor')
  assert.equal(hover.anchorNameLinked, true, 'hover card anchor-name is not linked')

  console.log(JSON.stringify({ ok: true, view: report.view, rows: report.rows, pluginRows: report.pluginRows, decoratedRows: report.decoratedRows, restingTagRows: report.restingTagRows, restingCommentRows: report.restingCommentRows, rootHost: report.rootHost, hover }, null, 2))
  ws.close()
  process.exit(0)
}

main().catch(error => {
  console.error('surface probe failed:', error instanceof Error ? error.message : String(error))
  process.exit(1)
})
