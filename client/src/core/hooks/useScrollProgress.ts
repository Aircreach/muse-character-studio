// client/src/core/hooks/useScrollProgress.ts — Zero-re-render rAF radial scroll progress tracker.

import { useEffect, type RefObject } from 'react'

export function useScrollProgress({
  canvasRef,
  circleRef,
  textRef,
  radius = 10,
  deps = [],
}: {
  canvasRef: RefObject<HTMLDivElement | null>
  circleRef: RefObject<SVGCircleElement | null>
  textRef: RefObject<HTMLSpanElement | null>
  radius?: number
  deps?: readonly unknown[]
}) {
  useEffect(() => {
    const canvasEl = canvasRef.current
    const circumference = 2 * Math.PI * radius
    let rafId = 0
    let lastPct = -1

    const applyPct = () => {
      rafId = 0
      let pct = 100
      if (canvasEl && canvasEl.scrollHeight > canvasEl.clientHeight + 4) {
        const max = Math.max(canvasEl.scrollHeight - canvasEl.clientHeight, 1)
        pct = Math.min(100, Math.max(0, Math.round((canvasEl.scrollTop / max) * 100)))
      } else {
        const doc = document.documentElement
        const max = Math.max(doc.scrollHeight - window.innerHeight, 0)
        pct = max <= 4 ? 100 : Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100)))
      }
      if (pct === lastPct) return
      lastPct = pct
      if (circleRef.current) {
        circleRef.current.style.strokeDashoffset = String(circumference * (1 - pct / 100))
      }
      if (textRef.current) {
        textRef.current.textContent = `${String(pct).padStart(3, '0')}%`
      }
    }

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyPct)
    }

    applyPct()
    canvasEl?.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    return () => {
      canvasEl?.removeEventListener('scroll', schedule)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasRef, circleRef, radius, textRef, ...deps])
}
