import type { CharacterProfile } from '../../../../shared'
import type { BrandTheme } from '../../core/store/theme.store'
import { formatShortId } from '../../core/utils/format'
import { BrandCardFace, Icon, RuntimeMedia, sourceFromCoverUrl, type RuntimeMediaSource } from '../../ui'

export function ActivePlinth({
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
  const configured = profile.progress?.configured ?? 0
  const total = profile.progress?.total ?? 1
  const pct = Math.round((configured / Math.max(total, 1)) * 100)
  const coverSource =
    liveIdle && !profile.coverUrl
      ? liveIdle
      : sourceFromCoverUrl(profile.coverUrl ?? '/assets/runtime/base.webp', `${profile.name} 头像`, runtimeBase)

  return (
    <section className="active-plinth reg-frame" aria-label="当前使用角色">
      <div className="plinth-bg-beam" aria-hidden />
      <button type="button" className="plinth-hit" onClick={() => onOpen(profile.id)}>
        <div className="plinth-alcove">
          <div className="plinth-alcove-halo" aria-hidden />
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
            <h2 className="plinth-name">{profile.name}</h2>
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
          <div className="plinth-mini-card" aria-hidden>
            <BrandCardFace theme={theme} size="xs" />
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
                <span style={{ width: `${pct}%` }} />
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
}
