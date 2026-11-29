import { memo, type RefObject } from 'react'
import type { CharacterProfile } from '../../../../shared'
import { useTheme } from '../../core/store/theme.store'
import { formatShortId } from '../../core/utils/format'
import { Badge, Button, Icon, RuntimeMedia, type RuntimeMediaSource } from '../../ui'

export type WorkspaceTab = 'gallery' | 'settings' | 'generate' | 'references'

export const WORKSPACE_TABS: ReadonlyArray<{ value: WorkspaceTab; num: string; label: string }> = [
  { value: 'gallery', num: '01', label: '形象图集' },
  { value: 'settings', num: '02', label: '角色设定' },
  { value: 'generate', num: '03', label: '生成中心' },
  { value: 'references', num: '04', label: '参考素材' },
]

export const MonographSpine = memo(function MonographSpine({
  profile,
  isActive,
  portraitSource,
  tab,
  tabMeta,
  activating,
  deactivating,
  ringCircleRef,
  ringTextRef,
  onBack,
  onOpenEdit,
  onOpenDrawer,
  onPreviewPortrait,
  onActivate,
  onDeactivate,
  onSelectTab,
}: {
  profile: CharacterProfile
  isActive: boolean
  portraitSource: RuntimeMediaSource | null
  tab: WorkspaceTab
  tabMeta: Record<WorkspaceTab, string>
  activating: boolean
  deactivating: boolean
  ringCircleRef: RefObject<SVGCircleElement | null>
  ringTextRef: RefObject<HTMLSpanElement | null>
  onBack: () => void
  onOpenEdit: () => void
  onOpenDrawer: () => void
  onPreviewPortrait: () => void
  onActivate: () => void
  onDeactivate: () => void
  onSelectTab: (tab: WorkspaceTab) => void
}) {
  const { theme } = useTheme()
  const ringCircumference = 2 * Math.PI * 10

  return (
    <aside className="monograph-spine" aria-label="角色专刊侧栏">
      <div className="spine-top">
        <div className="spine-back-row">
          <button type="button" className="hud-action-text" onClick={onBack}>
            <Icon name="arrowLeft" size={14} />
            <span>返回角色档案</span>
          </button>
          <div className="cluster" style={{ gap: 6 }}>
            <button
              type="button"
              className="hud-action-text"
              aria-label="编辑角色资料"
              title="编辑角色资料"
              onClick={onOpenEdit}
            >
              <Icon name="edit" size={14} />
            </button>
            <button
              type="button"
              className="hud-action-text"
              aria-label="角色信息与管理"
              title="角色信息与管理"
              onClick={onOpenDrawer}
            >
              <Icon name="sliders" size={14} />
            </button>
          </div>
        </div>

        <div className="stack-sm">
          <div className="cluster" style={{ gap: 6 }}>
            {isActive ? <Badge tone="accent">使用中</Badge> : <Badge>未启用</Badge>}
            {profile.archivedAt ? <Badge tone="warn">已归档</Badge> : null}
          </div>

          <div className="spine-identity">
            <button
              type="button"
              className="spine-portrait"
              data-active={isActive ? 'true' : 'false'}
              aria-label="放大查看角色头像"
              onClick={onPreviewPortrait}
            >
              <RuntimeMedia source={portraitSource} mode="still" badge={false} emptyTitle="" />
            </button>

            <h1 className="active-profile-title">
              <span className="type-sculpted-title" data-text={profile.name}>
                {profile.name}
              </span>
              {profile.subtitle ? <span className="title-aside">{profile.subtitle}</span> : null}
            </h1>
          </div>

          <p className="prose">{profile.description?.trim() || '尚未填写角色简介，点击上方编辑图标补充。'}</p>

          {profile.tags.length > 0 ? (
            <div className="cluster" style={{ gap: 6 }}>
              {profile.tags.map((tag) => (
                <span key={tag} className="tag-chip">
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="action-row">
          {isActive ? (
            <Button
              variant="outline"
              size="sm"
              style={{ flex: 1 }}
              onClick={onDeactivate}
              loading={deactivating}
            >
              {deactivating ? '停用中…' : '停用角色'}
            </Button>
          ) : (
            <Button
              variant="accent"
              size="sm"
              style={{ flex: 1 }}
              onClick={onActivate}
              loading={activating}
              disabled={Boolean(profile.archivedAt)}
            >
              {activating ? '启用中…' : '设为当前角色'}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onOpenDrawer}>
            更多操作
          </Button>
        </div>

        <nav className="spine-nav" aria-label="专刊章节切换">
          {WORKSPACE_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              className="spine-nav-btn"
              aria-current={tab === t.value ? 'page' : undefined}
              onClick={() => onSelectTab(t.value)}
            >
              <span className="spine-nav-left">
                <span className="spine-nav-num">{t.num}</span>
                <span>{t.label}</span>
              </span>
              <span className="mono">{tabMeta[t.value]}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="spine-foot">
        <div className="scroll-ring-wrap" aria-label="页面阅读进度">
          <svg className="scroll-ring" viewBox="0 0 26 26" aria-hidden>
            <circle className="scroll-ring-track" cx="13" cy="13" r="10" />
            <circle
              ref={ringCircleRef}
              className="scroll-ring-fill"
              cx="13"
              cy="13"
              r="10"
              strokeDasharray={ringCircumference}
              strokeDashoffset={0}
            />
          </svg>
          <span ref={ringTextRef}>100%</span>
        </div>
        <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          {theme === 'blackrock' ? <Icon name="brsStar" size={9} className="brs-inline-star" /> : null}
          <span>ID {formatShortId(profile.id)}</span>
        </span>
      </div>
    </aside>
  )
})
