import { memo, useMemo, useRef } from 'react'
import type { CharacterProfile } from '../../../../shared'
import { usePrefetchProfileDetail } from '../../core/hooks/useStudioQueries'
import type { BrandTheme } from '../../core/store/theme.store'
import { formatShortId } from '../../core/utils/format'
import { BrandCardFace, Icon, RuntimeMedia, sourceFromCoverUrl, type RuntimeMediaSource } from '../../ui'
import { useSpatialTilt } from './useSpatialTilt'

export const ActivePlinth = memo(function ActivePlinth({
  profile,
  theme,
  runtimeBase,
  liveIdle,
  onOpen,
}: {
  profile: CharacterProfile
  theme: BrandTheme
  runtimeBase: RuntimeMediaSource | null
  liveIdle: RuntimeMediaSource | null
  onOpen: (id: string) => void
}) {
  const plinthRef = useRef<HTMLElement>(null)
  const specularRef = useRef<HTMLDivElement>(null)
  const prefetchProfile = usePrefetchProfileDetail()
  const tilt = useSpatialTilt(plinthRef, {
    maxTiltDeg: 2.4,
    damping: 0.13,
    liftPx: -2,
    specularRef,
  })

  const configured = profile.progress?.configured ?? 0
  const total = profile.progress?.total ?? 1
  const pct = Math.round((configured / Math.max(total, 1)) * 100)

  const coverSource = useMemo(
    () =>
      liveIdle && !profile.coverUrl
        ? liveIdle
        : sourceFromCoverUrl(profile.coverUrl ?? '/assets/runtime/base.webp', `${profile.name} 头像`, runtimeBase),
    [liveIdle, profile.coverUrl, profile.name, runtimeBase],
  )

  return (
    <section
      ref={plinthRef}
      className="active-plinth reg-frame"
      data-context-profile-id={profile.id}
      aria-label="当前使用角色"
      onPointerEnter={() => prefetchProfile(profile.id)}
      onFocus={() => prefetchProfile(profile.id)}
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
    >
      <div className="plinth-bg-beam" aria-hidden />
      <div ref={specularRef} className="plinth-specular-wash" aria-hidden />
      <button type="button" className="plinth-hit" onClick={() => onOpen(profile.id)}>
        <div className="plinth-alcove">
          <div className="plinth-alcove-beam" aria-hidden />
          <div className="plinth-alcove-halo" aria-hidden />
          <div className="plinth-alcove-floor" aria-hidden />
          <div className="plinth-alcove-star" aria-hidden>
            <Icon name={theme === 'blackrock' ? 'brsStar' : 'mark'} size={94} />
          </div>
          <RuntimeMedia source={coverSource} badge={false} emptyTitle="" />
        </div>

        <div className="plinth-body">
          <div className="plinth-kicker-row">
            <span className="spotlight-badge">
              <span className="exhibit-kicker-dot" style={{ width: 5, height: 5 }} aria-hidden />
              当前使用
            </span>
            <span className="plinth-serif-tag">Featured Persona</span>
            <span className="mono">ID {formatShortId(profile.id)}</span>
          </div>

          <div className="plinth-name-row">
            <h2 className="plinth-name">
              <span className="type-sculpted-title" data-text={profile.name}>
                {profile.name}
              </span>
            </h2>
            {profile.subtitle ? <span className="plinth-sub">{profile.subtitle}</span> : null}
          </div>

          <p className="plinth-desc">
            {profile.description?.trim() || '完整维护当前角色的视觉素材、动态状态与结构化人格设定。'}
          </p>

          {profile.tags.length > 0 ? (
            <div className="cluster" style={{ gap: 6, marginTop: 2 }}>
              {profile.tags.slice(0, 4).map((t) => (
                <span key={t} className="tag-chip">
                  {t}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="plinth-wing">
          <div className="plinth-mini-stage" aria-hidden>
            <span className="plinth-mini-shadow" />
            <div className="plinth-mini-card">
              <span className="plinth-mini-edge" />
              <div className="plinth-mini-face">
                <BrandCardFace theme={theme} size="xs" />
              </div>
            </div>
          </div>

          <div className="plinth-wing-meta">
            <div className="spotlight-meter">
              <div className="spotlight-meter-head">
                <span className="meta">配置进度</span>
                <span className="mono">
                  {configured}/{total} · {pct}%
                </span>
              </div>
              <div className="plate-progress" aria-hidden>
                <span style={{ transform: `scaleX(${pct / 100})` }} />
              </div>
            </div>
            <span className="plinth-cta">
              <span>查看详情</span>
              <Icon name="arrowRight" size={14} />
            </span>
          </div>
        </div>
      </button>
    </section>
  )
})
