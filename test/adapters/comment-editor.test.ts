import './setup.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CommentEditor } from '../../src/client/ui/CommentEditor.tsx'
import { CommentsDialog } from '../../src/client/ui/CommentsDialog.tsx'
import type { RowModel } from '../../src/shared/types.ts'

const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 40))
const t = (key: string, params?: Record<string, string | number>): string =>
  params === undefined ? key : key + ':' + Object.entries(params).map(([k, v]) => k + '=' + v).join(',')

function fakeFile(name: string, text: string): File {
  const bytes = new TextEncoder().encode(text)
  return {
    name,
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  } as unknown as File
}

function EditorHost(props: { initial: string; maxChars?: number; syntaxHighlight?: boolean; onValue?: (value: string) => void }): React.ReactNode {
  const [value, setValue] = useState(props.initial)
  return React.createElement(CommentEditor, {
    value,
    onChange: next => { setValue(next); props.onValue?.(next) },
    maxChars: props.maxChars ?? 256,
    syntaxHighlight: props.syntaxHighlight ?? true,
    t,
  })
}

test('CommentEditor highlights Markdown losslessly, formats selections, and keeps shortcuts', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const values: string[] = []
  const root = createRoot(document.getElementById('host')!)
  root.render(React.createElement(EditorHost, { initial: '# Title\n**bold** text', onValue: value => values.push(value) }))
  await wait()
  const pre = document.querySelector<HTMLElement>('[data-wvt-highlight]')
  assert.ok(pre !== null)
  assert.equal(pre.textContent, '# Title\n**bold** text')
  assert.ok(pre.querySelector('.wvt-md-token.is-heading') !== null)
  assert.ok(pre.querySelector('.wvt-md-token.is-bold') !== null)
  const textarea = document.querySelector<HTMLTextAreaElement>('textarea')!
  assert.ok(textarea.classList.contains('is-highlighted'))
  textarea.focus()
  textarea.setSelectionRange(0, 5)
  const bold = document.querySelector<HTMLButtonElement>('[data-wvt-format="bold"]')!
  bold.click()
  await wait()
  assert.equal(values[values.length - 1], '**# Tit**le\n**bold** text')
  textarea.focus()
  textarea.setSelectionRange(0, 0)
  textarea.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'b', ctrlKey: true, bubbles: true }))
  await wait()
  assert.equal(values[values.length - 1]?.startsWith('****'), true)
  const heading = document.querySelector<HTMLSelectElement>('[data-wvt-format="heading"]')!
  heading.value = 'heading2'
  heading.dispatchEvent(new window.Event('change', { bubbles: true }))
  await wait()
  assert.equal(values[values.length - 1]?.startsWith('## '), true)
  root.unmount()
})

test('CommentEditor upload validates, confirms replacement of a non-empty draft, and leaves drafts untouched on errors', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const values: string[] = []
  const root = createRoot(document.getElementById('host')!)
  root.render(React.createElement(EditorHost, { initial: 'existing draft', maxChars: 256, onValue: value => values.push(value) }))
  await wait()
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
  Object.defineProperty(input, 'files', { configurable: true, value: [fakeFile('note.md', '# Uploaded\nbody')] })
  input.dispatchEvent(new window.Event('change', { bubbles: true }))
  await wait()
  assert.equal(document.querySelector('.wvt-editor-confirm') !== null, true)
  assert.equal(values.length, 0, 'draft unchanged until confirmation')
  document.querySelector<HTMLButtonElement>('[data-wvt-file-replace]')!.click()
  await wait()
  assert.equal(values[values.length - 1], '# Uploaded\nbody')
  assert.equal(document.querySelector('.wvt-editor-confirm'), null)

  Object.defineProperty(input, 'files', { configurable: true, value: [fakeFile('note.exe', 'nope')] })
  input.dispatchEvent(new window.Event('change', { bubbles: true }))
  await wait()
  assert.match(document.querySelector('[role="alert"]')?.textContent ?? '', /note\.fileType/)
  assert.equal(values[values.length - 1], '# Uploaded\nbody', 'invalid file leaves the draft')
  assert.equal(document.querySelector('.wvt-editor-confirm'), null)

  Object.defineProperty(input, 'files', { configurable: true, value: [fakeFile('note.md', 'x'.repeat(300))] })
  input.dispatchEvent(new window.Event('change', { bubbles: true }))
  await wait()
  assert.match(document.querySelector('[role="alert"]')?.textContent ?? '', /note\.fileOverLimit/)
  assert.equal(values[values.length - 1], '# Uploaded\nbody')
  root.unmount()
})

test('CommentEditor replaces an empty draft without confirmation and can disable highlight', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const values: string[] = []
  const root = createRoot(document.getElementById('host')!)
  root.render(React.createElement(EditorHost, { initial: '', syntaxHighlight: false, onValue: value => values.push(value) }))
  await wait()
  assert.equal(document.querySelector('[data-wvt-highlight]'), null)
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!
  Object.defineProperty(input, 'files', { configurable: true, value: [fakeFile('note.md', 'replacement')] })
  input.dispatchEvent(new window.Event('change', { bubbles: true }))
  await wait()
  assert.equal(values[values.length - 1], 'replacement')
  assert.equal(document.querySelector('.wvt-editor-confirm'), null)
  root.unmount()
})

test('CommentsDialog keeps a failed save draft and reports the error', async () => {
  document.body.innerHTML = '<div id="host"></div>'
  const row: RowModel = {
    id: 'ws', title: 'Workspace', path: '/ws', depth: 0, isRoot: true, pinned: false,
    note: { text: 'initial', updatedAt: 1 }, hidden: false, dim: false,
  }
  let closed = 0
  let succeed = false
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  root.render(React.createElement(CommentsDialog, {
    row, t, markdown: true, maxChars: 256, syntaxHighlight: true,
    layout: { read: () => undefined, write: () => {} },
    onClose: () => { closed += 1 },
    onSave: async () => succeed,
    onDelete: async () => true,
  }))
  await wait()
  const edit = [...document.querySelectorAll<HTMLButtonElement>('.wvt-comment-dialog button')].find(button => button.textContent === 'note.edit')!
  edit.click()
  await wait()
  const textarea = document.querySelector<HTMLTextAreaElement>('.wvt-comment-dialog textarea')!
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!
  setter.call(textarea, 'changed draft')
  textarea.dispatchEvent(new window.Event('input', { bubbles: true }))
  await wait()
  const save = [...document.querySelectorAll<HTMLButtonElement>('.wvt-comment-dialog button')].find(button => button.textContent === 'note.save')!
  save.click()
  await wait()
  assert.equal(closed, 0)
  assert.match(document.querySelector('.wvt-comment-dialog [role="alert"]')?.textContent ?? '', /note\.saveFailed/)
  assert.equal(document.querySelector<HTMLTextAreaElement>('.wvt-comment-dialog textarea')?.value, 'changed draft')
  succeed = true
  save.click()
  await wait()
  assert.equal(closed, 1)
  root.unmount()
})
