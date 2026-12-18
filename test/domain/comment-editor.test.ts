import assert from 'node:assert/strict'
import { test } from 'node:test'
import { markdownTokensText, tokenizeMarkdown } from '../../src/client/domain/markdown-highlight.ts'
import { applyMarkdownFormat, commentFilename } from '../../src/client/application/comment-editing.ts'
import { isAcceptedCommentFilename, validateCommentFileBytes } from '../../src/client/domain/comment-file.ts'
import { commentByteLimit } from '../../src/shared/text.ts'

test('markdown highlight tokenizer preserves the exact input and classifies constructs', () => {
  const samples = [
    '',
    'plain text',
    '# Heading\n\nSome **bold** and *italic* text with `code` and [link](https://example.com).\n',
    '- item one\n- item two\n> quote\n| a | b |\n| - | - |\n',
    '```ts\nconst x = 1\n```\nafter\n',
    'unclosed \*\*markers and 😀 family 👨‍👩‍👧‍👦\r\nline',
    'no trailing newline',
  ]
  for (const sample of samples) {
    const tokens = tokenizeMarkdown(sample)
    assert.equal(markdownTokensText(tokens), sample)
  }
  const kinds = (text: string): string[] => tokenizeMarkdown(text).map(token => token.kind)
  assert.ok(kinds('# Title\n').includes('heading'))
  assert.ok(kinds('- item\n').includes('list'))
  assert.ok(kinds('> quote\n').includes('quote'))
  assert.ok(kinds('| a | b |\n').includes('table'))
  assert.ok(kinds('```\ncode\n```\n').includes('fence'))
  assert.ok(kinds('```\ncode\n```\n').includes('code'))
  assert.ok(kinds('**b** *i* `c` [l](u)').includes('bold'))
  assert.ok(kinds('**b** *i* `c` [l](u)').includes('italic'))
  assert.ok(kinds('**b** *i* `c` [l](u)').includes('inlineCode'))
  assert.ok(kinds('**b** *i* `c` [l](u)').includes('link'))
})

test('markdown formatting helpers wrap and prefix selections deterministically', () => {
  assert.deepEqual(applyMarkdownFormat('hello', 0, 5, 'bold'), { text: '**hello**', selectionStart: 2, selectionEnd: 7 })
  assert.deepEqual(applyMarkdownFormat('hello', 1, 4, 'italic'), { text: 'h*ell*o', selectionStart: 2, selectionEnd: 5 })
  assert.deepEqual(applyMarkdownFormat('hello', 0, 0, 'inlineCode'), { text: '``hello', selectionStart: 1, selectionEnd: 1 })
  assert.equal(applyMarkdownFormat('one\ntwo', 0, 7, 'heading1').text, '# one\n# two')
  assert.equal(applyMarkdownFormat('one\ntwo', 0, 7, 'heading2').text, '## one\n## two')
  assert.equal(applyMarkdownFormat('one\ntwo', 0, 7, 'heading3').text, '### one\n### two')
  assert.equal(applyMarkdownFormat('## one\ntwo', 0, 10, 'paragraph').text, 'one\ntwo')
  assert.equal(applyMarkdownFormat('one\ntwo', 0, 7, 'bulletList').text, '- one\n- two')
  assert.equal(applyMarkdownFormat('- one\n- two', 0, 11, 'bulletList').text, 'one\ntwo')
  assert.equal(applyMarkdownFormat('one\ntwo', 0, 7, 'quote').text, '> one\n> two')
  assert.equal(applyMarkdownFormat('> one\n> two', 0, 11, 'quote').text, 'one\ntwo')
  const code = applyMarkdownFormat('abc', 0, 3, 'codeBlock')
  assert.equal(code.text, '```\nabc\n```')
  assert.equal(code.text.slice(code.selectionStart, code.selectionEnd), 'abc')
  const link = applyMarkdownFormat('label', 0, 5, 'link')
  assert.equal(link.text, '[label]()')
  assert.equal(link.selectionStart, 8)
  assert.equal(link.selectionEnd, 8)
  assert.deepEqual(applyMarkdownFormat('', 0, 0, 'bold'), { text: '****', selectionStart: 2, selectionEnd: 2 })
  assert.deepEqual(applyMarkdownFormat('', 0, 0, 'italic'), { text: '**', selectionStart: 1, selectionEnd: 1 })
  assert.deepEqual(applyMarkdownFormat('', 0, 0, 'link'), { text: '[]()', selectionStart: 3, selectionEnd: 3 })
  assert.deepEqual(applyMarkdownFormat('', 0, 0, 'codeBlock'), { text: '```\n\n```', selectionStart: 4, selectionEnd: 4 })
  assert.equal(commentFilename('My / Project: One?'), 'My - Project- One-.md')
  assert.equal(commentFilename('   '), 'workspace-comment.md')
})

test('comment file validation checks type, UTF-8, size, BOM, and content limits', () => {
  const encode = (text: string): Uint8Array => new TextEncoder().encode(text)
  assert.equal(isAcceptedCommentFilename('note.md'), true)
  assert.equal(isAcceptedCommentFilename('note.MARKDOWN'), true)
  assert.equal(isAcceptedCommentFilename('note.txt'), true)
  assert.equal(isAcceptedCommentFilename('note.pdf'), false)
  assert.deepEqual(validateCommentFileBytes(encode('\uFEFFhello'), 'note.md', 256), { ok: true, text: 'hello' })
  assert.equal(validateCommentFileBytes(encode('hi'), 'note.pdf', 256).ok, false)
  assert.equal(validateCommentFileBytes(new Uint8Array([0xff, 0xfe, 0xfd]), 'note.md', 256).ok, false)
  assert.equal(validateCommentFileBytes(encode('   '), 'note.md', 256).ok, false)
  const errorOf = (result: ReturnType<typeof validateCommentFileBytes>): string | undefined => result.ok ? undefined : result.error
  assert.equal(errorOf(validateCommentFileBytes(encode('a'.repeat(257)), 'note.md', 256)), 'overLimit')
  assert.equal(errorOf(validateCommentFileBytes(encode('bad\u0000'), 'note.md', 256)), 'control')
  const bytes = new Uint8Array(commentByteLimit(256) + 1)
  assert.equal(errorOf(validateCommentFileBytes(bytes, 'note.md', 256)), 'size')
})
