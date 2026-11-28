// client/src/ui/media/useOpticalViewport.ts — Reusable 1x–4x optical zoom & drag-pan controller.

import {
  useCallback,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react'

const MIN_SCALE = 1
const MAX_SCALE = 4

export function clampOpticalScale(next: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(next.toFixed(2))))
}

export function useOpticalViewport(ignoreSelector = '.video-dock') {
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [panning, setPanning] = useState(false)

  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
  })

  const applyScale = useCallback((next: number) => {
    const clamped = clampOpticalScale(next)
    setScale(clamped)
    if (clamped <= 1) setOffset({ x: 0, y: 0 })
  }, [])

  const stepScale = useCallback((delta: number) => {
    setScale((prev) => {
      const next = clampOpticalScale(prev + delta)
      if (next <= 1) setOffset({ x: 0, y: 0 })
      return next
    })
  }, [])

  const reset = useCallback(() => {
    setScale(1)
    setOffset({ x: 0, y: 0 })
    setPanning(false)
    dragRef.current.active = false
    dragRef.current.moved = false
  }, [])

  const onWheel = useCallback(
    (e: ReactWheelEvent<HTMLDivElement>) => {
      e.preventDefault()
      applyScale(scale + (e.deltaY < 0 ? 0.25 : -0.25))
    },
    [applyScale, scale],
  )

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).closest(ignoreSelector)) return
      if (scale <= 1) return
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        baseX: offset.x,
        baseY: offset.y,
      }
      setPanning(true)
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    [ignoreSelector, offset.x, offset.y, scale],
  )

  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true
    setOffset({
      x: dragRef.current.baseX + dx,
      y: dragRef.current.baseY + dy,
    })
  }, [])

  const onPointerUp = useCallback(() => {
    dragRef.current.active = false
    setPanning(false)
  }, [])

  const onDoubleClick = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).closest(ignoreSelector)) return
      applyScale(scale > 1.05 ? 1 : 2)
    },
    [applyScale, ignoreSelector, scale],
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
