import { memo, useMemo, useRef, useState } from 'react'
import type { CharacterProfile } from '../../../../shared'
import { usePrefetchProfileDetail } from '../../core/hooks/useStudioQueries'
import { formatIndex } from '../../core/utils/format'
import { Badge, Icon, RuntimeMedia, sourceFromCoverUrl, type RuntimeMediaSource } from '../../ui'
import { useSpatialTilt } from './useSpatialTilt'

export const ArchiveIndexView = memo(function ArchiveIndexView({
  profiles,
  activeProfileId,
  runtimeBase,
  onOpen,
  onToggleFavorite,
}: {
  profiles: CharacterProfile[]
  activeProfileId: string | null
  runtimeBase: RuntimeMediaSource | null
  onOpen: (id: string) => void
  onToggleFavorite?: (id: string) => void
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const previewRef = useRef<HTMLElement>(null)
  const glintRef = useRef<HTMLDivElement>(null)
  const prefetchProfile = usePrefetchProfileDetail()
  const previewTilt = useSpatialTilt(previewRef, {
    maxTiltDeg: 3.8,
    damping: 0.14,
    liftPx: 0,
    specularRef: glintRef,
  })

  const previewProfile = useMemo(() => {
    if (profiles.length === 0) return null
    return (
      profiles.find((p) => p.id === hoveredId) ??
      profiles.find((p) => p.id === activeProfileId) ??
      profiles[0]
    )
  }, [activeProfileId, hoveredId, profiles])

  const previewIndex = previewProfile ? profiles.findIndex((p) => p.id === previewProfile.id) + 1 : 1

  const previewSource = useMemo(
    () =>
      previewProfile
        ? sourceFromCoverUrl(
            previewProfile.coverUrl ?? '/assets/runtime/base.webp',
            `${previewProfile.name} 预览`,
            runtimeBase,
          )
        : null,
    [previewProfile, runtimeBase],
  )

  return (
    <div className="index-split">
      <div className="index-list" role="list" aria-label="角色列表">
        <div className="index-list-head" aria-hidden>
          <span className="mono">NO.</span>
          <span className="mono">CHARACTER</span>
          <span className="mono">PERSONA</span>
          <span className="mono">TAGS</span>
          <span className="mono" style={{ textAlign: 'right' }}>
            SLOTS
          </span>
          <span />
        </div>
        {profiles.map((profile, idx) => {
          const configured = profile.progress?.configured ?? 0
          const total = profile.progress?.total ?? 1
          const active = profile.id === activeProfileId
          const isPreviewing = previewProfile?.id === profile.id
          return (
            <div
              key={profile.id}
              role="listitem"
              className="index-row"
              data-context-profile-id={profile.id}
              data-previewing={isPreviewing ? 'true' : 'false'}
              onMouseEnter={() => {
                setHoveredId(profile.id)
                prefetchProfile(profile.id)
              }}
              onFocus={() => {
                setHoveredId(profile.id)
                prefetchProfile(profile.id)
              }}
            >
              <button
                type="button"
                className="index-row-main"
                onClick={() => onOpen(profile.id)}
              >
                <span className="index-num mono">{formatIndex(idx + 1)}</span>
                <span className="index-name">{profile.name}</span>
                <span className="index-persona">{profile.subtitle || '默认人格'}</span>
                <span className="cluster" style={{ gap: 5 }}>
                  {active ? <Badge tone="accent">使用中</Badge> : null}
                  {profile.archivedAt ? <Badge tone="warn">已归档</Badge> : null}
                  {!active &&
                    !profile.archivedAt &&
                    profile.tags.slice(0, 2).map((t) => (
                      <span key={t} className="tag-chip">
                        {t}
                      </span>
                    ))}
                </span>
                <span className="mono" style={{ textAlign: 'right' }}>
                  {configured}/{total}
                </span>
                <Icon name="arrowRight" size={14} className="index-arrow" />
              </button>
              {onToggleFavorite ? (
                <button
                  type="button"
                  className="index-fav-btn"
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
              ) : null}
            </div>
          )
        })}
      </div>

      {previewProfile ? (
        <aside
          ref={previewRef}
          className="index-preview-box reg-frame"
          aria-label="角色预览"
          onPointerMove={previewTilt.onPointerMove}
          onPointerLeave={previewTilt.onPointerLeave}
        >
          <div key={previewProfile.id} className="index-preview-stage">
            <div className="index-vitrine-beam" aria-hidden />
            <div className="index-vitrine-floor" aria-hidden />
            <RuntimeMedia
              source={previewSource}
              badge={false}
              emptyTitle="暂无封面"
              emptyNote="点击列表项进入详情配置。"
            />
          </div>
          <div ref={glintRef} className="index-vitrine-glint" aria-hidden />
          <div className="index-preview-cap">
            <div className="stack-sm" style={{ gap: 2 }}>
              <span className="plate-top-name">{previewProfile.name}</span>
              <span className="meta">{previewProfile.subtitle || '默认人格'}</span>
            </div>
            <span className="mono">NO.{formatIndex(previewIndex)}</span>
          </div>
        </aside>
      ) : null}
    </div>
  )
})
