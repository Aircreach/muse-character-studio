import { memo, useEffect, useState } from 'react'
import { useTheme } from '../../core/store/theme.store'
import { BrandCardFace, BrandCardSpinner } from '../brand-card'
import type { IconName } from '../icons'
import type { RuntimeMediaSource } from './media-source'

export type RuntimeMediaMode = 'autoplay' | 'controls' | 'still'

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
}: {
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
}) {
  const { dark } = useTheme()
  const [failed, setFailed] = useState<string | null>(null)
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)

  useEffect(() => {
    setFailed(null)
  }, [source?.url, source?.darkUrl, dark])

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

  const playUrl =
    dark && source.darkUrl && failed !== source.darkUrl
      ? source.darkUrl
      : failed !== source.url
        ? source.url
        : null
  const poster = source.posterUrl ?? null
  const posterFailed = poster !== null && failed === poster

  const usingDarkVariant = Boolean(dark && source.darkUrl && playUrl === source.darkUrl)
  const effectivePoster = usingDarkVariant ? undefined : (poster ?? undefined)
  const isReady = playUrl !== null && loadedUrl === playUrl
  const shouldShowLoader =
    (showLoader ?? (mode === 'autoplay' && source.kind === 'video')) && playUrl !== null && !isReady

  let media: React.ReactNode
  if (playUrl) {
    media =
      source.kind === 'video' ? (
        <video
          key={playUrl}
          className={`${className} media-video`}
          data-dark-variant={usingDarkVariant ? 'true' : 'false'}
          data-ready={isReady ? 'true' : 'false'}
          src={playUrl}
          poster={effectivePoster}
          autoPlay={mode !== 'still'}
          loop={mode !== 'still'}
          muted={mode === 'autoplay' || mode === 'still'}
          controls={mode === 'controls'}
          playsInline
          preload={mode === 'still' ? 'auto' : 'metadata'}
          onLoadedData={() => setLoadedUrl(playUrl)}
          onCanPlay={() => setLoadedUrl(playUrl)}
          onPlaying={() => setLoadedUrl(playUrl)}
          onError={() => setFailed(playUrl)}
        />
      ) : (
        <img
          key={playUrl}
          className={className}
          data-dark-variant={usingDarkVariant ? 'true' : 'false'}
          data-ready={isReady ? 'true' : 'false'}
          src={playUrl}
          alt={source.alt}
          loading="lazy"
          onLoad={() => setLoadedUrl(playUrl)}
          onError={() => setFailed(playUrl)}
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

  const loaderOverlay = shouldShowLoader ? (
    <div className="media-loading-overlay" aria-hidden>
      <BrandCardSpinner size={loaderSize} />
    </div>
  ) : null

  const kindBadge = badge ? <span className="media-kind">{source.label}</span> : null
  if (onActivate) {
    return (
      <button
        type="button"
        className="media-hit"
        onClick={() => onActivate(source)}
        aria-label={`预览 ${source.alt}`}
      >
        {media}
        {loaderOverlay}
        {kindBadge}
      </button>
    )
  }
  return (
    <>
      {media}
      {loaderOverlay}
      {kindBadge}
    </>
  )
})
