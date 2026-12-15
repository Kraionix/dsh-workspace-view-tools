import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { renderMarkdown, safeHref } from '../../src/client/ui/markdown/markdown.ts'

function html(markdown: string): string {
  return renderToStaticMarkup(renderMarkdown(markdown) as ReactElement)
}

test('inline tokens render React elements', () => {
  const output = html('**bold** *em* ~~del~~ `code`')
  assert.match(output, /<strong class="wvt-md-strong">bold<\/strong>/)
  assert.match(output, /<em class="wvt-md-em">em<\/em>/)
  assert.match(output, /<del class="wvt-md-del">del<\/del>/)
  assert.match(output, /<code class="wvt-md-code">code<\/code>/)
})

test('block tokens render headings, lists, quotes, rules, and tables', () => {
  assert.match(html('# one'), /<h3 class="wvt-md-heading wvt-md-heading-1">one<\/h3>/)
  assert.match(html('- a\n- b'), /<ul class="wvt-md-list"><li class="wvt-md-li"><p class="wvt-md-p">a<\/p><\/li>/)
  assert.match(html('> quote'), /<blockquote class="wvt-md-quote">/)
  assert.match(html('---'), /<hr class="wvt-md-hr"\/>/)
  assert.match(html('| a | b |\n| - | - |\n| 1 | 2 |'), /<table class="wvt-md-table">/)
  assert.match(html('| a | b |\n| - | - |\n| $x$ | 2 |'), /class="katex"/)
})

test('inline and display math render through KaTeX', () => {
  const inline = html('$E = mc^2$')
  assert.match(inline, /class="wvt-md-math"/)
  assert.match(inline, /class="katex"/)
  const display = html('$$\nE = mc^2\n$$')
  assert.match(display, /class="wvt-md-math-block"/)
  assert.match(display, /class="katex"/)
})

test('math does not steal currency, code, or malformed formulas', () => {
  assert.doesNotMatch(html('$5 and $10'), /class="katex"/)
  assert.doesNotMatch(html('`$E = mc^2$`'), /class="katex"/)
  assert.doesNotMatch(html('$\\frac{1}{$'), /class="katex"/)
})

test('links allow only http, https, and mailto', () => {
  assert.equal(safeHref('https://example.com'), 'https://example.com')
  assert.equal(safeHref('mailto:a@example.com'), 'mailto:a@example.com')
  assert.equal(safeHref('javascript:alert(1)'), undefined)
  assert.equal(safeHref('/relative'), undefined)
  assert.match(html('[site](https://example.com)'), /target="_blank" rel="noopener noreferrer"/)
  assert.doesNotMatch(html('[bad](javascript:alert(1))'), /<a /)
})

test('raw HTML is literal text and images make no request', () => {
  const raw = html('<b>raw</b>')
  assert.match(raw, /&lt;b&gt;raw&lt;\/b&gt;/)
  assert.doesNotMatch(raw, /<b>/)
  const image = html('![alt text](https://example.com/pixel.png)')
  assert.doesNotMatch(image, /<img/)
  assert.match(image, /alt text/)
})

test('malformed input falls back to plain text without throwing', () => {
  const output = renderToStaticMarkup(renderMarkdown('**unclosed') as ReactElement)
  assert.match(output, /wvt-md/)
})
