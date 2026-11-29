// client/src/core/store/theme.store.ts — [Strategy / Registry + Observer Pattern]
// Single source of truth for all 3 brand visual worlds (blackrock / daylight / nocturne),
// their metadata, color tokens, wavefront iris transitions, and React subscription hook.

import { useCallback, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

export type BrandTheme = 'daylight' | 'nocturne' | 'blackrock'
export type ThemeOrigin = { x: number; y: number }

export interface ThemeDescriptor {
  readonly value: BrandTheme
  readonly label: string
  readonly title: string
  readonly desc: string
  readonly brandSubtitle: string
  readonly vaultEyebrow: string
  readonly colophon: string
  readonly ghostLabel: string | null
  readonly isDark: boolean
  readonly metaColor: string
  readonly swatches: readonly [string, string]
  readonly wave: { readonly ring: string; readonly glow: string }
}

export const THEME_REGISTRY: Readonly<Record<BrandTheme, ThemeDescriptor>> = {
  daylight: {
    value: 'daylight',
    label: '白昼',
    title: 'Daylight · 博物馆棉纸画廊',
    desc: '棉纸美术馆',
    brandSubtitle: 'CHARACTER STUDIO',
    vaultEyebrow: 'MUSE // CHARACTER ARCHIVE',
    colophon: 'MUSE CHARACTER STUDIO // EDITION III',
    ghostLabel: null,
    isDark: false,
    metaColor: '#F5F3EF',
    swatches: ['#FAF8F5', '#1456E0'],
    wave: { ring: 'rgba(20, 86, 224, 0.55)', glow: 'rgba(20, 86, 224, 0.25)' },
  },
  nocturne: {
    value: 'nocturne',
    label: '暗房',
    title: 'Nocturne · 徕卡银盐暗房',
    desc: '银盐暖金',
    brandSubtitle: 'SILVER-GELATIN DARKROOM',
    vaultEyebrow: 'MUSE // CHARACTER ARCHIVE',
    colophon: 'MUSE CHARACTER STUDIO // EDITION III',
    ghostLabel: 'NOCTURNE',
    isDark: true,
    metaColor: '#070709',
    swatches: ['#0B0B0E', '#D4A76A'],
    wave: { ring: 'rgba(212, 167, 106, 0.85)', glow: 'rgba(212, 167, 106, 0.38)' },
  },
  blackrock: {
    value: 'blackrock',
    label: '黑岩',
    title: 'Aircreach ★ [Black Rock]',
    desc: '虚空蓝焰',
    brandSubtitle: 'AIRCREACH // BLACK★ROCK',
    vaultEyebrow: 'AIRCREACH // CHARACTER VAULT',
    colophon: 'AIRCREACH ★ [BLACK ROCK] // ARCHIVE',
    ghostLabel: 'BLACK★ROCK',
    isDark: true,
    metaColor: '#03050A',
    swatches: ['#04070D', '#00B8FF'],
    wave: { ring: 'rgba(0, 184, 255, 0.92)', glow: 'rgba(0, 184, 255, 0.45)' },
  },
}

export const THEME_OPTIONS_TOPBAR: readonly ThemeDescriptor[] = [
  THEME_REGISTRY.daylight,
  THEME_REGISTRY.nocturne,
  THEME_REGISTRY.blackrock,
]

export const THEME_OPTIONS_DRAWER: readonly ThemeDescriptor[] = [
  THEME_REGISTRY.blackrock,
  THEME_REGISTRY.daylight,
  THEME_REGISTRY.nocturne,
]

const THEME_STORAGE_KEY = 'mcs-ui-theme'
const listeners = new Set<() => void>()

type DocumentWithVT = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>
    finished: Promise<void>
  }
}

export function normalizeTheme(raw: string | null | undefined): BrandTheme {
  if (raw === 'daylight' || raw === 'light') return 'daylight'
  if (raw === 'nocturne' || raw === 'dark') return 'nocturne'
  return 'blackrock'
}

function getSnapshot(): BrandTheme {
  if (typeof document === 'undefined') return 'blackrock'
  return normalizeTheme(document.documentElement.dataset.theme)
}

function getServerSnapshot(): BrandTheme {
  return 'blackrock'
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function applyTheme(theme: BrandTheme): void {
  if (typeof document === 'undefined') return
  const desc = THEME_REGISTRY[theme]
  document.documentElement.dataset.theme = theme
  document.documentElement.classList.toggle('dark', desc.isDark)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', desc.metaColor)
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    /* ignore private mode */
  }
  for (const listener of listeners) listener()
}

function spawnIrisWavefront(next: BrandTheme, x: number, y: number, endRadius: number) {
  // Fixed 240x240px GPU texture scaled up via transform (200x less VRAM than a 3400px DOM circle)
  const BASE_SIZE = 240
  const maxScale = Math.max(1, (endRadius * 2) / BASE_SIZE)
  const wave = document.createElement('div')
  const palette = THEME_REGISTRY[next].wave
  wave.className = 'theme-iris-wave'
  wave.style.left = `${x}px`
  wave.style.top = `${y}px`
  wave.style.width = `${BASE_SIZE}px`
  wave.style.height = `${BASE_SIZE}px`
  wave.style.setProperty('--wave-ring', palette.ring)
  wave.style.setProperty('--wave-glow', palette.glow)
  document.body.appendChild(wave)

  const anim = wave.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.08)', opacity: 0.9 },
      { transform: `translate(-50%, -50%) scale(${(maxScale * 0.62).toFixed(2)})`, opacity: 0.62, offset: 0.62 },
      { transform: `translate(-50%, -50%) scale(${maxScale.toFixed(2)})`, opacity: 0 },
    ],
    {
      duration: 500,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'forwards',
    },
  )
  anim.onfinish = () => wave.remove()
  anim.oncancel = () => wave.remove()
}

export function transitionTheme(next: BrandTheme, origin?: ThemeOrigin): void {
  if (typeof document === 'undefined') return
  if (getSnapshot() === next) return

  const doc = document as DocumentWithVT
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  if (reduced) {
    applyTheme(next)
    return
  }

  const x = origin?.x ?? window.innerWidth - 140
  const y = origin?.y ?? 28
  const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

  if (!doc.startViewTransition) {
    applyTheme(next)
    spawnIrisWavefront(next, x, y, endRadius)
    return
  }

  document.documentElement.classList.add('theme-transitioning')
  const transition = doc.startViewTransition(() => {
    flushSync(() => {
      applyTheme(next)
    })
  })

  transition.ready
    .then(() => {
      spawnIrisWavefront(next, x, y, endRadius)
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
        },
        {
          duration: 560,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
    .catch(() => undefined)

  transition.finished
    .finally(() => {
      document.documentElement.classList.remove('theme-transitioning')
    })
    .catch(() => undefined)
}

export function initSavedTheme(): void {
  try {
    applyTheme(normalizeTheme(localStorage.getItem(THEME_STORAGE_KEY)))
  } catch {
    applyTheme('blackrock')
  }
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const descriptor = THEME_REGISTRY[theme]
  const dark = descriptor.isDark

  const setTheme = useCallback((next: BrandTheme, origin?: ThemeOrigin) => {
    transitionTheme(next, origin)
  }, [])

  const cycleTheme = useCallback((origin?: ThemeOrigin) => {
    const order: BrandTheme[] = ['blackrock', 'daylight', 'nocturne']
    const idx = order.indexOf(getSnapshot())
    transitionTheme(order[(idx + 1) % order.length], origin)
  }, [])

  return { theme, descriptor, dark, setTheme, cycleTheme }
}
