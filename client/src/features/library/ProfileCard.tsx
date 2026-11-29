import { memo, useEffect, useMemo, useRef } from 'react'
import type { CharacterProfile } from '../../../../shared'
import { usePrefetchProfileDetail } from '../../core/hooks/useStudioQueries'
import { useTheme } from '../../core/store/theme.store'
import { useUiPrefs } from '../../core/store/ui-prefs.store'
import { formatIndex, formatShortId } from '../../core/utils/format'
import {
  Badge,
  BrandCardFace,
  Button,
  Icon,
  RuntimeMedia,
  sourceFromCoverUrl,
  type RuntimeMediaSource,
} from '../../ui'
import { useCardFlipStage } from './useCardFlipStage'
import { useSpatialTilt } from './useSpatialTilt'

export const ProfileCard = memo(function ProfileCard({
  profile,
  index,
  isActive,
  runtimeBase,
  livePreviewSource,
  onOpen,
  onToggleFavorite,
  onRestore,
}: {
  profile: CharacterProfile
  index: number
  isActive: boolean
  runtimeBase?: RuntimeMediaSource | null
  livePreviewSource?: RuntimeMediaSource | null
  onOpen: (id: string) => void
  onToggleFavorite: (id: string) => void
  onRestore?: (id: string) => void
}) {
  const { theme, dark } = useTheme()
  const { prefs } = useUiPrefs()
  const prefetchProfile = usePrefetchProfileDetail()
  const cardRef = useRef<HTMLElement>(null)
  const specularRef = useRef<HTMLDivElement>(null)
  const stageZoneRef = useRef<HTMLDivElement>(null)
  const infoRef = useRef<HTMLButtonElement>(null)

  const configured = profile.progress?.configured ?? 0
  const total = profile.progress?.total ?? 1
  const pct = Math.round((configured / Math.max(total, 1)) * 100)

  const coverSource = useMemo(
    () =>
      sourceFromCoverUrl(
        profile.coverUrl ?? '/assets/runtime/base.webp',
        `${profile.name} 封面`,
        runtimeBase,
      ),
    [profile.coverUrl, profile.name, runtimeBase],
  )
  const plateIndex = formatIndex(index)

  const liveVideoUrl =
    livePreviewSource?.kind === 'video'
      ? dark && livePreviewSource.darkUrl
        ? livePreviewSource.darkUrl
        : livePreviewSource.url
      : null
  const usingDarkVideo = Boolean(dark && livePreviewSource?.darkUrl && liveVideoUrl === livePreviewSource.darkUrl)
  const canLivePreview = Boolean(
    liveVideoUrl && !profile.archivedAt && prefs.ambientFx && (isActive || !profile.coverUrl),
  )

  const flip = useCardFlipStage({ enabled: canLivePreview, videoUrl: liveVideoUrl })
  const isSpinning = flip.spinPhase === 'entering' || flip.spinPhase === 'leaving'
  const tilt = useSpatialTilt(cardRef, {
    maxTiltDeg: 4.8,
    disabled: isSpinning,
    damping: 0.15,
    specularRef,
  })

  useEffect(() => {
    const zone = stageZoneRef.current
    const info = infoRef.current
    if (!zone || !info) return
    let lastReserve = -1
    const sync = () => {
      const gap = parseFloat(window.getComputedStyle(zone).rowGap || '10') || 10
      const nextReserve = Math.ceil(info.offsetHeight + gap)
      if (nextReserve !== lastReserve) {
        lastReserve = nextReserve
        zone.style.setProperty('--info-reserve', `${nextReserve}px`)
      }
    }
    sync()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null
    ro?.observe(info)
    return () => ro?.disconnect()
  }, [prefs.cardScale, prefs.fontSize, profile.tags.length, profile.description])

  const openThis = () => onOpen(profile.id)

  return (
    <article
      ref={cardRef}
      className="gallery-plate"
      data-context-profile-id={profile.id}
      style={{ ['--stagger' as string]: Math.min(index - 1, 8) }}
      data-active={isActive ? 'true' : 'false'}
      data-archived={profile.archivedAt ? 'true' : 'false'}
      data-spin={flip.spinPhase}
      data-expanded={flip.isExpanded ? 'true' : 'false'}
      onPointerEnter={() => {
        prefetchProfile(profile.id)
        flip.onPointerEnter()
      }}
      onFocus={() => prefetchProfile(profile.id)}
      onPointerLeave={() => {
        flip.onPointerLeave()
        tilt.onPointerLeave()
      }}
      onPointerMove={tilt.onPointerMove}
    >
      <div className="plate-housing-specular" aria-hidden>
        <div ref={specularRef} className="plate-housing-specular-glow" />
      </div>

      <div className="plate-top-meta">
        <span className="plate-top-name">
          {theme === 'blackrock' && isActive ? (
            <Icon name="brsStar" size={10} className="brs-inline-star" />
          ) : null}
          <span>{profile.name}</span>
        </span>
        <span className="plate-top-index type-sculpted-num">
          {isActive ? `使用中 · ${plateIndex}` : `NO.${plateIndex}`}
        </span>
      </div>

      <div ref={stageZoneRef} className="plate-stage-zone">
        <div className="plate-layout-anchor" aria-hidden />

        <button
          ref={infoRef}
          type="button"
          className="plate-btn plate-info-plaque"
          onClick={openThis}
          tabIndex={flip.isExpanded ? -1 : 0}
          aria-label={`进入 ${profile.name}${profile.subtitle ? ` · ${profile.subtitle}` : ''} 详情`}
        >
          <div className="plate-bottom">
            <div className="plate-subtitle-row">
              <span className="plate-sub-label">{profile.subtitle || '默认人格'}</span>
              <span className="mono">
                {configured}/{total}
              </span>
            </div>
            <p className="plate-desc">{profile.description?.trim() || '尚未填写角色简介，点击进入详情编辑。'}</p>
            <div className="plate-foot-row">
              <div className="cluster" style={{ gap: 6 }}>
                {isActive ? <Badge tone="accent">使用中</Badge> : null}
                {profile.archivedAt ? <Badge tone="warn">已归档</Badge> : null}
                {profile.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="tag-chip">
                    {tag}
                  </span>
                ))}
                {profile.tags.length === 0 && !isActive && !profile.archivedAt ? (
                  <span className="mono">ID {formatShortId(profile.id)}</span>
                ) : null}
              </div>
              <Icon name="arrowRight" size={13} className="plate-enter-arrow" />
            </div>
            <div className="plate-progress" aria-hidden>
              <span style={{ transform: `scaleX(${pct / 100})` }} />
            </div>
          </div>
        </button>

        <div className="plate-media-wrap">
          <div className="plate-flip-scene">
            <div className="plate-flip-card">
              <div className="plate-face plate-face-front">
                <div className="plate-face-inner plate-canvas reg-frame">
                  <div className="plate-overlay-tools">
                    {profile.archivedAt && onRestore ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          onRestore(profile.id)
                        }}
                      >
                        <Icon name="restore" size={13} />
                        恢复
                      </Button>
                    ) : null}
                    <button
                      type="button"
                      className="fav-square"
                      data-on={profile.favorite ? 'true' : 'false'}
                      aria-label={profile.favorite ? '取消收藏' : '收藏'}
                      aria-pressed={profile.favorite}
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggleFavorite(profile.id)
                      }}
                    >
                      <Icon name={profile.favorite ? 'starFill' : 'star'} size={13} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="plate-media-hit"
                    onClick={openThis}
                    aria-label={`打开 ${profile.name}${profile.subtitle ? ` · ${profile.subtitle}` : ''}`}
                  >
                    <div className="plate-still-layer" data-hidden={flip.showLiveFace ? 'true' : 'false'}>
                      <div className="plate-vitrine-beam" aria-hidden />
                      <div className="plate-vitrine-floor" aria-hidden />
                      <RuntimeMedia
                        source={coverSource}
                        badge={false}
                        emptyTitle="暂无封面"
                        emptyNote="进入详情配置基础形象。"
                      />
                    </div>

                    {flip.mountLive && liveVideoUrl ? (
                      <div className="plate-live-layer" data-visible={flip.showLiveFace ? 'true' : 'false'}>
                        <video
                          ref={flip.videoRef}
                          key={liveVideoUrl}
                          className="media-img media-video"
                          data-dark-variant={usingDarkVideo ? 'true' : 'false'}
                          src={liveVideoUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          preload="auto"
                          onLoadedData={flip.ensureVideoPlaying}
                        />
                        <div className="plate-live-scrim" aria-hidden />
                        <div className="plate-live-caption" aria-hidden>
                          <span className="plate-live-pill">
                            <span className="exhibit-kicker-dot" style={{ width: 5, height: 5 }} />
                            LIVE
                          </span>
                          <span className="plate-live-sub">{profile.subtitle || '默认人格'}</span>
                          <Icon name="arrowRight" size={13} className="plate-live-arrow" />
                        </div>
                      </div>
                    ) : null}

                    <div className="plate-glass-glint" aria-hidden />
                  </button>
                </div>
                <div className="plate-flip-glint" aria-hidden />
              </div>

              <div className="plate-face plate-face-back" aria-hidden>
                <div className="plate-face-inner">
                  <BrandCardFace
                    theme={theme}
                    size="full"
                    bottomLeft={profile.name}
                    bottomRight={`NO.${plateIndex}`}
                    centerLabel={theme === 'daylight' ? `Folio · ${plateIndex}` : undefined}
                  />
                </div>
                <div className="plate-flip-glint" aria-hidden />
              </div>
            </div>
          </div>

          <div className="plate-fx-layer" aria-hidden>
            <svg className="plate-fx-svg" viewBox="0 0 260 360" preserveAspectRatio="none">
              <line className="fx-slash fx-slash-1" x1="-30" y1="96" x2="290" y2="12" />
              <line className="fx-slash fx-slash-2" x1="-30" y1="214" x2="290" y2="124" />
              <line className="fx-slash fx-slash-3" x1="-24" y1="322" x2="290" y2="236" />
            </svg>
            <span className="fx-ring" />
          </div>
        </div>
      </div>
    </article>
  )
})
