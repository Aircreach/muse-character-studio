// client/src/ui/media/VideoTransportDock.tsx — Custom frosted-glass studio video transport controls.
// Isolates live playback timecode & progress scrubber via direct DOM refs + FrameScheduler,
// so video playback never triggers React re-renders on the parent PreviewDialog.

import { memo, useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { frameScheduler } from '../../core/motion'
import { formatTimecode } from '../../core/utils/format'
import { Icon } from '../icons'

export const VideoTransportDock = memo(function VideoTransportDock({
  videoRef,
  playing,
  muted,
  looping,
  playbackRate,
  onTogglePlay,
  onCycleSpeed,
  onToggleLoop,
  onToggleMute,
}: {
  videoRef: RefObject<HTMLVideoElement | null>
  playing: boolean
  muted: boolean
  looping: boolean
  playbackRate: number
  onTogglePlay: () => void
  onCycleSpeed: () => void
  onToggleLoop: () => void
  onToggleMute: () => void
}) {
  const timelineRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLSpanElement>(null)
  const currentTimeRef = useRef<HTMLSpanElement>(null)
  const durationRef = useRef<HTMLSpanElement>(null)
  const scrubbingRef = useRef(false)
  const rectRef = useRef<DOMRect | null>(null)

  const syncDom = (cur: number, dur: number) => {
    const pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0
    if (fillRef.current) fillRef.current.style.transform = `scaleX(${(pct / 100).toFixed(4)})`
    if (thumbRef.current) thumbRef.current.style.left = `${pct.toFixed(2)}%`
    if (currentTimeRef.current) currentTimeRef.current.textContent = formatTimecode(cur)
    if (durationRef.current) durationRef.current.textContent = formatTimecode(dur)
    if (timelineRef.current) {
      timelineRef.current.setAttribute('aria-valuemax', String(Math.round(dur)))
      timelineRef.current.setAttribute('aria-valuenow', String(Math.round(cur)))
    }
  }

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const syncFromVideo = () => {
      if (scrubbingRef.current) return
      const dur = Number.isFinite(video.duration) ? video.duration : 0
      syncDom(video.currentTime || 0, dur)
    }

    syncFromVideo()
    video.addEventListener('loadedmetadata', syncFromVideo)
    video.addEventListener('seeked', syncFromVideo)
    video.addEventListener('timeupdate', syncFromVideo)

    const task = frameScheduler.register(
      () => {
        if (!playing || video.paused || scrubbingRef.current) return false
        syncFromVideo()
        return true
      },
      { minIntervalMs: 33 },
    )

    if (playing) task.wake()

    return () => {
      video.removeEventListener('loadedmetadata', syncFromVideo)
      video.removeEventListener('seeked', syncFromVideo)
      video.removeEventListener('timeupdate', syncFromVideo)
      task.dispose()
    }
  }, [playing, videoRef])

  const seekFraction = (fraction: number) => {
    const v = videoRef.current
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return
    const clamped = Math.min(1, Math.max(0, fraction))
    const target = clamped * v.duration
    v.currentTime = target
    syncDom(target, v.duration)
  }

  const updateScrubFromClientX = (clientX: number) => {
    const rect = rectRef.current ?? timelineRef.current?.getBoundingClientRect() ?? null
    if (!rect || rect.width <= 0) return
    rectRef.current = rect
    seekFraction((clientX - rect.left) / rect.width)
  }

  const onScrubDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation()
    scrubbingRef.current = true
    rectRef.current = timelineRef.current?.getBoundingClientRect() ?? null
    e.currentTarget.setPointerCapture(e.pointerId)
    updateScrubFromClientX(e.clientX)
  }

  const onScrubMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!scrubbingRef.current) return
    updateScrubFromClientX(e.clientX)
  }

  const onScrubUp = () => {
    if (!scrubbingRef.current) return
    scrubbingRef.current = false
    rectRef.current = null
  }

  return (
    <div
      className="video-dock"
      role="region"
      aria-label="视频播放控制栏"
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="video-ctrl-btn video-ctrl-primary"
        aria-label={playing ? '暂停播放' : '继续播放'}
        title={playing ? '暂停 (Space)' : '播放 (Space)'}
        onClick={onTogglePlay}
      >
        <Icon name={playing ? 'pause' : 'play'} size={14} />
      </button>

      <span className="video-timecode">
        <span ref={currentTimeRef}>0:00</span>
        <span className="video-time-sep">/</span>
        <span ref={durationRef}>0:00</span>
      </span>

      <div
        ref={timelineRef}
        className="video-timeline"
        role="slider"
        tabIndex={0}
        aria-label="播放进度"
        aria-valuemin={0}
        aria-valuemax={0}
        aria-valuenow={0}
        onPointerDown={onScrubDown}
        onPointerMove={onScrubMove}
        onPointerUp={onScrubUp}
        onPointerCancel={onScrubUp}
        onKeyDown={(e) => {
          const v = videoRef.current
          if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return
          if (e.key === 'ArrowRight') {
            e.preventDefault()
            seekFraction((v.currentTime + 0.5) / v.duration)
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault()
            seekFraction((v.currentTime - 0.5) / v.duration)
          }
        }}
      >
        <div className="video-timeline-track">
          <div ref={fillRef} className="video-timeline-fill" style={{ width: '100%', transformOrigin: 'left', transform: 'scaleX(0)' }} />
          <span ref={thumbRef} className="video-timeline-thumb" style={{ left: '0%' }} />
        </div>
      </div>

      <button
        type="button"
        className="video-rate-btn"
        aria-label={`播放倍速 ${playbackRate}x`}
        title="切换播放倍速"
        onClick={onCycleSpeed}
      >
        {playbackRate}×
      </button>

      <button
        type="button"
        className="video-ctrl-btn"
        aria-label={looping ? '关闭循环播放' : '开启循环播放'}
        aria-pressed={looping}
        title={looping ? '循环已开启' : '单次播放'}
        onClick={onToggleLoop}
      >
        <Icon name="repeat" size={14} />
      </button>

      <button
        type="button"
        className="video-ctrl-btn"
        aria-label={muted ? '取消静音' : '静音'}
        aria-pressed={!muted}
        title={muted ? '取消静音 (M)' : '静音 (M)'}
        onClick={onToggleMute}
      >
        <Icon name={muted ? 'volumeMute' : 'volume'} size={14} />
      </button>
    </div>
  )
})
