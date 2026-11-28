// client/src/ui/media/PreviewDialog.tsx — High-resolution optical lightbox composing
// useOpticalViewport + VideoTransportDock + BackdropSwitcher.

import * as Dialog from '@radix-ui/react-dialog'
import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import type { StudioBackdrop } from '../../../../shared'
import { useTheme } from '../../core/store/theme.store'
import { BackdropSwitcher } from '../BackdropSwitcher'
import { Icon } from '../icons'
import { Button } from '../primitives'
import type { RuntimeMediaSource } from './media-source'
import { RuntimeMedia } from './RuntimeMedia'
import { useOpticalViewport } from './useOpticalViewport'
import { VideoTransportDock } from './VideoTransportDock'

const SPEED_STEPS = [0.5, 1, 1.5, 2] as const

export function PreviewDialog({
  open,
  onOpenChange,
  source,
  label,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  source: RuntimeMediaSource | null
  label: string
}) {
  const { dark } = useTheme()
  const [backdrop, setBackdrop] = useState<StudioBackdrop>(() => (dark ? 'black' : 'white'))
  const viewport = useOpticalViewport('.video-dock')

  const videoRef = useRef<HTMLVideoElement>(null)
  const scrubbingRef = useRef(false)
  const flashTimer = useRef<number | null>(null)
  const [videoFailed, setVideoFailed] = useState(false)
  const [playing, setPlaying] = useState(true)
  const [muted, setMuted] = useState(true)
  const [looping, setLooping] = useState(true)
  const [speedIdx, setSpeedIdx] = useState(1)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [flashState, setFlashState] = useState<'play' | 'pause' | null>(null)

  const isVideo = source?.kind === 'video'
  const useDarkVariant = Boolean(source?.darkUrl && backdrop === 'black')
  const videoSrc = isVideo ? (useDarkVariant && !videoFailed ? source.darkUrl! : source.url) : null
  const playbackRate = SPEED_STEPS[speedIdx]

  useEffect(() => {
    if (!open) return
    setBackdrop(dark ? 'black' : 'white')
    viewport.reset()
    setVideoFailed(false)
    setPlaying(true)
    setMuted(true)
    setLooping(true)
    setSpeedIdx(1)
    setCurrentTime(0)
    setDuration(0)
    setFlashState(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, source?.url, dark])

  useEffect(() => {
    return () => {
      if (flashTimer.current != null) window.clearTimeout(flashTimer.current)
    }
  }, [])

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate
  }, [playbackRate, videoSrc])

  const triggerFlash = useCallback((kind: 'play' | 'pause') => {
    setFlashState(kind)
    if (flashTimer.current != null) window.clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => setFlashState(null), 520)
  }, [])

  const togglePlay = useCallback(() => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      void v.play().catch(() => undefined)
      setPlaying(true)
      triggerFlash('play')
    } else {
      v.pause()
      setPlaying(false)
      triggerFlash('pause')
    }
  }, [triggerFlash])

  const seekByFraction = useCallback((frac: number) => {
    const v = videoRef.current
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return
    const target = Math.min(1, Math.max(0, frac)) * v.duration
    v.currentTime = target
    setCurrentTime(target)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        viewport.stepScale(0.5)
      } else if (e.key === '-') {
        e.preventDefault()
        viewport.stepScale(-0.5)
      } else if (e.key === '0') {
        e.preventDefault()
        viewport.reset()
      } else if (isVideo && e.key === ' ') {
        e.preventDefault()
        togglePlay()
      } else if (isVideo && (e.key === 'm' || e.key === 'M')) {
        e.preventDefault()
        setMuted((m) => !m)
      } else if (isVideo && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const v = videoRef.current
        if (!v || !Number.isFinite(v.duration)) return
        e.preventDefault()
        const next = Math.min(v.duration, Math.max(0, v.currentTime + (e.key === 'ArrowRight' ? 1 : -1)))
        v.currentTime = next
        setCurrentTime(next)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isVideo, open, togglePlay, viewport])

  const onViewportClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!isVideo) return
    if ((e.target as HTMLElement).closest('.video-dock')) return
    if (viewport.consumeMovedFlag()) return
    togglePlay()
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="lightbox-overlay" />
        <Dialog.Content className="lightbox-content" aria-describedby={undefined}>
          <header className="lightbox-topbar">
            <div className="lightbox-head-left">
              <span className="mono lightbox-kicker">PREVIEW</span>
              <Dialog.Title className="lightbox-title">{label || '高清预览'}</Dialog.Title>
            </div>

            <div className="lightbox-head-right">
              <div className="lightbox-zoom-group">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => viewport.applyScale(1)}
                  disabled={viewport.scale === 1}
                >
                  适配
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => viewport.applyScale(viewport.scale === 2 ? 1 : 2)}
                >
                  2×
                </Button>
                <span className="mono lightbox-scale-readout">{Math.round(viewport.scale * 100)}%</span>
              </div>

              <BackdropSwitcher value={backdrop} onChange={setBackdrop} ariaLabel="背景切换" />

              <Dialog.Close asChild>
                <button type="button" aria-label="关闭预览" className="lightbox-close-btn">
                  <Icon name="close" size={16} />
                </button>
              </Dialog.Close>
            </div>
          </header>

          <div
            className="lightbox-viewport reg-frame"
            data-backdrop={backdrop}
            data-zoomed={viewport.scale > 1 ? 'true' : 'false'}
            data-panning={viewport.panning ? 'true' : 'false'}
            data-video={isVideo ? 'true' : 'false'}
            data-paused={isVideo && !playing ? 'true' : 'false'}
            onClick={onViewportClick}
            {...viewport.handlers}
          >
            <div
              className="lightbox-transform"
              style={{
                transform: `translate3d(${viewport.offset.x}px, ${viewport.offset.y}px, 0) scale(${viewport.scale})`,
                transition: viewport.panning ? 'none' : 'transform 200ms var(--ease-out)',
              }}
            >
              {isVideo && videoSrc ? (
                <video
                  ref={videoRef}
                  key={videoSrc}
                  className="lightbox-media media-video"
                  data-dark-variant={useDarkVariant && !videoFailed ? 'true' : 'false'}
                  src={videoSrc}
                  autoPlay
                  loop={looping}
                  muted={muted}
                  playsInline
                  preload="auto"
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget
                    setDuration(Number.isFinite(v.duration) ? v.duration : 0)
                    v.playbackRate = playbackRate
                  }}
                  onTimeUpdate={(e) => {
                    if (!scrubbingRef.current) setCurrentTime(e.currentTarget.currentTime)
                  }}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onEnded={() => {
                    if (!looping) setPlaying(false)
                  }}
                  onError={() => {
                    if (useDarkVariant && !videoFailed) setVideoFailed(true)
                  }}
                />
              ) : (
                <RuntimeMedia
                  source={source}
                  mode="still"
                  className="lightbox-media"
                  badge={false}
                  emptyTitle="暂无媒体"
                  emptyNote="该媒体没有可预览的文件。"
                />
              )}
            </div>

            {isVideo && flashState ? (
              <div key={flashState + currentTime} className="video-center-flash" aria-hidden>
                <Icon name={flashState === 'play' ? 'play' : 'pause'} size={22} />
              </div>
            ) : null}

            {isVideo && videoSrc ? (
              <VideoTransportDock
                playing={playing}
                muted={muted}
                looping={looping}
                playbackRate={playbackRate}
                currentTime={currentTime}
                duration={duration}
                onTogglePlay={togglePlay}
                onSeekFraction={seekByFraction}
                onCycleSpeed={() => setSpeedIdx((idx) => (idx + 1) % SPEED_STEPS.length)}
                onToggleLoop={() => setLooping((l) => !l)}
                onToggleMute={() => setMuted((m) => !m)}
                onScrubStart={() => {
                  scrubbingRef.current = true
                }}
                onScrubEnd={() => {
                  scrubbingRef.current = false
                }}
              />
            ) : null}
          </div>

          <footer className="lightbox-footbar">
            <span className="mono">{source?.label ?? '无媒体源'}</span>
            <span className="mono lightbox-hints">
              {isVideo
                ? '单击/空格 播停 · ←/→ 微调进度 · 滚轮缩放 1×–4× · ESC 退出'
                : '滚轮缩放 1×–4× · 拖拽平移 · 双击切换 2× · ESC 退出'}
            </span>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
