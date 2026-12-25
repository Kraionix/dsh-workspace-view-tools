import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPreviewFocusStore } from '../../src/client/application/preview-focus.ts'

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

function makeStore(): ReturnType<typeof createPreviewFocusStore> {
  return createPreviewFocusStore({ showDelayMs: 5, hideDelayMs: 15 })
}

test('preview focus shows only after hover intent and clears after leaving', async () => {
  const store = makeStore()
  try {
    assert.equal(store.getSnapshot(), null)
    store.hoverEnter({ id: 'pins', labelKey: 'settings.pins' })
    assert.equal(store.getSnapshot(), null, 'show is delayed to avoid flicker while crossing rows')
    await sleep(15)
    assert.deepEqual(store.getSnapshot(), { id: 'pins', labelKey: 'settings.pins' })

    store.hoverEnter({ id: 'indicators', labelKey: 'settings.indicators' })
    await sleep(15)
    assert.equal(store.getSnapshot()?.id, 'indicators')

    store.hoverLeave('pins')
    await sleep(25)
    assert.equal(store.getSnapshot()?.id, 'indicators', 'stale leave for another row is ignored')
    store.hoverLeave('indicators')
    assert.equal(store.getSnapshot()?.id, 'indicators', 'hide is delayed for pointer jitter')
    await sleep(25)
    assert.equal(store.getSnapshot(), null)
  } finally {
    store.dispose()
  }
})

test('preview focus survives a brief leave and does not switch on a quick pass', async () => {
  const store = makeStore()
  try {
    store.hoverEnter({ id: 'pins', labelKey: 'settings.pins' })
    await sleep(15)
    store.hoverLeave('pins')
    store.hoverEnter({ id: 'indicators', labelKey: 'settings.indicators' })
    await sleep(2)
    assert.equal(store.getSnapshot()?.id, 'pins', 'quick crossing keeps the previous preview until the new row settles')
    await sleep(15)
    assert.equal(store.getSnapshot()?.id, 'indicators')
  } finally {
    store.dispose()
  }
})

test('preview focus updates library entries precisely and preserves them on region enter', async () => {
  const store = makeStore()
  try {
    store.hoverEnter({ id: 'palette-editor', labelKey: 'settings.colors', itemIndex: 0 })
    await sleep(15)
    store.hoverItem({ id: 'palette-editor', labelKey: 'settings.colors', itemIndex: 1, itemLabel: 'Rose' })
    assert.equal(store.getSnapshot()?.itemIndex, 1)
    store.hoverEnter({ id: 'palette-editor', labelKey: 'settings.colors', itemIndex: 0 })
    assert.equal(store.getSnapshot()?.itemIndex, 1, 'entering the parent region does not reset the hovered entry')
    store.hoverLeave('palette-editor')
    await sleep(25)
    assert.equal(store.getSnapshot(), null)
  } finally {
    store.dispose()
  }
})

test('preview focus ignores mouse focus and clears when pointer interaction starts', async () => {
  const store = makeStore()
  try {
    store.focusEnter({ id: 'pins', labelKey: 'settings.pins' })
    assert.equal(store.getSnapshot(), null, 'focus from pointer clicks never latches')
    store.setKeyboardMode()
    store.focusEnter({ id: 'pins', labelKey: 'settings.pins' })
    assert.equal(store.getSnapshot()?.id, 'pins')
    store.setPointerMode()
    assert.equal(store.getSnapshot(), null)
    store.focusEnter({ id: 'indicators', labelKey: 'settings.indicators' })
    assert.equal(store.getSnapshot(), null)
    store.setKeyboardMode()
    store.focusEnter({ id: 'indicators', labelKey: 'settings.indicators' })
    store.focusLeave('indicators')
    assert.equal(store.getSnapshot()?.id, 'indicators')
    await sleep(25)
    assert.equal(store.getSnapshot(), null)
  } finally {
    store.dispose()
  }
})

test('preview focus uses the last input: keyboard focus overrides an active hover and hover overrides focus', async () => {
  const store = makeStore()
  try {
    store.hoverEnter({ id: 'pins', labelKey: 'settings.pins' })
    await sleep(15)
    assert.equal(store.getSnapshot()?.id, 'pins')
    store.setKeyboardMode()
    store.focusEnter({ id: 'indicators', labelKey: 'settings.indicators' })
    assert.equal(store.getSnapshot()?.id, 'indicators', 'keyboard focus must not be hidden behind a stationary hover')
    store.hoverEnter({ id: 'archive-hiding', labelKey: 'settings.archiveHiding' })
    await sleep(15)
    assert.equal(store.getSnapshot()?.id, 'archive-hiding', 'pointer hover takes over from keyboard focus')
    store.hoverLeave('archive-hiding')
    await sleep(25)
    assert.equal(store.getSnapshot(), null, 'hover leave clears the preview after pointer interaction')
  } finally {
    store.dispose()
  }
})

test('preview focus clears pending and active targets on release and clear', async () => {
  const store = makeStore()
  try {
    store.hoverEnter({ id: 'pins', labelKey: 'settings.pins' })
    await sleep(15)
    store.release('pins')
    assert.equal(store.getSnapshot(), null)
    store.hoverEnter({ id: 'indicators', labelKey: 'settings.indicators' })
    store.release('indicators')
    await sleep(15)
    assert.equal(store.getSnapshot(), null, 'released pending hover never appears')
    store.setKeyboardMode()
    store.focusEnter({ id: 'indicators', labelKey: 'settings.indicators' })
    store.clear()
    assert.equal(store.getSnapshot(), null)
  } finally {
    store.dispose()
  }
})

test('preview mode always keeps the last target and hover mode clears it', async () => {
  const store = createPreviewFocusStore({ showDelayMs: 5, hideDelayMs: 15, mode: 'always' })
  try {
    assert.equal(store.getSnapshot()?.id, 'pins', 'always mode starts with the default target')
    store.hoverEnter({ id: 'indicators', labelKey: 'settings.indicators' })
    await sleep(15)
    assert.equal(store.getSnapshot()?.id, 'indicators')
    store.hoverLeave('indicators')
    assert.equal(store.getSnapshot()?.id, 'indicators', 'always mode keeps the last target after the pointer leaves')
    await sleep(25)
    assert.equal(store.getSnapshot()?.id, 'indicators')
    store.setMode('hover')
    assert.equal(store.getSnapshot(), null, 'switching to hover mode hides an inactive preview')
    store.hoverEnter({ id: 'pins', labelKey: 'settings.pins' })
    await sleep(15)
    store.setMode('always')
    assert.equal(store.getSnapshot()?.id, 'pins')
    store.release('pins')
    assert.equal(store.getSnapshot()?.id, 'pins', 'releasing the fallback target resets to default pins')
    store.clear()
    assert.equal(store.getSnapshot()?.id, 'pins')
  } finally {
    store.dispose()
  }
})
