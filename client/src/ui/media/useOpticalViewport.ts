// client/src/ui/media/useOpticalViewport.ts — Reusable 1x–4x optical zoom & zero-re-render drag-pan controller.
// Applies pan transforms directly to transformRef during pointer drag, committing only on pointerup.

import {
  useCallback,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type WheelEvent as ReactWheelEvent,
} from 'react'

const MIN_SCALE = 1
const MAX_SCALE = 4

export function clampOpticalScale(next: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(next.toFixed(2))))
}

export function useOpticalViewport(
  ignoreSelector = '.video-dock',
  transformRef?: RefObject<HTMLDivElement | null>,
) {
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [panning, setPanning] = useState(false)

  const scaleRef = useRef(1)
  const offsetRef = useRef({ x: 0, y: 0 })
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
  })

  const applyTransformDom = useCallback(
    (x: number, y: number, s: number, dragging: boolean) => {
      const el = transformRef?.current
      if (!el) return
      el.style.transition = dragging ? 'none' : 'transform 200ms var(--ease-out)'
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s})`
    },
    [transformRef],
  )

  const applyScale = useCallback(
    (next: number) => {
      const clamped = clampOpticalScale(next)
      scaleRef.current = clamped
      setScale(clamped)
      if (clamped <= 1) {
        offsetRef.current = { x: 0, y: 0 }
        setOffset({ x: 0, y: 0 })
        applyTransformDom(0, 0, clamped, false)
      } else {
        applyTransformDom(offsetRef.current.x, offsetRef.current.y, clamped, false)
      }
    },
    [applyTransformDom],
  )

  const stepScale = useCallback(
    (delta: number) => {
      applyScale(scaleRef.current + delta)
    },
    [applyScale],
  )

  const reset = useCallback(() => {
    scaleRef.current = 1
    offsetRef.current = { x: 0, y: 0 }
    setScale(1)
    setOffset({ x: 0, y: 0 })
    setPanning(false)
    dragRef.current.active = false
    dragRef.current.moved = false
    applyTransformDom(0, 0, 1, false)
  }, [applyTransformDom])

  const onWheel = useCallback(
    (e: ReactWheelEvent<HTMLDivElement>) => {
      e.preventDefault()
      applyScale(scaleRef.current + (e.deltaY < 0 ? 0.25 : -0.25))
    },
    [applyScale],
  )

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).closest(ignoreSelector)) return
      if (scaleRef.current <= 1) return
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        baseX: offsetRef.current.x,
        baseY: offsetRef.current.y,
      }
      setPanning(true)
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    [ignoreSelector],
  )

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!dragRef.current.active) return
      const dx = e.clientX - dragRef.current.startX
      const dy = e.clientY - dragRef.current.startY
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true
      const nextX = dragRef.current.baseX + dx
      const nextY = dragRef.current.baseY + dy
      offsetRef.current = { x: nextX, y: nextY }
      if (transformRef?.current) {
        applyTransformDom(nextX, nextY, scaleRef.current, true)
      } else {
        setOffset({ x: nextX, y: nextY })
      }
    },
    [applyTransformDom, transformRef],
  )

  const onPointerUp = useCallback(() => {
    if (!dragRef.current.active) return
    dragRef.current.active = false
    setPanning(false)
    setOffset({ ...offsetRef.current })
  }, [])

  const onDoubleClick = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).closest(ignoreSelector)) return
      applyScale(scaleRef.current > 1.05 ? 1 : 2)
    },
    [applyScale, ignoreSelector],
  )

  const consumeMovedFlag = useCallback(() => {
    if (dragRef.current.moved) {
      dragRef.current.moved = false
      return true
    }
    return false
  }, [])

  return {
    scale,
    offset,
    panning,
    applyScale,
    stepScale,
    reset,
    consumeMovedFlag,
    handlers: {
      onWheel,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onDoubleClick,
    },
  }
}
