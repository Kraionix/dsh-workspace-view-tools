/**
 * Safe Markdown rendering for the comment read view.
 *
 * The token tree is walked into React elements; raw HTML never reaches the DOM
 * through dangerouslySetInnerHTML. Only http:, https:, and mailto: links keep
 * their href; images render as their alt text and make no request.
 *
 * Math is tokenized before the built-in inline grammar, validated with KaTeX's
 * parse-only entry, and rendered through KaTeX. KaTeX's output is a static
 * span/MathML/SVG vocabulary: the browser converts it to React elements, and
 * the server-render fallback injects the same trusted string directly.
 */

import React from 'react'
import { marked } from 'marked'
import katex from 'katex'

interface MdToken {
  type: string
  raw?: string
  text?: string
  tokens?: MdToken[]
  depth?: number
  ordered?: boolean
  start?: number | string
  items?: MdToken[]
  header?: MdCell[]
  rows?: MdCell[][]
  href?: string
  title?: string | null
  lang?: string
  display?: boolean
}

interface MdCell {
  text?: string
  tokens?: MdToken[]
}

interface ParsingKatex {
  __parse(tex: string, options: Record<string, unknown>): unknown
}

const parsingKatex = katex as typeof katex & ParsingKatex
const h = React.createElement

/** Only absolute http(s) and mailto links survive. */
export function safeHref(href: string | null | undefined): string | undefined {
  if (href === undefined || href === null) return undefined
  const trimmed = href.trim()
  if (!/^(https?:|mailto:)/i.test(trimmed)) return undefined
  try {
    new URL(trimmed)
    return trimmed
  } catch {
    return undefined
  }
}

function inlineText(token: MdToken): string {
  if (token.text !== undefined) return token.text
  return token.raw ?? ''
}

function texParses(value: string, displayMode: boolean): boolean {
  try {
    parsingKatex.__parse(value, { displayMode, strict: 'ignore' })
    return true
  } catch {
    return false
  }
}

function styleObject(css: string): React.CSSProperties {
  const style: Record<string, string> = {}
  for (const declaration of css.split(';')) {
    const colon = declaration.indexOf(':')
    if (colon === -1) continue
    const name = declaration.slice(0, colon).trim()
    if (name === '') continue
    const key = name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())
    style[key] = declaration.slice(colon + 1).trim()
  }
  return style
}

function domToReact(node: ChildNode, key: string): React.ReactNode {
  if (node.nodeType === 3) return node.textContent
  if (node.nodeType !== 1) return null
  const element = node as Element
  const props: Record<string, unknown> = { key }
  for (const attribute of element.attributes) {
    if (attribute.name === 'class') props.className = attribute.value
    else if (attribute.name === 'style') props.style = styleObject(attribute.value)
    else props[attribute.name] = attribute.value
  }
  const children = [...element.childNodes].map((child, index) => domToReact(child, key + '-' + index))
  return children.length === 0
    ? React.createElement(element.localName, props)
    : React.createElement(element.localName, props, ...children)
}

function renderMath(value: string, displayMode: boolean, inline: boolean, key: string): React.ReactNode {
  let html: string
  try {
    html = katex.renderToString(value, { displayMode, throwOnError: true, trust: false, strict: 'ignore' })
  } catch {
    return h('span', { key, className: 'wvt-md-math-error' }, value)
  }
  const className = displayMode ? 'wvt-md-math-block' : 'wvt-md-math'
  if (typeof DOMParser === 'undefined') {
    return h(inline ? 'span' : 'div', { key, className, dangerouslySetInnerHTML: { __html: html } })
  }
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  return h(inline ? 'span' : 'div', { key, className },
    [...parsed.body.childNodes].map((node, index) => domToReact(node, key + '-' + index)))
}

function closingDollar(source: string, from: number, marker: string): number {
  let index = from
  while (index < source.length) {
    const next = source.indexOf(marker, index)
    if (next === -1) return -1
    let slashes = 0
    for (let at = next - 1; at >= 0 && source[at] === '\\'; at -= 1) slashes += 1
    if (slashes % 2 === 0) return next
    index = next + marker.length
  }
  return -1
}

function mathToken(source: string, marker: '$' | '$$'): MdToken | undefined {
  if (!source.startsWith(marker)) return undefined
  const end = closingDollar(source, marker.length, marker)
  if (end === -1) return undefined
  const rawText = source.slice(marker.length, end)
  const text = marker === '$$' ? rawText.trim() : rawText
  if (text === '' || (marker === '$' && (/^\s/.test(text) || /\s$/.test(text)))) return undefined
  if (!texParses(text, marker === '$$')) return undefined
  return { type: 'math', raw: source.slice(0, end + marker.length), text, display: marker === '$$' }
}

const mathBlock = {
  name: 'wvtMathBlock',
  level: 'block' as const,
  start(source: string): number | undefined {
    return source.startsWith('$$') ? 0 : undefined
  },
  tokenizer(source: string): MdToken | undefined {
    return mathToken(source, '$$')
  },
}

const mathInline = {
  name: 'wvtMathInline',
  level: 'inline' as const,
  start(source: string): number | undefined {
    const at = source.indexOf('$')
    return at === -1 ? undefined : at
  },
  tokenizer(source: string): MdToken | undefined {
    return source.startsWith('$$') ? mathToken(source, '$$') : mathToken(source, '$')
  },
}

marked.use({ extensions: [mathBlock, mathInline] as never })

function inline(tokens: readonly MdToken[] | undefined, prefix: string): React.ReactNode {
  if (tokens === undefined || tokens.length === 0) return null
  return tokens.map((token, index) => inlineToken(token, prefix + '-' + index))
}

function inlineToken(token: MdToken, key: string): React.ReactNode {
  switch (token.type) {
    case 'text':
      return token.tokens === undefined
        ? inlineText(token)
        : h(React.Fragment, { key }, inline(token.tokens, key))
    case 'escape':
      return inlineText(token)
    case 'strong':
      return h('strong', { key, className: 'wvt-md-strong' }, inline(token.tokens, key))
    case 'em':
      return h('em', { key, className: 'wvt-md-em' }, inline(token.tokens, key))
    case 'del':
      return h('del', { key, className: 'wvt-md-del' }, inline(token.tokens, key))
    case 'codespan':
      return h('code', { key, className: 'wvt-md-code' }, inlineText(token))
    case 'br':
      return h('br', { key })
    case 'link': {
      const href = safeHref(token.href)
      const children = inline(token.tokens, key)
      return href === undefined
        ? h('span', { key, className: 'wvt-md-link-disabled' }, children)
        : h('a', { key, className: 'wvt-md-link', href, target: '_blank', rel: 'noopener noreferrer' }, children)
    }
    case 'image':
      return h('span', { key, className: 'wvt-md-image-alt' }, inlineText(token))
    case 'html':
      return inlineText(token)
    case 'math':
      return renderMath(token.text ?? '', token.display === true, true, key)
    default:
      return inlineText(token)
  }
}

function blocks(tokens: readonly MdToken[] | undefined, prefix: string): React.ReactNode {
  if (tokens === undefined || tokens.length === 0) return null
  return tokens.map((token, index) => blockToken(token, prefix + '-' + index))
}

function cellContent(cell: MdCell, key: string): React.ReactNode {
  return cell.tokens === undefined ? cell.text ?? '' : inline(cell.tokens, key)
}

function blockToken(token: MdToken, key: string): React.ReactNode {
  switch (token.type) {
    case 'space':
      return null
    case 'paragraph':
      return h('p', { key, className: 'wvt-md-p' }, inline(token.tokens, key))
    case 'text':
      return h('p', { key, className: 'wvt-md-p' }, inline(token.tokens, key))
    case 'heading': {
      const tag = token.depth === 1 ? 'h3' : token.depth === 2 ? 'h4' : 'h5'
      return h(tag, { key, className: 'wvt-md-heading wvt-md-heading-' + (token.depth ?? 1) }, inline(token.tokens, key))
    }
    case 'blockquote':
      return h('blockquote', { key, className: 'wvt-md-quote' }, blocks(token.tokens, key))
    case 'list': {
      const tag = token.ordered === true ? 'ol' : 'ul'
      const start = token.ordered === true && typeof token.start === 'number' ? token.start : undefined
      const items = (token.items ?? []).map((item, index) =>
        h('li', { key: key + '-li-' + index, className: 'wvt-md-li' }, blocks(item.tokens, key + '-li-' + index)))
      return h(tag, start === undefined ? { key, className: 'wvt-md-list' } : { key, className: 'wvt-md-list', start }, items)
    }
    case 'code':
      return h('pre', { key, className: 'wvt-md-pre' }, h('code', { className: 'wvt-md-code' }, token.text ?? ''))
    case 'hr':
      return h('hr', { key, className: 'wvt-md-hr' })
    case 'html':
      return h('p', { key, className: 'wvt-md-p' }, inlineText(token))
    case 'table': {
      const header = (token.header ?? []).map((cell, index) =>
        h('th', { key: key + '-th-' + index, className: 'wvt-md-th' }, cellContent(cell, key + '-th-' + index)))
      const rows = (token.rows ?? []).map((row, rowIndex) =>
        h('tr', { key: key + '-tr-' + rowIndex }, row.map((cell, index) =>
          h('td', { key: key + '-td-' + rowIndex + '-' + index, className: 'wvt-md-td' }, cellContent(cell, key + '-td-' + rowIndex + '-' + index)))))
      return h('div', { key, className: 'wvt-md-table-wrap' },
        h('table', { className: 'wvt-md-table' },
          h('thead', null, h('tr', null, header)),
          h('tbody', null, rows)))
    }
    case 'math':
      return renderMath(token.text ?? '', true, false, key)
    case 'br':
      return h('br', { key })
    default:
      return h('p', { key, className: 'wvt-md-p' }, inlineText(token))
  }
}

export function renderMarkdown(text: string): React.ReactNode {
  if (text.trim() === '') return null
  try {
    // Passing options here replaces marked's extension set; the module-level
    // `marked.use` math extensions must survive, and marked defaults gfm to true.
    const tokens = marked.lexer(text) as unknown as MdToken[]
    return h('div', { className: 'wvt-md' }, blocks(tokens, 'md'))
  } catch {
    return h('div', { className: 'wvt-md' }, h('p', { className: 'wvt-md-p' }, text))
  }
}
