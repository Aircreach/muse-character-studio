// client/src/features/library/useCardFlipStage.ts — [State Machine Pattern]
// Manages the 4-phase diagonal multi-spin 3D flip FSM (`idle` -> `entering` -> `live` -> `leaving`)
// and zero-latency video pre-warming for ProfileCard.

import { useCallback, useEffect, useRef, useState } from 'react'

export type SpinPhase = 'idle' | 'entering' | 'live' | 'leaving'

const HOVER_INTENT_MS = 110
const ENTER_DURATION_MS = 920
const ENTER_SWAP_MS = 460
const LEAVE_DURATION_MS = 600
const LEAVE_SWAP_MS = 275
const IDLE_EVICT_MS = 8000

export function useCardFlipStage({
  enabled,
  videoUrl,
}: {
  enabled: boolean
  videoUrl: string | null
}) {
  const [mountLive, setMountLive] = useState(false)
  const [spinPhase, setSpinPhase] = useState<SpinPhase>('idle')
  const [showLiveFace, setShowLiveFace] = useState(false)

  const hoveredRef = useRef(false)
  const spinPhaseRef = useRef<SpinPhase>('idle')
  const intentTimer = useRef<number | null>(null)
  const swapTimer = useRef<number | null>(null)
  const endTimer = useRef<number | null>(null)
  const evictTimer = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const updateSpinPhase = useCallback((next: SpinPhase) => {
    spinPhaseRef.current = next
    setSpinPhase(next)
  }, [])

  const clearTimers = useCallback(() => {
    if (intentTimer.current != null) {
      window.clearTimeout(intentTimer.current)
      intentTimer.current = null
    }
    if (swapTimer.current != null) {
      window.clearTimeout(swapTimer.current)
      swapTimer.current = null
    }
    if (endTimer.current != null) {
      window.clearTimeout(endTimer.current)
      endTimer.current = null
    }
    if (evictTimer.current != null) {
      window.clearTimeout(evictTimer.current)
      evictTimer.current = null
    }
    if (rafRef.current != null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  const scheduleIdleEvict = useCallback(() => {
    if (evictTimer.current != null) window.clearTimeout(evictTimer.current)
    evictTimer.current = window.setTimeout(() => {
      evictTimer.current = null
      if (!hoveredRef.current && spinPhaseRef.current === 'idle') {
        setMountLive(false)
      }
    }, IDLE_EVICT_MS)
  }, [])

  useEffect(() => clearTimers, [clearTimers])

  useEffect(() => {
    if (!mountLive) return
    const onVis = () => {
      const v = videoRef.current
      if (!v) return
      if (document.hidden) v.pause()
      else if (hoveredRef.current) void v.play().catch(() => undefined)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [mountLive])

  const ensureVideoPlaying = useCallback(() => {
    const v = videoRef.current
    if (v && v.paused) {
      void v.play().catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    if (mountLive && hoveredRef.current) {
      ensureVideoPlaying()
    }
  }, [mountLive, videoUrl, ensureVideoPlaying])

  const startDiagonalEnter = useCallback(() => {
    if (!hoveredRef.current) return
    if (spinPhaseRef.current === 'entering' || spinPhaseRef.current === 'live') return
    clearTimers()
    ensureVideoPlaying()

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      if (!hoveredRef.current) return
      updateSpinPhase('entering')

      swapTimer.current = window.setTimeout(() => {
        swapTimer.current = null
        if (!hoveredRef.current) return
        ensureVideoPlaying()
        setShowLiveFace(true)
      }, ENTER_SWAP_MS)

      endTimer.current = window.setTimeout(() => {
        endTimer.current = null
        if (!hoveredRef.current) return
        ensureVideoPlaying()
        updateSpinPhase('live')
      }, ENTER_DURATION_MS)
    })
  }, [clearTimers, ensureVideoPlaying, updateSpinPhase])

  const onPointerEnter = useCallback(() => {
    if (!enabled) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    hoveredRef.current = true
    clearTimers()

    if (!mountLive) setMountLive(true)
    else ensureVideoPlaying()

    intentTimer.current = window.setTimeout(() => {
      intentTimer.current = null
      if (hoveredRef.current) startDiagonalEnter()
    }, HOVER_INTENT_MS)
  }, [clearTimers, enabled, ensureVideoPlaying, mountLive, startDiagonalEnter])

  const onPointerLeave = useCallback(() => {
    hoveredRef.current = false
    clearTimers()

    if (spinPhaseRef.current === 'idle') {
      videoRef.current?.pause()
      setShowLiveFace(false)
      scheduleIdleEvict()
      return
    }

    updateSpinPhase('leaving')

    swapTimer.current = window.setTimeout(() => {
      swapTimer.current = null
      if (!hoveredRef.current) setShowLiveFace(false)
    }, LEAVE_SWAP_MS)

    endTimer.current = window.setTimeout(() => {
      endTimer.current = null
      if (!hoveredRef.current) {
        updateSpinPhase('idle')
        setShowLiveFace(false)
        const v = videoRef.current
        if (v) {
          v.pause()
          try {
            v.currentTime = 0
          } catch {
            /* ignore */
          }
        }
        scheduleIdleEvict()
      }
    }, LEAVE_DURATION_MS)
  }, [clearTimers, scheduleIdleEvict, updateSpinPhase])

  return {
    mountLive,
    spinPhase,
    showLiveFace,
    isExpanded: spinPhase === 'entering' || spinPhase === 'live',
    videoRef,
    ensureVideoPlaying,
    onPointerEnter,
    onPointerLeave,
  }
}
