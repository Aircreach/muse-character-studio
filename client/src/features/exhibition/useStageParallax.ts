// client/src/features/exhibition/useStageParallax.ts — Zero-cascade GPU-direct parallax controller.
// Writes transforms directly to specific GPU leaf layer refs via unified FrameScheduler,
// completely eliminating full-subtree CSS custom property (`--px`/`--py`) style recalculations.

import { useEffect, type RefObject } from 'react'
import { frameScheduler, motionCapabilities } from '../../core/motion'

export interface StageParallaxLayers {
  stageRef: RefObject<HTMLElement | null>
  floorRef: RefObject<HTMLDivElement | null>
  beamRef: RefObject<HTMLDivElement | null>
  haloRef: RefObject<HTMLDivElement | null>
  starRef: RefObject<HTMLDivElement | null>
  ghostRef: RefObject<HTMLSpanElement | null>
  figureWrapRef: RefObject<HTMLDivElement | null>
  telemetryRef: RefObject<HTMLSpanElement | null>
  resetKey?: string
}

export function useStageParallax({
  stageRef,
  floorRef,
  beamRef,
  haloRef,
  starRef,
  ghostRef,
  figureWrapRef,
  telemetryRef,
  resetKey,
}: StageParallaxLayers) {
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    if (!motionCapabilities.canUseFinePointerFx()) return

    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let lastTelemetry = ''
    let rect = el.getBoundingClientRect()

    const fmt = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}`
    const updateRect = () => {
      rect = el.getBoundingClientRect()
    }

    const applyLayers = (x: number, y: number) => {
      if (floorRef.current) {
        floorRef.current.style.transform = `rotateX(75deg) translate3d(${(x * -22).toFixed(2)}px, 0, 0)`
      }
      if (beamRef.current) {
        beamRef.current.style.transform = `translate3d(0, ${(y * -6).toFixed(2)}px, 0)`
      }
      if (haloRef.current) {
        haloRef.current.style.transform = `translate3d(${(x * -14).toFixed(2)}px, ${(y * -10).toFixed(2)}px, 0)`
      }
      if (starRef.current) {
        starRef.current.style.transform = `translate3d(${(x * -26).toFixed(2)}px, ${(y * -16).toFixed(2)}px, 0) rotate(-11deg)`
      }
      if (ghostRef.current) {
        ghostRef.current.style.transform = `translate3d(${(x * -32).toFixed(2)}px, ${(y * -12).toFixed(2)}px, 0)`
      }
      if (figureWrapRef.current) {
        figureWrapRef.current.style.transform = `translate3d(${(x * 7).toFixed(2)}px, ${(y * 5).toFixed(2)}px, 0)`
      }
      if (telemetryRef.current) {
        const nextText = `AXIS ${fmt(x)} / ${fmt(y)}`
        if (nextText !== lastTelemetry) {
          lastTelemetry = nextText
          telemetryRef.current.textContent = nextText
        }
      }
    }

    const task = frameScheduler.register(({ dtMs }) => {
      const dx = targetX - currentX
      const dy = targetY - currentY
      const settled = Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001
      if (settled) {
        currentX = targetX
        currentY = targetY
      } else {
        const alpha = 1 - Math.pow(1 - 0.095, dtMs / 16.667)
        currentX += dx * alpha
        currentY += dy * alpha
      }
      applyLayers(currentX, currentY)
      return !settled
    })

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
      if (rect.width <= 0 || rect.height <= 0) {
        rect = el.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return
      }
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2
      task.wake()
    }

    const onLeave = () => {
      targetX = 0
      targetY = 0
      task.wake()
    }

    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    const stopLayout = motionCapabilities.subscribeLayoutInvalidation(updateRect)

    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      stopLayout()
      task.dispose()
    }
  }, [beamRef, figureWrapRef, floorRef, ghostRef, haloRef, resetKey, stageRef, starRef, telemetryRef])
}
