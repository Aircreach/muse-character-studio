import type { PointerEvent as ReactPointerEvent } from 'react'
import type { CharacterProfile } from '../../../../shared'
import type { BrandTheme } from '../../core/store/theme.store'
import { Button, Icon } from '../../ui'

export interface StageStateDescriptor {
  readonly key: string
  readonly idx: string
  readonly label: string
  readonly en: string
}

export function StageHeadline({
  featured,
  isActive,
  currentStage,
  totalProfiles,
  theme,
  onOpenWorkspace,
  onOpenLibrary,
}: {
  featured: CharacterProfile
  isActive: boolean
  currentStage: StageStateDescriptor | undefined
  totalProfiles: number
  theme: BrandTheme
  onOpenWorkspace: (id: string) => void
  onOpenLibrary: () => void
}) {
  const onMagneticMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 10
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 8
    e.currentTarget.style.setProperty('--mag-x', `${dx.toFixed(1)}px`)
    e.currentTarget.style.setProperty('--mag-y', `${dy.toFixed(1)}px`)
  }

  const onMagneticLeave = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.style.setProperty('--mag-x', '0px')
    e.currentTarget.style.setProperty('--mag-y', '0px')
  }

  return (
    <div key={featured.id} className="exhibit-headline">
      <div className="reveal-mask">
        <div className="exhibit-kicker reveal-item" style={{ ['--delay' as string]: '40ms' }}>
          <span className="exhibit-kicker-dot" aria-hidden />
          <span>{isActive ? 'ACTIVE // 当前使用' : 'PREVIEW // 角色展示'}</span>
        </div>
      </div>

      <div className="reveal-mask">
        <h1 className="exhibit-title reveal-item" style={{ ['--delay' as string]: '110ms' }}>
          {featured.name}
        </h1>
      </div>

      <div className="reveal-mask">
        <div className="exhibit-subrow reveal-item" style={{ ['--delay' as string]: '170ms' }}>
          {featured.subtitle ? <span className="exhibit-subtitle">{featured.subtitle}</span> : null}
          {currentStage ? (
            <span className="exhibit-editorial-tag">
              No.{currentStage.idx} — {currentStage.en}
            </span>
          ) : null}
        </div>
      </div>

      <div className="reveal-mask">
        <p className="exhibit-quote reveal-item" style={{ ['--delay' as string]: '220ms' }}>
          {featured.description?.trim() || '完整融合角色视觉画廊与结构化人格设定的专属 Muse 档案。'}
        </p>
      </div>

      <div className="exhibit-actions reveal-item" style={{ ['--delay' as string]: '280ms' }}>
        <Button
          variant={theme === 'daylight' ? 'primary' : 'accent'}
          className="btn-magnetic"
          onPointerMove={onMagneticMove}
          onPointerLeave={onMagneticLeave}
          onClick={() => onOpenWorkspace(featured.id)}
        >
          <span>查看详情</span>
          <Icon name="arrowRight" size={14} />
        </Button>
        <Button variant="outline" onClick={onOpenLibrary}>
          全部角色 ({totalProfiles})
        </Button>
      </div>
    </div>
  )
}
