// client/src/features/exhibition/useStageParallax.ts — Event-driven idle-sleeping rAF parallax & telemetry hook.

import { useEffect, type RefObject } from 'react'

export function useStageParallax({
  stageRef,
  telemetryRef,
  resetKey,
}: {
  stageRef: RefObject<HTMLElement | null>
  telemetryRef: RefObject<HTMLSpanElement | null>
  resetKey?: string
}) {
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let rafId = 0
    let lastTelemetry = ''

    const fmt = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}`

    const tick = () => {
      rafId = 0
      const dx = targetX - currentX
      const dy = targetY - currentY
      if (Math.abs(dx) < 0.0008 && Math.abs(dy) < 0.0008) {
        currentX = targetX
        currentY = targetY
      } else {
        currentX += dx * 0.085
        currentY += dy * 0.085
        rafId = window.requestAnimationFrame(tick)
      }

      el.style.setProperty('--px', currentX.toFixed(4))
      el.style.setProperty('--py', currentY.toFixed(4))

      if (telemetryRef.current) {
        const nextText = `AXIS ${fmt(currentX)} / ${fmt(currentY)}`
        if (nextText !== lastTelemetry) {
          lastTelemetry = nextText
          telemetryRef.current.textContent = nextText
        }
      }
    }

    const wake = () => {
      if (!rafId) rafId = window.requestAnimationFrame(tick)
    }

    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2
      wake()
    }

    const onLeave = () => {
      targetX = 0
      targetY = 0
      wake()
    }

    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [resetKey, stageRef, telemetryRef])
}
