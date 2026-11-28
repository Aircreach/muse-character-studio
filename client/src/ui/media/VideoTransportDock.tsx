// client/src/ui/media/VideoTransportDock.tsx — Custom frosted-glass studio video transport controls.

import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { formatTimecode } from '../../core/utils/format'
import { Icon } from '../icons'

export function VideoTransportDock({
  playing,
  muted,
  looping,
  playbackRate,
  currentTime,
  duration,
  onTogglePlay,
  onSeekFraction,
  onCycleSpeed,
  onToggleLoop,
  onToggleMute,
  onScrubStart,
  onScrubEnd,
}: {
  playing: boolean
  muted: boolean
  looping: boolean
  playbackRate: number
  currentTime: number
  duration: number
  onTogglePlay: () => void
  onSeekFraction: (fraction: number) => void
  onCycleSpeed: () => void
  onToggleLoop: () => void
  onToggleMute: () => void
  onScrubStart: () => void
  onScrubEnd: () => void
}) {
  const timelineRef = useRef<HTMLDivElement>(null)
  const scrubbingRef = useRef(false)

  const updateScrubFromClientX = (clientX: number) => {
    const el = timelineRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width <= 0) return
    onSeekFraction((clientX - rect.left) / rect.width)
  }

  const onScrubDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.stopPropagation()
    scrubbingRef.current = true
    onScrubStart()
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
    onScrubEnd()
  }

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0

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
        {formatTimecode(currentTime)}
        <span className="video-time-sep">/</span>
        {formatTimecode(duration)}
      </span>

      <div
        ref={timelineRef}
        className="video-timeline"
        role="slider"
        tabIndex={0}
        aria-label="播放进度"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        onPointerDown={onScrubDown}
        onPointerMove={onScrubMove}
        onPointerUp={onScrubUp}
        onPointerCancel={onScrubUp}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault()
            onSeekFraction(duration > 0 ? (currentTime + 0.5) / duration : 0)
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault()
            onSeekFraction(duration > 0 ? (currentTime - 0.5) / duration : 0)
          }
        }}
      >
        <div className="video-timeline-track">
          <div className="video-timeline-fill" style={{ width: `${progressPct}%` }} />
          <span className="video-timeline-thumb" style={{ left: `${progressPct}%` }} />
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
}
