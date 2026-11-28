// client/src/core/store/ui-prefs.store.ts — Live appearance preferences store + metadata registry.

import { useCallback, useSyncExternalStore } from 'react'
import { createPersistedStore } from './create-persisted-store'

export type RadiusPreset = 'sharp' | 'refined' | 'soft'
export type DepthPreset = 'flat' | 'sculpted' | 'deep'
export type CardScalePreset = 'compact' | 'standard' | 'large'
export type FontFamilyPreset = 'modern' | 'editorial' | 'mono'
export type FontSizePreset = 'sm' | 'md' | 'lg'

export interface UiPrefs {
  radius: RadiusPreset
  depth: DepthPreset
  cardScale: CardScalePreset
  fontFamily: FontFamilyPreset
  fontSize: FontSizePreset
  ambientFx: boolean
}

export const DEFAULT_UI_PREFS: UiPrefs = {
  radius: 'refined',
  depth: 'sculpted',
  cardScale: 'standard',
  fontFamily: 'modern',
  fontSize: 'md',
  ambientFx: true,
}

export const UI_PREF_LABELS = {
  cardScale: { compact: '紧凑 S', standard: '标准 M', large: '展陈 L' },
  radius: { sharp: '锐利 0px', refined: '精致微圆', soft: '柔润画廊' },
  depth: { flat: '极简平面', sculpted: '雕琢质感', deep: '深邃浮雕' },
  fontFamily: { modern: '现代黑体', editorial: '艺廊衬线', mono: '精密等宽' },
  fontSize: { sm: '精炼 12.5px', md: '标准 13.5px', lg: '舒展 15px' },
} as const

function sanitizePrefs(raw: unknown): UiPrefs {
  if (!raw || typeof raw !== 'object') return DEFAULT_UI_PREFS
  const obj = raw as Record<string, unknown>
  return {
    radius:
      obj.radius === 'sharp' || obj.radius === 'refined' || obj.radius === 'soft'
        ? obj.radius
        : DEFAULT_UI_PREFS.radius,
    depth:
      obj.depth === 'flat' || obj.depth === 'sculpted' || obj.depth === 'deep'
        ? obj.depth
        : DEFAULT_UI_PREFS.depth,
    cardScale:
      obj.cardScale === 'compact' || obj.cardScale === 'standard' || obj.cardScale === 'large'
        ? obj.cardScale
        : DEFAULT_UI_PREFS.cardScale,
    fontFamily:
      obj.fontFamily === 'modern' || obj.fontFamily === 'editorial' || obj.fontFamily === 'mono'
        ? obj.fontFamily
        : DEFAULT_UI_PREFS.fontFamily,
    fontSize:
      obj.fontSize === 'sm' || obj.fontSize === 'md' || obj.fontSize === 'lg'
        ? obj.fontSize
        : DEFAULT_UI_PREFS.fontSize,
    ambientFx: typeof obj.ambientFx === 'boolean' ? obj.ambientFx : DEFAULT_UI_PREFS.ambientFx,
  }
}

function syncPrefsToDom(next: UiPrefs): void {
  if (typeof document === 'undefined') return
  const doc = document.documentElement
  doc.dataset.radius = next.radius
  doc.dataset.depth = next.depth
  doc.dataset.cardScale = next.cardScale
  doc.dataset.fontFamily = next.fontFamily
  doc.dataset.fontSize = next.fontSize
  doc.dataset.ambientFx = next.ambientFx ? 'on' : 'off'
}

const uiPrefsStore = createPersistedStore<UiPrefs>({
  storageKey: 'mcs-ui-prefs',
  defaultValue: DEFAULT_UI_PREFS,
  deserialize: (raw) => (raw ? sanitizePrefs(JSON.parse(raw)) : DEFAULT_UI_PREFS),
  onApply: syncPrefsToDom,
})

export const applyUiPrefs = (next: UiPrefs) => uiPrefsStore.set(next)
export const initSavedUiPrefs = () => uiPrefsStore.init()

export function useUiPrefs() {
  const prefs = useSyncExternalStore(
    uiPrefsStore.subscribe,
    uiPrefsStore.getSnapshot,
    uiPrefsStore.getServerSnapshot,
  )

  const updatePrefs = useCallback((patch: Partial<UiPrefs>) => {
    uiPrefsStore.update((current) => ({ ...current, ...patch }))
  }, [])

  const resetPrefs = useCallback(() => {
    uiPrefsStore.reset()
  }, [])

  return { prefs, updatePrefs, resetPrefs }
}
