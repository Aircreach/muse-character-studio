import { useMemo, useState } from 'react'
import type { CharacterProfile } from '../../../../shared'
import { formatIndex } from '../../core/utils/format'
import { Badge, Icon, RuntimeMedia, sourceFromCoverUrl, type RuntimeMediaSource } from '../../ui'

export function ArchiveIndexView({
  profiles,
  activeProfileId,
  runtimeBase,
  onOpen,
}: {
  profiles: CharacterProfile[]
  activeProfileId: string | null
  runtimeBase: RuntimeMediaSource | null
  onOpen: (id: string) => void
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const previewProfile = useMemo(() => {
    if (profiles.length === 0) return null
    return (
      profiles.find((p) => p.id === hoveredId) ??
      profiles.find((p) => p.id === activeProfileId) ??
      profiles[0]
    )
  }, [activeProfileId, hoveredId, profiles])

  const previewIndex = previewProfile ? profiles.findIndex((p) => p.id === previewProfile.id) + 1 : 1

  return (
    <div className="index-split">
      <div className="index-list" role="list" aria-label="角色列表">
        {profiles.map((profile, idx) => {
          const configured = profile.progress?.configured ?? 0
          const total = profile.progress?.total ?? 1
          const active = profile.id === activeProfileId
          const isPreviewing = previewProfile?.id === profile.id
          return (
            <button
              key={profile.id}
              type="button"
              role="listitem"
              className="index-row"
              data-previewing={isPreviewing ? 'true' : 'false'}
              onMouseEnter={() => setHoveredId(profile.id)}
              onFocus={() => setHoveredId(profile.id)}
              onClick={() => onOpen(profile.id)}
            >
              <span className="mono">{formatIndex(idx + 1)}</span>
              <span style={{ fontWeight: 600 }}>{profile.name}</span>
              <span style={{ color: 'var(--ink-2)' }}>{profile.subtitle || '默认人格'}</span>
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
          )
        })}
      </div>

      {previewProfile ? (
        <aside className="index-preview-box reg-frame" aria-label="角色预览">
          <div key={previewProfile.id} className="index-preview-stage">
            <RuntimeMedia
              source={sourceFromCoverUrl(
                previewProfile.coverUrl ?? '/assets/runtime/base.webp',
                `${previewProfile.name} 预览`,
                runtimeBase,
              )}
              badge={false}
              emptyTitle="暂无封面"
              emptyNote="点击列表项进入详情配置。"
            />
          </div>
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
}
