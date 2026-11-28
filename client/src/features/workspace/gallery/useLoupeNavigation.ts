// client/src/features/workspace/gallery/useLoupeNavigation.ts — Keyboard & wheel navigation hook for Loupe mode.

import { useEffect, useRef, type RefObject } from 'react'
import type { StateDefinition } from '../../../../../shared'

export function useLoupeNavigation({
  enabled,
  suspended,
  splitCompare,
  defs,
  selectedStateKey,
  carouselRef,
  filmDeckRef,
  filmstripRef,
  onSelectState,
  onSyncFilmEdges,
}: {
  enabled: boolean
  suspended: boolean
  splitCompare: boolean
  defs: StateDefinition[]
  selectedStateKey: string
  carouselRef: RefObject<HTMLDivElement | null>
  filmDeckRef: RefObject<HTMLDivElement | null>
  filmstripRef: RefObject<HTMLDivElement | null>
  onSelectState: (stateKey: string, dir: 'next' | 'prev') => void
  onSyncFilmEdges: () => void
}) {
  const carouselWheelLockRef = useRef(0)
  const filmWheelLockRef = useRef(0)

  // Keyboard ← / → scrubbing
  useEffect(() => {
    if (!enabled || defs.length === 0) return
    const onKey = (e: KeyboardEvent) => {
      if (suspended) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idx = defs.findIndex((item) => item.stateKey === selectedStateKey)
        if (idx === -1) return
        const nextIdx =
          e.key === 'ArrowRight' ? Math.min(defs.length - 1, idx + 1) : Math.max(0, idx - 1)
        if (nextIdx !== idx) {
          onSelectState(defs[nextIdx].stateKey, nextIdx > idx ? 'next' : 'prev')
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [defs, enabled, onSelectState, selectedStateKey, suspended])

  // Mouse wheel pagination on stacked Loupe carousel & bottom filmstrip deck
  useEffect(() => {
    if (!enabled || defs.length === 0) return

    const stepByWheel = (delta: number, lockRef: { current: number }): boolean => {
      const idx = defs.findIndex((item) => item.stateKey === selectedStateKey)
      if (idx === -1) return false
      const dir = delta > 0 ? 1 : -1
      const nextIdx = idx + dir
      if (nextIdx < 0 || nextIdx >= defs.length) return false
      const now = Date.now()
      if (now - lockRef.current >= 260) {
        lockRef.current = now
        onSelectState(defs[nextIdx].stateKey, dir > 0 ? 'next' : 'prev')
      }
      return true
    }

    const carouselEl = carouselRef.current
    const onCarouselWheel = (e: WheelEvent) => {
      if (splitCompare || suspended) return
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (Math.abs(delta) < 18) return
      if (stepByWheel(delta, carouselWheelLockRef)) e.preventDefault()
    }

    const deckEl = filmDeckRef.current
    const onFilmDeckWheel = (e: WheelEvent) => {
      if (suspended) return
      const strip = filmstripRef.current
      if (!strip) return
      const hasOverflow = strip.scrollWidth > strip.clientWidth + 4
      if (hasOverflow) {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
          window.setTimeout(onSyncFilmEdges, 180)
          return
        }
        if (Math.abs(e.deltaY) < 2) return
        e.preventDefault()
        const isDiscreteWheel = e.deltaMode !== 0 || Math.abs(e.deltaY) >= 48
        strip.scrollBy({
          left: isDiscreteWheel ? Math.sign(e.deltaY) * 260 : e.deltaY * 1.25,
          behavior: isDiscreteWheel ? 'smooth' : 'auto',
        })
        window.setTimeout(onSyncFilmEdges, 240)
        return
      }
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (Math.abs(delta) < 18) return
      if (stepByWheel(delta, filmWheelLockRef)) e.preventDefault()
    }

    carouselEl?.addEventListener('wheel', onCarouselWheel, { passive: false })
    deckEl?.addEventListener('wheel', onFilmDeckWheel, { passive: false })
    return () => {
      carouselEl?.removeEventListener('wheel', onCarouselWheel)
      deckEl?.removeEventListener('wheel', onFilmDeckWheel)
    }
  }, [
    carouselRef,
    defs,
    enabled,
    filmDeckRef,
    filmstripRef,
    onSelectState,
    onSyncFilmEdges,
    selectedStateKey,
    splitCompare,
    suspended,
  ])
}
