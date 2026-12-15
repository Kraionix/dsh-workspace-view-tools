import assert from 'node:assert/strict'
import { test } from 'node:test'
import { statusLines, statusSummary, subagentLine } from '../../src/client/application/status-summary.ts'

const t = (key: string): string => key.replace('status.', '')

test('status lines keep primary order and carry counts', () => {
  const lines = statusLines(t, { warning: 1, error: 0, done: 2, ongoing: 3 })
  assert.deepEqual(lines, [
    { state: 'warning', label: '1 waiting' },
    { state: 'done', label: '2 unread' },
    { state: 'ongoing', label: '3 running' },
  ])
  assert.equal(statusSummary(t, { warning: 1, error: 0, done: 2, ongoing: 3 }), '1 waiting · 2 unread · 3 running')
})

test('an empty rollup has no lines', () => {
  assert.deepEqual(statusLines(t, { warning: 0, error: 0, done: 0, ongoing: 0 }), [])
  assert.equal(statusSummary(t, { warning: 0, error: 0, done: 0, ongoing: 0 }), '')
})

test('subagent count is a secondary summary line', () => {
  const translate = (key: string, params?: Readonly<Record<string, string | number>>): string =>
    key === 'status.subagents'
      ? params?.count + ' subagents running'
      : key === 'status.subagentOne' ? '1 subagent running' : key.replace('status.', '')
  assert.equal(subagentLine(translate, 2).label, '2 subagents running')
  assert.equal(subagentLine(translate, 1).label, '1 subagent running')
  assert.match(statusSummary(translate, { warning: 0, error: 0, done: 0, ongoing: 1 }, 2), /2 subagents running$/)
})
