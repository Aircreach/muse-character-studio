import { memo, useEffect, useRef } from 'react'

type Ember = {
  x: number
  y: number
  s: number
  vy: number
  vx: number
  alpha: number
  phase: number
  isAzure: boolean
}

function createGlowSprite(core: string, mid: string): HTMLCanvasElement {
  const size = 32
  const off = document.createElement('canvas')
  off.width = size
  off.height = size
  const octx = off.getContext('2d')
  if (octx) {
    const half = size / 2
    const grad = octx.createRadialGradient(half, half, 0, half, half, half)
    grad.addColorStop(0, core)
    grad.addColorStop(0.32, mid)
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    octx.fillStyle = grad
    octx.fillRect(0, 0, size, size)
  }
  return off
}

export const BlackRockEmbers = memo(function BlackRockEmbers({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const azureSprite = createGlowSprite('rgba(160, 236, 255, 1)', 'rgba(0, 184, 255, 0.55)')
    const chalkSprite = createGlowSprite('rgba(248, 251, 255, 0.95)', 'rgba(200, 224, 255, 0.35)')

    let width = 0
    let height = 0
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    let rafId = 0
    let paused = document.hidden

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const spawn = (randomY: boolean): Ember => ({
      x: width * (0.2 + Math.random() * 0.6),
      y: randomY ? Math.random() * height : height * (0.74 + Math.random() * 0.26),
      s: 4 + Math.random() * 6.5,
      vy: 0.18 + Math.random() * 0.4,
      vx: (Math.random() - 0.5) * 0.16,
      alpha: 0.2 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      isAzure: Math.random() > 0.22,
    })

    resize()
    const embers: Ember[] = Array.from({ length: 16 }, () => spawn(true))

    const onVisibility = () => {
      paused = document.hidden
      if (!paused && !rafId) rafId = window.requestAnimationFrame(draw)
    }

    const draw = (time: number) => {
      rafId = 0
      if (paused) return
      ctx.clearRect(0, 0, width, height)

      const minY = height * 0.08
      const fadeSpan = height * 0.24 || 1

      for (let i = 0; i < embers.length; i += 1) {
        const e = embers[i]
        e.y -= e.vy
        e.x += e.vx + Math.sin(time * 0.0007 + e.phase) * 0.14

        if (e.y < minY || e.x < -12 || e.x > width + 12) {
          embers[i] = spawn(false)
          continue
        }

        const lifeFade = Math.min(1, (e.y - minY) / fadeSpan)
        const flicker = 0.72 + 0.28 * Math.sin(time * 0.0022 + e.phase)
        ctx.globalAlpha = e.alpha * lifeFade * flicker
        const sprite = e.isAzure ? azureSprite : chalkSprite
        ctx.drawImage(sprite, e.x - e.s, e.y - e.s, e.s * 2, e.s * 2)
      }

      ctx.globalAlpha = 1
      rafId = window.requestAnimationFrame(draw)
    }

    window.addEventListener('resize', resize, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    if (!paused) rafId = window.requestAnimationFrame(draw)

    return () => {
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [active])

  if (!active) return null
  return <canvas ref={canvasRef} className="embers-canvas" aria-hidden />
})
