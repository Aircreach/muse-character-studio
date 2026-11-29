// client/src/ui/media/SplitCompareStage.tsx — Zero-re-render GPU split-curtain comparison slider.
// Drives clip-path and divider transforms directly via DOM refs during drag, committing ARIA state on settle.

import { memo, useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Icon } from '../icons'
import type { RuntimeMediaSource } from './media-source'
import { RuntimeMedia } from './RuntimeMedia'

export const SplitCompareStage = memo(function SplitCompareStage({
  localSource,
  runtimeSource,
  runtimeEmptyTitle,
  runtimeEmptyNote,
}: {
  localSource: RuntimeMediaSource | null
  runtimeSource: RuntimeMediaSource | null
  runtimeEmptyTitle: string
  runtimeEmptyNote: string
}) {
  const [committedPos, setCommittedPos] = useState(50)
  const posRef = useRef(50)
  const containerRef = useRef<HTMLDivElement>(null)
  const localLayerRef = useRef<HTMLDivElement>(null)
  const dividerRef = useRef<HTMLDivElement>(null)
  const ratioRef = useRef<HTMLSpanElement>(null)
  const draggingRef = useRef(false)
  const rectRef = useRef<DOMRect | null>(null)

  const applyPosToDom = useCallback((next: number) => {
    const clamped = Math.min(96, Math.max(4, next))
    posRef.current = clamped
    const pct = Math.round(clamped)
    if (localLayerRef.current) {
      localLayerRef.current.style.clipPath = `inset(0 ${(100 - clamped).toFixed(2)}% 0 0)`
    }
    if (dividerRef.current) {
      dividerRef.current.style.left = `${clamped.toFixed(2)}%`
    }
    if (ratioRef.current) {
      ratioRef.current.textContent = `${pct}% // ${100 - pct}% · 双击居中`
    }
  }, [])

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const rect = rectRef.current ?? containerRef.current?.getBoundingClientRect() ?? null
      if (!rect || rect.width <= 0) return
      rectRef.current = rect
      applyPosToDom(((clientX - rect.left) / rect.width) * 100)
    },
    [applyPosToDom],
  )

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    draggingRef.current = true
    rectRef.current = containerRef.current?.getBoundingClientRect() ?? null
    if (containerRef.current) containerRef.current.dataset.dragging = 'true'
    e.currentTarget.setPointerCapture(e.pointerId)
    updateFromClientX(e.clientX)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    updateFromClientX(e.clientX)
  }

  const onPointerUp = () => {
    if (!draggingRef.current) return
    draggingRef.current = false
    rectRef.current = null
    if (containerRef.current) containerRef.current.dataset.dragging = 'false'
    setCommittedPos(Math.round(posRef.current))
  }

  const setAndCommit = (next: number) => {
    applyPosToDom(next)
    setCommittedPos(Math.round(posRef.current))
  }

  return (
    <div
      ref={containerRef}
      className="split-compare-stage"
      data-dragging="false"
      role="slider"
      aria-label="左右拖动对比本地素材与 Muse 运行时，双击复位 50%"
      aria-valuemin={4}
      aria-valuemax={96}
      aria-valuenow={committedPos}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={() => setAndCommit(50)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 1 : 5
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          setAndCommit(posRef.current - step)
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          setAndCommit(posRef.current + step)
        } else if (e.key === '0' || e.key === 'Home') {
          e.preventDefault()
          setAndCommit(50)
        }
      }}
    >
      <div className="split-layer split-layer-runtime">
        <RuntimeMedia
          source={runtimeSource}
          badge={false}
          emptyTitle={runtimeEmptyTitle}
          emptyNote={runtimeEmptyNote}
        />
      </div>

      <div
        ref={localLayerRef}
        className="split-layer split-layer-local"
        style={{ clipPath: `inset(0 ${100 - committedPos}% 0 0)` }}
      >
        <RuntimeMedia
          source={localSource}
          badge={false}
          emptyTitle="本地无对照素材"
          emptyNote="该状态尚未在本地保存独立对照素材。"
        />
      </div>

      <div ref={dividerRef} className="split-divider" style={{ left: `${committedPos}%` }} aria-hidden>
        <span className="split-handle">
          <Icon name="compare" size={14} />
        </span>
      </div>

      <span className="split-tag split-tag-left">本地素材</span>
      <span className="split-tag split-tag-right">Muse 运行时</span>
      <span ref={ratioRef} className="split-ratio" aria-hidden>
        {committedPos}% // {100 - committedPos}% · 双击居中
      </span>
    </div>
  )
})
