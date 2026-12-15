import assert from 'node:assert/strict'
import { test } from 'node:test'
import { viewPolicy } from '../../src/client/domain/view-policy.ts'

test('view policy makes the three DSH modes explicit', () => {
  const tree = viewPolicy('workspace-tree')
  assert.deepEqual(
    [tree.nest, tree.aggregate, tree.statusTree, tree.archiveAncestors, tree.pinScope, tree.rootIndicator],
    [true, true, true, true, 'siblings', 'path-roots'],
  )

  const list = viewPolicy('workspace')
  assert.deepEqual(
    [list.nest, list.aggregate, list.statusTree, list.archiveAncestors, list.pinScope, list.rootIndicator],
    [false, false, false, false, 'global', 'all'],
  )

  const flat = viewPolicy('flat')
  assert.equal(flat.decorate, false)
  assert.equal(flat.pinScope, 'none')
  assert.equal(flat.statusTree, false)
  assert.equal(flat.rootIndicator, 'none')
})
