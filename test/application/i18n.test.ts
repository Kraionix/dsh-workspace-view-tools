import assert from 'node:assert/strict'
import { test } from 'node:test'
import { en } from '../../src/client/i18n/en.ts'
import { ru } from '../../src/client/i18n/ru.ts'
import { zh } from '../../src/client/i18n/zh.ts'

const PLACEHOLDER = /\{[a-zA-Z0-9_]+\}/g
const FORBIDDEN = /[\u200b-\u200f\u2060\uFEFF]/

function placeholders(value: string): string[] {
  return [...value.matchAll(PLACEHOLDER)].map(match => match[0]).sort()
}

test('en/ru/zh dictionaries have key parity, placeholder parity, and clean text', () => {
  const keys = Object.keys(en).sort()
  assert.deepEqual(Object.keys(ru).sort(), keys)
  assert.deepEqual(Object.keys(zh).sort(), keys)
  for (const key of keys) {
    const english = en[key as keyof typeof en]
    for (const [locale, dictionary] of [['ru', ru], ['zh', zh]] as const) {
      const value = dictionary[key as keyof typeof dictionary]
      assert.ok(value.length > 0, locale + ' ' + key + ' is empty')
      assert.deepEqual(placeholders(value), placeholders(english), locale + ' ' + key + ' placeholders')
      assert.equal(FORBIDDEN.test(value), false, locale + ' ' + key + ' contains zero-width or BOM characters')
    }
    assert.equal(FORBIDDEN.test(english), false, 'en ' + key + ' contains zero-width or BOM characters')
  }
})
