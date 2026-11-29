// client/src/features/shell/StudioCursor.tsx — Zero-allocation GPU cursor reticle follower.
// Runs on the unified FrameScheduler, caches pointer target hits to skip redundant closest() walks,
// and reuses a single pre-mounted click-pulse element (zero DOM create/append/remove per click).

import { memo, useEffect, useRef } from 'react'
import { frameScheduler, motionCapabilities } from '../../core/motion'

const INTERACTIVE_SELECTOR =
  'button, a, [role="button"], [role="menuitem"], summary, label.search-field, select, .gallery-plate, .index-row, .active-plinth, .add-plate-card'
const TEXT_SELECTOR =
  'input[type="text"], input[type="search"], input:not([type]), textarea, [contenteditable="true"]'

type CursorMode = 'default' | 'interactive' | 'text'

export const StudioCursor = memo(function StudioCursor({ active }: { active: boolean }) {
  const reticleRef = useRef<HTMLDivElement>(null)
  const pulseRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!active) return
    if (typeof window === 'undefined') return
    if (!motionCapabilities.canUseFinePointerFx()) return

    const el = reticleRef.current
    if (!el) return

    let targetX = -100
    let targetY = -100
    let currentX = -100
    let currentY = -100
    let visible = false
    let lastTarget: EventTarget | null = null
    let lastMode: CursorMode = 'default'
    let pulseAnim: Animation | null = null

    const task = frameScheduler.register(({ dtMs }) => {
      const dx = targetX - currentX
      const dy = targetY - currentY
      const settled = Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25
      if (settled) {
        currentX = targetX
        currentY = targetY
      } else {
        // Frame-rate independent exponential smoothing (matches 0.24 @ 60Hz)
        const alpha = 1 - Math.pow(1 - 0.24, dtMs / 16.667)
        currentX += dx * alpha
        currentY += dy * alpha
      }
      el.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`
      return !settled
    })

    const updateMode = (target: EventTarget | null) => {
      if (target === lastTarget) return
      lastTarget = target

      let nextMode: CursorMode = 'default'
      if (target instanceof Element) {
        if (target.closest(TEXT_SELECTOR)) nextMode = 'text'
        else if (target.closest(INTERACTIVE_SELECTOR)) nextMode = 'interactive'
      }
      if (nextMode !== lastMode) {
        lastMode = nextMode
        el.dataset.mode = nextMode
      }
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      targetX = e.clientX
      targetY = e.clientY
      if (!visible) {
        currentX = targetX
        currentY = targetY
        visible = true
        el.dataset.visible = 'true'
        el.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`
      }
      updateMode(e.target)
      task.wake()
    }

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      el.dataset.pressed = 'true'
      if (e.button === 0 && pulseRef.current) {
        const pulse = pulseRef.current
        pulseAnim?.cancel()
        const isBrs = document.documentElement.dataset.theme === 'blackrock'
        const basePos = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`
        const baseRot = isBrs ? ' rotate(45deg)' : ''
        pulseAnim = pulse.animate(
          [
            { transform: `${basePos}${baseRot} scale(0.32)`, opacity: 0.78 },
            { transform: `${basePos}${baseRot} scale(1.65)`, opacity: 0 },
          ],
          { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'none' },
        )
      }
    }

    const onUp = () => {
      if (el.dataset.pressed !== 'false') el.dataset.pressed = 'false'
    }

    const onLeave = () => {
      visible = false
      lastTarget = null
      el.dataset.visible = 'false'
      el.dataset.pressed = 'false'
      task.sleep()
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    window.addEventListener('blur', onLeave)

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.removeEventListener('mouseleave', onLeave)
      window.removeEventListener('blur', onLeave)
      pulseAnim?.cancel()
      task.dispose()
    }
  }, [active])

  if (!active) return null

  return (
    <>
      <div ref={reticleRef} className="studio-cursor-reticle" data-visible="false" data-mode="default" aria-hidden>
        <span className="studio-cursor-ring" />
      </div>
      <div ref={pulseRef} className="studio-click-pulse" aria-hidden />
    </>
  )
})
