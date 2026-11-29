// client/src/ui/media/RuntimeMedia.tsx — Smart viewport-aware media runtime component.
// - Fast-paths light-theme `still` & idle `hover-play` videos to lightweight async-decoded <img> when a matching poster exists.
// - In dark themes with a `-dark.mp4` variant, `hover-play` keeps a single paused `preload="metadata"` video at rest
//   (zero white-background flash, zero idle playback decoding) and calls `.play()` / `.pause()` directly on hover.
// - Shares a single pooled IntersectionObserver + visibilitychange guard to pause off-screen/hidden videos.
// - Uses value-equal React.memo comparison on RuntimeMediaSource to prevent spurious re-renders.

import { memo, useEffect, useRef, useState } from 'react'
import { observeViewportVisibility } from '../../core/motion'
import { useTheme } from '../../core/store/theme.store'
import { BrandCardFace, BrandCardSpinner } from '../brand-card'
import type { IconName } from '../icons'
import type { RuntimeMediaSource } from './media-source'

export type RuntimeMediaMode = 'autoplay' | 'controls' | 'still' | 'hover-play'

export interface RuntimeMediaProps {
  source: RuntimeMediaSource | null
  className?: string
  badge?: boolean
  emptyTitle?: string
  emptyNote?: string
  emptyIcon?: IconName
  onActivate?: (source: RuntimeMediaSource) => void
  mode?: RuntimeMediaMode
  showLoader?: boolean
  loaderSize?: 'sm' | 'md'
}

function sourcesEqual(a: RuntimeMediaSource | null, b: RuntimeMediaSource | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return (
    a.kind === b.kind &&
    a.url === b.url &&
    a.darkUrl === b.darkUrl &&
    a.posterUrl === b.posterUrl &&
    a.label === b.label &&
    a.alt === b.alt
  )
}

function propsEqual(prev: RuntimeMediaProps, next: RuntimeMediaProps): boolean {
  return (
    sourcesEqual(prev.source, next.source) &&
    prev.className === next.className &&
    prev.badge === next.badge &&
    prev.emptyTitle === next.emptyTitle &&
    prev.emptyNote === next.emptyNote &&
    prev.emptyIcon === next.emptyIcon &&
    prev.mode === next.mode &&
    prev.showLoader === next.showLoader &&
    prev.loaderSize === next.loaderSize &&
    prev.onActivate === next.onActivate
  )
}

export const RuntimeMedia = memo(function RuntimeMedia({
  source,
  className = 'media-img',
  badge = true,
  emptyTitle = '暂无画面',
  emptyNote,
  emptyIcon: _emptyIcon = 'image',
  onActivate,
  mode = 'autoplay',
  showLoader,
  loaderSize = 'sm',
}: RuntimeMediaProps) {
  const { dark } = useTheme()
  const [failed, setFailed] = useState<string | null>(null)
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  const [hoverPlaying, setHoverPlaying] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    setFailed(null)
  }, [source?.url, source?.darkUrl, dark])

  useEffect(() => {
    if (mode !== 'hover-play') setHoverPlaying(false)
  }, [mode, source?.url])

  const playUrl = source
    ? dark && source.darkUrl && failed !== source.darkUrl
      ? source.darkUrl
      : failed !== source.url
        ? source.url
        : null
    : null

  const poster = source?.posterUrl ?? null
  const posterFailed = poster !== null && failed === poster
  const prefersDarkVideo = Boolean(dark && source?.kind === 'video' && source.darkUrl && playUrl === source.darkUrl)

  // Fast-path to lightweight <img> poster only when it matches the active theme (light mode or no dark video variant).
  // In dark mode with a dark video variant, a paused `preload="metadata"` video shows the seamless dark first frame
  // with zero active playback overhead and zero white-box flash!
  const renderVideoAsPosterImg = Boolean(
    source?.kind === 'video' &&
      poster &&
      !posterFailed &&
      !prefersDarkVideo &&
      (mode === 'still' || (mode === 'hover-play' && !hoverPlaying)),
  )

  const effectiveImgUrl = renderVideoAsPosterImg ? poster : source?.kind !== 'video' ? playUrl : null
  const isVideoElement = Boolean(source?.kind === 'video' && playUrl && !renderVideoAsPosterImg)
  const shouldPlayVideo = mode === 'autoplay' || mode === 'controls' || (mode === 'hover-play' && hoverPlaying)

  // Immediately mark cached images or already-decoded videos as ready so they never flash a shimmer/black frame
  useEffect(() => {
    if (effectiveImgUrl) {
      const img = imgRef.current
      if (img && img.complete && img.naturalWidth > 0) {
        setLoadedUrl(effectiveImgUrl)
      }
      return
    }
    if (isVideoElement && playUrl) {
      const video = videoRef.current
      if (video && video.readyState >= 2) {
        setLoadedUrl(playUrl)
      }
    }
  }, [effectiveImgUrl, isVideoElement, playUrl])

  // Control hover-play play/pause seamlessly without unmounting the video element
  useEffect(() => {
    if (!isVideoElement || mode !== 'hover-play') return
    const video = videoRef.current
    if (!video) return
    if (hoverPlaying && !document.hidden) {
      if (video.paused) void video.play().catch(() => undefined)
    } else if (!video.paused) {
      video.pause()
    }
  }, [hoverPlaying, isVideoElement, mode, playUrl])

  // Pause off-screen or background-tab videos automatically via shared ViewportObserver
  useEffect(() => {
    if (!isVideoElement || !shouldPlayVideo) return
    const video = videoRef.current
    if (!video) return

    let visible = true
    const syncPlayback = () => {
      if (visible && !document.hidden) {
        if (video.paused) void video.play().catch(() => undefined)
      } else if (!video.paused) {
        video.pause()
      }
    }

    const stopObserve = observeViewportVisibility(
      video,
      (inView) => {
        visible = inView
        syncPlayback()
      },
      '140px 0px',
    )

    document.addEventListener('visibilitychange', syncPlayback)
    return () => {
      stopObserve()
      document.removeEventListener('visibilitychange', syncPlayback)
    }
  }, [isVideoElement, shouldPlayVideo, playUrl])

  if (!source) {
    return (
      <div className="media-empty">
        <div className="media-empty-card-wrap" aria-hidden>
          <BrandCardFace size="sm" muted />
        </div>
        {emptyTitle ? <span className="media-empty-title">{emptyTitle}</span> : null}
        {emptyNote ? <span className="media-empty-note">{emptyNote}</span> : null}
      </div>
    )
  }

  const usingDarkVariant = Boolean(dark && source.darkUrl && playUrl === source.darkUrl && !renderVideoAsPosterImg)
  const effectivePoster = usingDarkVariant ? undefined : (poster ?? undefined)
  const readyTarget = isVideoElement ? playUrl : effectiveImgUrl
  const isReady = readyTarget !== null && loadedUrl === readyTarget
  const shouldShowVideoLoader =
    isVideoElement &&
    (showLoader ?? (mode === 'autoplay' && source.kind === 'video')) &&
    playUrl !== null &&
    !isReady
  const shouldShowShimmer =
    !shouldShowVideoLoader &&
    showLoader !== false &&
    !isReady &&
    (effectiveImgUrl !== null || (isVideoElement && playUrl !== null))

  let media: React.ReactNode
  if (isVideoElement && playUrl) {
    media = (
      <video
        ref={videoRef}
        key={playUrl}
        className={`${className} media-video`}
        data-dark-variant={usingDarkVariant ? 'true' : 'false'}
        data-ready={isReady ? 'true' : 'false'}
        src={playUrl}
        poster={effectivePoster}
        autoPlay={shouldPlayVideo}
        loop={mode !== 'still'}
        muted={mode !== 'controls'}
        controls={mode === 'controls'}
        playsInline
        preload={mode === 'still' || (mode === 'hover-play' && !hoverPlaying) ? 'metadata' : 'auto'}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget
          if (v.readyState >= 2) {
            setLoadedUrl(playUrl)
          } else if (!shouldPlayVideo && v.paused && v.currentTime === 0) {
            // Force Chromium/WebKit to decode and paint frame 0 on paused preload="metadata" clips
            try {
              v.currentTime = 0.001
            } catch {
              // ignore non-seekable streams
            }
          }
        }}
        onLoadedData={() => setLoadedUrl(playUrl)}
        onSeeked={(e) => {
          if (e.currentTarget.readyState >= 2) setLoadedUrl(playUrl)
        }}
        onCanPlay={() => setLoadedUrl(playUrl)}
        onPlaying={() => setLoadedUrl(playUrl)}
        onError={() => setFailed(playUrl)}
      />
    )
  } else if (effectiveImgUrl) {
    media = (
      <img
        ref={imgRef}
        key={effectiveImgUrl}
        className={className}
        data-dark-variant={usingDarkVariant ? 'true' : 'false'}
        data-ready={isReady ? 'true' : 'false'}
        src={effectiveImgUrl}
        alt={source.alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoadedUrl(effectiveImgUrl)}
        onError={() => setFailed(effectiveImgUrl)}
      />
    )
  } else if (poster && !posterFailed) {
    media = (
      <img
        className={className}
        data-dark-variant="false"
        src={poster}
        alt={source.alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(poster)}
      />
    )
  } else {
    return (
      <div className="media-empty">
        <div className="media-empty-card-wrap" aria-hidden>
          <BrandCardFace size="sm" muted />
        </div>
        <span className="media-empty-title">媒体加载失败</span>
        <span className="media-empty-note">该媒体文件无法播放或显示，请检查文件是否存在。</span>
      </div>
    )
  }

  const loaderOverlay = shouldShowVideoLoader ? (
    <div className="media-loading-overlay" aria-hidden>
      <BrandCardSpinner size={loaderSize} />
    </div>
  ) : shouldShowShimmer ? (
    <div className="media-shimmer-veil" aria-hidden />
  ) : null

  const kindBadge = badge ? <span className="media-kind">{source.label}</span> : null
  const hoverHandlers =
    mode === 'hover-play' && source.kind === 'video'
      ? {
          onPointerEnter: () => setHoverPlaying(true),
          onPointerLeave: () => setHoverPlaying(false),
          onFocus: () => setHoverPlaying(true),
          onBlur: () => setHoverPlaying(false),
        }
      : undefined

  if (onActivate) {
    return (
      <button
        type="button"
        className="media-hit"
        onClick={() => onActivate(source)}
        aria-label={`预览 ${source.alt}`}
        {...hoverHandlers}
      >
        {media}
        {loaderOverlay}
        {kindBadge}
      </button>
    )
  }
  if (hoverHandlers) {
    return (
      <div className="media-hit" {...hoverHandlers}>
        {media}
        {loaderOverlay}
        {kindBadge}
      </div>
    )
  }
  return (
    <>
      {media}
      {loaderOverlay}
      {kindBadge}
    </>
  )
}, propsEqual)
