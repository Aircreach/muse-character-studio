// client/src/features/exhibition/BlackRockEmbers.tsx — Cached-sprite 30fps ambient ember canvas.
// Shares module-level pre-rendered glow sprites, runs on unified FrameScheduler (30fps cap, DPR 1),
// and auto-pauses when off-screen or tab hidden via shared ViewportObserver.

import { memo, useEffect, useRef } from 'react'
import { frameScheduler, motionCapabilities, observeViewportVisibility } from '../../core/motion'

type Ember = {
  x: number
  y: number
  s: number
  vy: number
  vx: number
  alpha: number
  phase: number
  kind: 'azure' | 'chalk' | 'star' | 'wisp'
}

interface EmberSprites {
  azure: HTMLCanvasElement
  chalk: HTMLCanvasElement
  star: HTMLCanvasElement
}

let cachedSprites: EmberSprites | null = null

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

function createStarSparkSprite(): HTMLCanvasElement {
  const size = 36
  const off = document.createElement('canvas')
  off.width = size
  off.height = size
  const octx = off.getContext('2d')
  if (octx) {
    const c = size / 2
    const glow = octx.createRadialGradient(c, c, 0, c, c, c)
    glow.addColorStop(0, 'rgba(215, 248, 255, 0.95)')
    glow.addColorStop(0.28, 'rgba(0, 184, 255, 0.45)')
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
    octx.fillStyle = glow
    octx.fillRect(0, 0, size, size)

    octx.fillStyle = 'rgba(244, 252, 255, 0.96)'
    octx.beginPath()
    octx.moveTo(c, c - 13)
    octx.quadraticCurveTo(c, c, c + 10, c)
    octx.quadraticCurveTo(c, c, c, c + 13)
    octx.quadraticCurveTo(c, c, c - 10, c)
    octx.quadraticCurveTo(c, c, c, c - 13)
    octx.fill()
  }
  return off
}

function getSprites(): EmberSprites {
  if (!cachedSprites) {
    cachedSprites = {
      azure: createGlowSprite('rgba(170, 240, 255, 1)', 'rgba(0, 184, 255, 0.58)'),
      chalk: createGlowSprite('rgba(248, 251, 255, 0.95)', 'rgba(200, 224, 255, 0.35)'),
      star: createStarSparkSprite(),
    }
  }
  return cachedSprites
}

export const BlackRockEmbers = memo(function BlackRockEmbers({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    if (motionCapabilities.prefersReducedMotion()) return

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const sprites = getSprites()
    let width = 0
    let height = 0
    let inView = true

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      // DPR 1 is visually identical for soft radial glow sprites while cutting GPU fill-rate 2x-4x
      canvas.width = Math.max(1, Math.floor(width))
      canvas.height = Math.max(1, Math.floor(height))
    }

    const spawn = (randomY: boolean): Ember => {
      const r = Math.random()
      const kind: Ember['kind'] = r > 0.84 ? 'star' : r > 0.68 ? 'wisp' : r > 0.22 ? 'azure' : 'chalk'
      return {
        x: width * (0.12 + Math.random() * 0.76),
        y: randomY ? Math.random() * height : height * (0.72 + Math.random() * 0.28),
        s: kind === 'star' ? 6.5 + Math.random() * 5.5 : kind === 'wisp' ? 8 + Math.random() * 7 : 4 + Math.random() * 6.5,
        vy: kind === 'wisp' ? 0.45 + Math.random() * 0.45 : 0.2 + Math.random() * 0.42,
        vx: kind === 'wisp' ? -0.25 - Math.random() * 0.2 : (Math.random() - 0.5) * 0.18,
        alpha: kind === 'star' ? 0.38 + Math.random() * 0.4 : 0.22 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
        kind,
      }
    }

    resize()
    const embers: Ember[] = Array.from({ length: 18 }, () => spawn(true))

    const task = frameScheduler.register(
      ({ now, dtMs }) => {
        if (!inView) return false
        const dt = dtMs / 16.667
        ctx.clearRect(0, 0, width, height)

        const minY = height * 0.06
        const fadeSpan = height * 0.24 || 1

        for (let i = 0; i < embers.length; i += 1) {
          const e = embers[i]
          e.y -= e.vy * dt
          e.x += (e.vx + Math.sin(now * 0.00075 + e.phase) * 0.16) * dt

          if (e.y < minY || e.x < -16 || e.x > width + 16) {
            embers[i] = spawn(false)
            continue
          }

          const lifeFade = Math.min(1, (e.y - minY) / fadeSpan)
          const flicker = 0.68 + 0.32 * Math.sin(now * 0.0024 + e.phase)
          ctx.globalAlpha = e.alpha * lifeFade * flicker

          if (e.kind === 'wisp') {
            ctx.save()
            ctx.translate(e.x, e.y)
            ctx.rotate(-0.35 + Math.sin(now * 0.001 + e.phase) * 0.14)
            ctx.drawImage(sprites.azure, -e.s * 0.6, -e.s * 1.65, e.s * 1.2, e.s * 3.3)
            ctx.restore()
          } else {
            const sprite = e.kind === 'star' ? sprites.star : e.kind === 'azure' ? sprites.azure : sprites.chalk
            ctx.drawImage(sprite, e.x - e.s, e.y - e.s, e.s * 2, e.s * 2)
          }
        }

        ctx.globalAlpha = 1
        return true
      },
      { minIntervalMs: 33 },
    )

    const stopObserve = observeViewportVisibility(
      canvas,
      (visible) => {
        inView = visible
        if (visible) task.wake()
        else task.sleep()
      },
      '0px',
    )

    const stopLayout = motionCapabilities.subscribeLayoutInvalidation(resize)
    task.wake()

    return () => {
      stopObserve()
      stopLayout()
      task.dispose()
    }
  }, [active])

  if (!active) return null
  return <canvas ref={canvasRef} className="embers-canvas" aria-hidden />
})
