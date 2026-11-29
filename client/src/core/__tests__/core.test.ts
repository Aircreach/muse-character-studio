import { describe, expect, test } from 'bun:test'
import {
  AUDITED_CAPABILITIES,
  SETTINGS_FIELDS,
  SETTINGS_FIELD_SPECS,
  SETTINGS_GROUPS,
  buildCapabilities,
  groupStateDefinitions,
  projectStateDefinitions,
  reconcileRuntimeAssetsResult,
  type StateDefinition,
} from '../../../../shared'
import { encodeFilesForTransport } from '../api/client'
import { createDefaultCommandRegistry } from '../commands/command-registry'
import { createMediaPreloader } from '../media/media-preloader'
import { frameScheduler } from '../motion'
import { clearNotices, pushNotice } from '../store/notices.store'
import { getViewKey, studioUiActions } from '../store/studio-ui.store'
import { formatIndex, formatShortId, formatTimecode, getErrorMessage } from '../utils/format'
import { formatTagsText, parseTagsText } from '../utils/tags'
import { mediaKindFromUrl, sourceFromAsset, sourceFromCoverUrl } from '../../ui/media/media-source'

describe('Shared Settings Schema Integrity', () => {
  test('all 33 settings fields match uniquely across GROUPS and FIELD_SPECS', () => {
    const groupKeys = SETTINGS_GROUPS.flatMap((g) => g.fields.map((f) => f.key))
    const specKeys = SETTINGS_FIELD_SPECS.map((s) => s.key)
    const columns = SETTINGS_FIELD_SPECS.map((s) => s.column)

    expect(SETTINGS_FIELDS.length).toBe(33)
    expect(new Set(groupKeys).size).toBe(33)
    expect(new Set(specKeys).size).toBe(33)
    expect(new Set(columns).size).toBe(33)
    expect([...groupKeys].sort()).toEqual([...specKeys].sort())
  })
})

describe('Frontend Core Utilities & Transport Encoding', () => {
  test('parseTagsText splits mixed delimiters and enforces max 12 tags', () => {
    expect(parseTagsText('原作、战斗, 冷淡  黑岩')).toEqual(['原作', '战斗', '冷淡', '黑岩'])
    expect(formatTagsText(['原作', '战斗'])).toBe('原作、战斗')
    const many = Array.from({ length: 20 }, (_, i) => `t${i}`).join(',')
    expect(parseTagsText(many).length).toBe(12)
  })

  test('format helpers handle edge cases cleanly', () => {
    expect(formatTimecode(65.9)).toBe('01:05')
    expect(formatTimecode(-1)).toBe('00:00')
    expect(formatTimecode(Number.NaN)).toBe('00:00')
    expect(formatShortId('01a21748-2923-7000-b4c7-8fae8e6bc980')).toBe('6BC980')
    expect(formatIndex(3)).toBe('03')
    expect(getErrorMessage(new Error('boom'))).toBe('boom')
    expect(getErrorMessage('x', 'fallback')).toBe('fallback')
  })

  test('encodeFilesForTransport converts File/Blob fields into dataBase64 + mimeType', async () => {
    const blob = new Blob(['hello'], { type: 'image/png' })
    const encoded = (await encodeFilesForTransport({ profileId: 'p1', file: blob, select: true })) as {
      profileId: string
      dataBase64: string
      mimeType: string
      select: boolean
      file?: unknown
    }
    expect(encoded.profileId).toBe('p1')
    expect(encoded.select).toBe(true)
    expect(encoded.mimeType).toBe('image/png')
    expect(encoded.dataBase64).toBe(btoa('hello'))
    expect(encoded.file).toBeUndefined()
  })

  test('CommandRegistry resolves profiles, views, themes, and filters by query', () => {
    const registry = createDefaultCommandRegistry()
    const ctx = {
      profiles: [
        {
          id: 'p1',
          name: '黑岩射手',
          subtitle: '原作人格',
          description: null,
          coverAssetId: null,
          settingsId: null,
          galleryId: null,
          tags: [],
          favorite: true,
          createdAt: '',
          updatedAt: '',
          archivedAt: null,
        },
      ],
      activeProfileId: 'p1',
      currentTheme: 'blackrock' as const,
      onNavigate: () => undefined,
      onOpenPrefs: () => undefined,
      onSelectTheme: () => undefined,
    }

    const all = registry.resolve(ctx, '')
    expect(all.length).toBe(8)
    const filtered = registry.resolve(ctx, '黑岩')
    expect(filtered.some((c) => c.id === 'p1')).toBe(true)
    expect(filtered.some((c) => c.id === 'theme-blackrock')).toBe(true)
  })

  test('media-source helpers detect types and pair runtimeBase darkUrl', () => {
    expect(mediaKindFromUrl('/assets/a.mp4')).toBe('video')
    expect(mediaKindFromUrl('/assets/a.webp')).toBe('image')
    expect(mediaKindFromUrl('/assets/a.txt')).toBeNull()

    const fromAsset = sourceFromAsset({ url: '/assets/1/a.webm', mediaType: 'video' })
    expect(fromAsset?.kind).toBe('video')

    const runtimeBase = {
      kind: 'image' as const,
      url: '/assets/runtime-media/base.webp',
      darkUrl: '/assets/runtime-media/base-dark.webp',
      label: '基础形象',
      alt: 'base',
    }
    const paired = sourceFromCoverUrl('/assets/runtime/base.webp', '封面', runtimeBase)
    expect(paired?.darkUrl).toBe('/assets/runtime-media/base-dark.webp')
    expect(paired?.alt).toBe('封面')
  })

  test('shared capability projection and media reconciliation stay consistent across shrink/expand', () => {
    const shrunkCaps = buildCapabilities({
      ...AUDITED_CAPABILITIES,
      runtimeStates: [
        { stateKey: 'idle', name: '待机', kind: '视频' },
        { stateKey: 'custom_new', name: '新状态', kind: '视频' },
      ],
    })
    expect(shrunkCaps.availableStates).toEqual(['idle', 'custom_new'])

    const dbDefs: StateDefinition[] = [
      { id: '1', stateKey: 'base', name: '基础', description: '', required: true, configurable: true, runtimeStateKey: null, sortOrder: 0 },
      { id: '2', stateKey: 'idle', name: '待机', description: '', required: false, configurable: false, runtimeStateKey: 'idle', sortOrder: 1 },
      { id: '3', stateKey: 'working', name: '工作', description: '', required: false, configurable: false, runtimeStateKey: 'working', sortOrder: 2 },
      { id: '4', stateKey: 'thinking', name: '思考', description: '', required: false, configurable: false, runtimeStateKey: null, sortOrder: 3 },
    ]

    const projected = projectStateDefinitions(dbDefs, shrunkCaps)
    const grouped = groupStateDefinitions(projected)
    expect(grouped.base.map((d) => d.stateKey)).toEqual(['base'])
    expect(grouped.runtime.map((d) => d.stateKey)).toEqual(['idle', 'custom_new'])
    expect(grouped.retired.map((d) => d.stateKey)).toEqual(['working'])
    expect(grouped.concept.map((d) => d.stateKey)).toEqual(['thinking'])

    // Legacy RuntimeAssetsResult payload (only `items`) reconciles cleanly against shrunkCaps
    const reconciled = reconcileRuntimeAssetsResult(
      {
        baseImageUrl: '/assets/runtime-media/base.webp',
        baseSha256: null,
        stateFrames: {},
        items: [
          { stateKey: 'base', kind: 'image', url: '/base.webp', posterUrl: null, darkUrl: null, label: 'base' },
          { stateKey: 'idle', kind: 'video', url: '/idle.mp4', posterUrl: null, darkUrl: null, label: 'idle' },
          { stateKey: 'working', kind: 'video', url: '/working.mp4', posterUrl: null, darkUrl: null, label: 'working' },
        ],
      },
      shrunkCaps,
    )
    expect(reconciled.baseItem?.stateKey).toBe('base')
    expect(reconciled.matchedStates).toEqual(['idle'])
    expect(reconciled.missingStates).toEqual(['custom_new'])
    expect(reconciled.unmatchedItems.map((i) => i.stateKey)).toEqual(['working'])
  })

  test('FrameScheduler manages task wake/sleep/dispose cleanly', () => {
    const handle = frameScheduler.register(() => false)
    expect(handle.isActive()).toBe(false)
    handle.wake()
    expect(handle.isActive()).toBe(true)
    expect(frameScheduler.activeTaskCount).toBeGreaterThanOrEqual(1)
    handle.sleep()
    expect(handle.isActive()).toBe(false)
    handle.dispose()
    expect(handle.isActive()).toBe(false)
  })

  test('studioUiActions and notices store transition cleanly without side-effect leaks', () => {
    studioUiActions.reset()
    expect(getViewKey({ kind: 'home' })).toBe('home')
    expect(getViewKey({ kind: 'workspace', id: 'p1' })).toBe('workspace:p1')
    studioUiActions.navigate({ kind: 'library' })
    studioUiActions.toggleCommand()
    studioUiActions.togglePrefs()
    studioUiActions.reset()

    clearNotices()
    pushNotice('测试通知')
    clearNotices()
  })

  test('MediaPreloader deduplicates requests and enforces LRU eviction cap', () => {
    const loaded: string[] = []
    const preloader = createMediaPreloader(2, (url) => loaded.push(url))
    preloader.warm('/assets/runtime-media/idle.mp4', 'video')
    preloader.warm('/assets/runtime-media/idle.mp4', 'video')
    preloader.warm('/assets/runtime-media/waking.mp4', 'video')
    expect(loaded).toEqual(['/assets/runtime-media/idle.mp4', '/assets/runtime-media/waking.mp4'])
    expect(preloader.size()).toBe(2)

    // Touch idle so waking becomes LRU, then insert working -> waking evicted
    preloader.warm('/assets/runtime-media/idle.mp4', 'video')
    preloader.warm('/assets/runtime-media/working.mp4', 'video')
    expect(preloader.has('/assets/runtime-media/idle.mp4')).toBe(true)
    expect(preloader.has('/assets/runtime-media/working.mp4')).toBe(true)
    expect(preloader.has('/assets/runtime-media/waking.mp4')).toBe(false)
    preloader.clear()
    expect(preloader.size()).toBe(0)
  })
})
