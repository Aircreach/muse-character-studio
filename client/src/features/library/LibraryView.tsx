import { memo, useDeferredValue, useMemo, useState } from 'react'
import type { CharacterProfile } from '../../../../shared'
import { useTheme } from '../../core/store/theme.store'
import { useUiPrefs, type CardScalePreset } from '../../core/store/ui-prefs.store'
import { formatIndex } from '../../core/utils/format'
import {
  ArchiveSkeleton,
  BlackRockAtmosphere,
  Button,
  EmptyState,
  Icon,
  SearchInput,
  Segmented,
  type RuntimeMediaSource,
} from '../../ui'
import { ActivePlinth } from './ActivePlinth'
import { AddProfileCard } from './AddProfileCard'
import { ArchiveIndexView } from './ArchiveIndexView'
import { ProfileCard } from './ProfileCard'

const DENSITY_OPTIONS: ReadonlyArray<{ value: CardScalePreset; label: string }> = [
  { value: 'compact', label: 'S' },
  { value: 'standard', label: 'M' },
  { value: 'large', label: 'L' },
]

export const LibraryView = memo(function LibraryView({
  allProfiles,
  activeProfileId,
  runtimeMap,
  loading,
  error,
  onOpen,
  onToggleFavorite,
  onRestore,
  onOpenCreate,
}: {
  allProfiles: CharacterProfile[]
  activeProfileId: string | null
  runtimeMap: Map<string, RuntimeMediaSource>
  loading: boolean
  error: boolean
  onOpen: (id: string) => void
  onToggleFavorite: (id: string) => void
  onRestore: (id: string) => void
  onOpenCreate: () => void
}) {
  const { theme, descriptor } = useTheme()
  const { prefs, updatePrefs } = useUiPrefs()
  const [query, setQuery] = useState('')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [mode, setMode] = useState<'wall' | 'index'>('wall')

  const deferredQuery = useDeferredValue(query)
  const filtered = deferredQuery.trim().length > 0 || onlyFavorites

  const profiles = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase()
    if (!q && !onlyFavorites) return allProfiles
    return allProfiles.filter((profile) => {
      if (onlyFavorites && !profile.favorite) return false
      if (!q) return true
      return (
        profile.name.toLowerCase().includes(q) ||
        (profile.subtitle ?? '').toLowerCase().includes(q) ||
        (profile.description ?? '').toLowerCase().includes(q)
      )
    })
  }, [allProfiles, deferredQuery, onlyFavorites])

  const runtimeBase = runtimeMap.get('base') ?? null
  const liveIdle = runtimeMap.get('idle') ?? null

  const activeProfile = useMemo(
    () => allProfiles.find((p) => p.id === activeProfileId) ?? null,
    [activeProfileId, allProfiles],
  )
  const favCount = useMemo(() => allProfiles.filter((p) => p.favorite).length, [allProfiles])

  if (loading) return <ArchiveSkeleton />

  if (error) {
    return (
      <div className="archive-canvas">
        <div className="archive-scroll">
          <EmptyState title="档案加载失败" body="请刷新页面重试。数据保存在服务端，本地编辑草稿不会丢失。" />
        </div>
      </div>
    )
  }

  return (
    <div className="archive-canvas">
      <div className="archive-backdrop" aria-hidden>
        <div className="archive-skylight" />
        <div className="archive-ambient-glow" />
        <div className="archive-grid-mesh" />
        <div className="archive-floor-plane" />
        <BlackRockAtmosphere variant="archive" />
        <div className="archive-watermark">
          <Icon name={theme === 'blackrock' ? 'brsStar' : 'mark'} size={420} />
        </div>
      </div>

      <header className="archive-header">
        <div className="archive-masthead">
          <div className="archive-eyebrow">
            {theme === 'blackrock' ? (
              <Icon name="brsStar" size={10} className="brs-inline-star" />
            ) : (
              <span className="exhibit-kicker-dot" style={{ width: 5, height: 5 }} aria-hidden />
            )}
            <span>{descriptor.vaultEyebrow}</span>
          </div>
          <div className="archive-title-row">
            <h1 className="archive-title">
              <span className="archive-title-cn type-sculpted-title" data-text="角色档案">
                角色档案
              </span>
              <span className="archive-title-serif type-sculpted-serif">Collection</span>
            </h1>
            <span className="archive-title-divider" aria-hidden />
            <div className="archive-stats">
              <span className="mono">{formatIndex(allProfiles.length)} FOLIOS</span>
              {favCount > 0 ? <span className="badge badge-accent">收藏 {favCount}</span> : null}
            </div>
          </div>
        </div>

        <div className="archive-controls">
          <div className="archive-toolbar-dock">
            <SearchInput
              placeholder="搜索名称或副标题"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="筛选角色卡"
            />
            <div className="archive-controls-row">
              <Segmented
                ariaLabel="收藏筛选"
                value={onlyFavorites ? 'fav' : 'all'}
                onChange={(value) => setOnlyFavorites(value === 'fav')}
                options={[
                  { value: 'all', label: '全部' },
                  { value: 'fav', label: '收藏', icon: 'star' },
                ]}
              />
              <Segmented
                ariaLabel="切换展示方式"
                value={mode}
                onChange={(value) => setMode(value as 'wall' | 'index')}
                options={[
                  { value: 'wall', label: '卡片', icon: 'grid' },
                  { value: 'index', label: '列表', icon: 'list' },
                ]}
              />
              <Button variant="primary" size="sm" onClick={onOpenCreate}>
                <Icon name="plus" size={14} />
                新建角色
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="archive-scroll">
        {!filtered && activeProfile ? (
          <ActivePlinth
            profile={activeProfile}
            theme={theme}
            runtimeBase={runtimeBase}
            liveIdle={liveIdle}
            onOpen={onOpen}
          />
        ) : null}

        {profiles.length > 0 ? (
          <div className="vault-section-rail">
            <div className="vault-rail-left">
              <span className="mono" style={{ color: 'var(--flame-text)' }}>
                01 //
              </span>
              <span className="vault-rail-title">{filtered ? '筛选结果' : '馆藏角色'}</span>
              <span className="mono">{formatIndex(profiles.length)}</span>
              <span className="vault-rail-line" aria-hidden />
            </div>

            {mode === 'wall' ? (
              <div className="vault-rail-right">
                <span className="vault-hint-chip">悬停翻面动态预览</span>
                <div className="density-switch" role="group" aria-label="快捷切换卡片尺寸">
                  {DENSITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className="density-btn"
                      aria-pressed={prefs.cardScale === opt.value}
                      onClick={() => updatePrefs({ cardScale: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {profiles.length === 0 ? (
          <EmptyState
            title={filtered ? '没有匹配的角色' : '暂无角色档案'}
            body={
              filtered
                ? '更换搜索关键词或取消收藏筛选以查看全部角色。'
                : '新建第一张角色卡，开始管理形象素材与人格设定。'
            }
            action={
              filtered ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery('')
                    setOnlyFavorites(false)
                  }}
                >
                  重置筛选
                </Button>
              ) : (
                <Button variant="primary" size="sm" onClick={onOpenCreate}>
                  <Icon name="plus" size={14} />
                  新建角色
                </Button>
              )
            }
          />
        ) : mode === 'wall' ? (
          <div className="wall-grid" data-count={profiles.length}>
            {profiles.map((profile, idx) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                index={idx + 1}
                isActive={profile.id === activeProfileId}
                runtimeBase={runtimeBase}
                livePreviewSource={liveIdle}
                onOpen={onOpen}
                onToggleFavorite={onToggleFavorite}
                onRestore={profile.archivedAt ? onRestore : undefined}
              />
            ))}

            {!filtered ? (
              <AddProfileCard nextNumber={allProfiles.length + 1} theme={theme} onClick={onOpenCreate} />
            ) : null}
          </div>
        ) : (
          <ArchiveIndexView
            profiles={profiles}
            activeProfileId={activeProfileId}
            runtimeBase={runtimeBase}
            onOpen={onOpen}
            onToggleFavorite={onToggleFavorite}
          />
        )}

        <footer className="vault-colophon" aria-hidden>
          <span>{descriptor.colophon}</span>
          <span>{formatIndex(allProfiles.length)} FOLIOS INDEXED</span>
        </footer>
      </div>
    </div>
  )
})
