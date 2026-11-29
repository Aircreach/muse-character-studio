// client/src/features/library/useSpatialTilt.ts — Zero-cascade GPU-direct 3D pointer tilt controller.
// Runs on the unified FrameScheduler, eliminates per-card window listeners and per-move matchMedia(),
// and writes transforms directly to leaf/card elements instead of mutating inherited CSS custom properties.

import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { frameScheduler, motionCapabilities, type FrameTaskHandle } from '../../core/motion'

export interface SpatialTiltOptions {
  maxTiltDeg?: number
  disabled?: boolean
  damping?: number
  liftPx?: number
  /** Optional leaf element whose translate3d + opacity tracks the specular highlight directly. */
  specularRef?: RefObject<HTMLElement | null>
  /** Optional inner 3D rig element (e.g. AddProfileCard sculpture) driven by amplified tilt. */
  secondaryTiltRef?: RefObject<HTMLElement | null>
  secondaryBaseTransform?: string
  secondaryTiltScale?: number
}

export function useSpatialTilt<T extends HTMLElement>(
  ref: RefObject<T | null>,
  {
    maxTiltDeg = 6,
    disabled = false,
    damping = 0.14,
    liftPx = -4,
    specularRef,
    secondaryTiltRef,
    secondaryBaseTransform = '',
    secondaryTiltScale = 1,
  }: SpatialTiltOptions = {},
) {
  const targetRef = useRef({ rx: 0, ry: 0, px: 0, py: 0, hover: 0 })
  const currentRef = useRef({ rx: 0, ry: 0, px: 0, py: 0, hover: 0 })
  const rectRef = useRef<DOMRect | null>(null)
  const taskRef = useRef<FrameTaskHandle | null>(null)
  const disabledRef = useRef(disabled)
  disabledRef.current = disabled

  const applyDom = useCallback(
    (el: HTMLElement, active: boolean) => {
      const c = currentRef.current
      if (!active) {
        delete el.dataset.tilting
        el.style.transform = ''
        if (specularRef?.current) {
          specularRef.current.style.opacity = '0'
          specularRef.current.style.transform = ''
        }
        if (secondaryTiltRef?.current) {
          secondaryTiltRef.current.style.transform = ''
        }
        return
      }

      if (el.dataset.tilting !== 'true') el.dataset.tilting = 'true'
      const ty = liftPx * c.hover
      el.style.transform = `perspective(1200px) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) translate3d(0, ${ty.toFixed(2)}px, 0)`

      if (specularRef?.current) {
        specularRef.current.style.opacity = (c.hover * 0.72).toFixed(3)
        specularRef.current.style.transform = `translate3d(${(c.px * 20).toFixed(2)}%, ${(c.py * 20).toFixed(2)}%, 0)`
      }

      if (secondaryTiltRef?.current) {
        const srx = c.rx * secondaryTiltScale
        const sry = c.ry * secondaryTiltScale
        secondaryTiltRef.current.style.transform = `${secondaryBaseTransform} rotateX(${srx.toFixed(2)}deg) rotateY(${sry.toFixed(2)}deg)`
      }
    },
    [liftPx, secondaryBaseTransform, secondaryTiltRef, secondaryTiltScale, specularRef],
  )

  useEffect(() => {
    const task = frameScheduler.register(({ dtMs }) => {
      const el = ref.current
      if (!el) return false

      const t = targetRef.current
      const c = currentRef.current
      const alpha = 1 - Math.pow(1 - damping, dtMs / 16.667)

      c.rx += (t.rx - c.rx) * alpha
      c.ry += (t.ry - c.ry) * alpha
      c.px += (t.px - c.px) * alpha
      c.py += (t.py - c.py) * alpha
      c.hover += (t.hover - c.hover) * alpha

      const settled =
        Math.abs(t.rx - c.rx) < 0.02 &&
        Math.abs(t.ry - c.ry) < 0.02 &&
        Math.abs(t.px - c.px) < 0.003 &&
        Math.abs(t.py - c.py) < 0.003 &&
        Math.abs(t.hover - c.hover) < 0.004

      if (settled) {
        c.rx = t.rx
        c.ry = t.ry
        c.px = t.px
        c.py = t.py
        c.hover = t.hover
        const isAtRest = t.hover === 0 && t.rx === 0 && t.ry === 0
        applyDom(el, !isAtRest)
        return false
      }

      applyDom(el, true)
      return true
    })
    taskRef.current = task

    const stopLayout = motionCapabilities.subscribeLayoutInvalidation(() => {
      rectRef.current = null
    })

    return () => {
      stopLayout()
      task.dispose()
      taskRef.current = null
    }
  }, [applyDom, damping, ref])

  useEffect(() => {
    if (!disabled) return
    rectRef.current = null
    targetRef.current = { rx: 0, ry: 0, px: 0, py: 0, hover: 0 }
    taskRef.current?.wake()
  }, [disabled])

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (disabledRef.current || !motionCapabilities.canUseFinePointerFx()) return
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      const el = ref.current
      if (!el) return
      let rect = rectRef.current
      if (!rect) {
        rect = el.getBoundingClientRect()
        rectRef.current = rect
      }
      if (rect.width <= 0 || rect.height <= 0) return

      const ratioX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
      const ratioY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
      const nx = ratioX * 2 - 1
      const ny = ratioY * 2 - 1

      targetRef.current = {
        rx: -ny * maxTiltDeg,
        ry: nx * maxTiltDeg,
        px: nx,
        py: ny,
        hover: 1,
      }
      taskRef.current?.wake()
    },
    [maxTiltDeg, ref],
  )

  const onPointerLeave = useCallback(() => {
    rectRef.current = null
    targetRef.current = { rx: 0, ry: 0, px: 0, py: 0, hover: 0 }
    taskRef.current?.wake()
  }, [])

  return { onPointerMove, onPointerLeave }
}
