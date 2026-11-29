import { memo, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import type { CharacterProfile } from '../../../../shared'
import type { BrandTheme } from '../../core/store/theme.store'
import { Button, Icon } from '../../ui'

export interface StageStateDescriptor {
  readonly key: string
  readonly idx: string
  readonly label: string
  readonly en: string
}

export const StageHeadline = memo(function StageHeadline({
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
  const btnRectRef = useRef<DOMRect | null>(null)

  const onMagneticEnter = (e: ReactPointerEvent<HTMLButtonElement>) => {
    btnRectRef.current = e.currentTarget.getBoundingClientRect()
  }

  const onMagneticMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const rect = btnRectRef.current ?? e.currentTarget.getBoundingClientRect()
    btnRectRef.current = rect
    if (rect.width <= 0 || rect.height <= 0) return
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 9
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 7
    e.currentTarget.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`
  }

  const onMagneticLeave = (e: ReactPointerEvent<HTMLButtonElement>) => {
    btnRectRef.current = null
    e.currentTarget.style.transform = ''
  }

  return (
    <div key={featured.id} className="exhibit-headline">
      <div className="headline-rail" aria-hidden>
        {theme === 'blackrock' ? (
          <Icon name="brsStar" size={11} className="headline-rail-star" />
        ) : (
          <span className="headline-rail-node" />
        )}
        <span className="headline-rail-line" />
      </div>

      <div className="headline-content">
        <div className="reveal-mask">
          <div className="exhibit-kicker reveal-item" style={{ ['--delay' as string]: '20ms' }}>
            <span className="exhibit-kicker-dot" aria-hidden />
            <span>{isActive ? 'ACTIVE // 当前使用' : 'PREVIEW // 角色展示'}</span>
            <span className="exhibit-kicker-rule" aria-hidden />
            <span className="exhibit-kicker-latin">
              {theme === 'blackrock' ? 'Black★Rock' : theme === 'nocturne' ? 'Monograph' : 'Exhibition'}
            </span>
          </div>
        </div>

        <div className="reveal-mask">
          <h1 className="exhibit-title reveal-item" style={{ ['--delay' as string]: '60ms' }}>
            <span className="exhibit-title-ink type-sculpted-hero" data-text={featured.name}>
              {featured.name}
            </span>
          </h1>
        </div>

        <div className="reveal-mask">
          <div className="exhibit-subrow reveal-item" style={{ ['--delay' as string]: '105ms' }}>
            {featured.subtitle ? <span className="exhibit-subtitle">{featured.subtitle}</span> : null}
            {featured.subtitle && currentStage ? <span className="exhibit-sub-sep" aria-hidden /> : null}
            {currentStage ? (
              <span key={currentStage.key} className="exhibit-editorial-tag">
                <span className="exhibit-editorial-no">No.{currentStage.idx}</span>
                <span className="exhibit-editorial-dash">—</span>
                <span>{currentStage.en}</span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="reveal-mask">
          <p className="exhibit-quote reveal-item" style={{ ['--delay' as string]: '145ms' }}>
            {featured.description?.trim() || '完整融合角色视觉画廊与结构化人格设定的专属 Muse 档案。'}
          </p>
        </div>

        <div className="exhibit-actions reveal-item" style={{ ['--delay' as string]: '185ms' }}>
          <Button
            variant={theme === 'daylight' ? 'primary' : 'accent'}
            className="btn-magnetic exhibit-cta-primary"
            onPointerEnter={onMagneticEnter}
            onPointerMove={onMagneticMove}
            onPointerLeave={onMagneticLeave}
            onClick={() => onOpenWorkspace(featured.id)}
          >
            <span>查看详情</span>
            <Icon name="arrowRight" size={14} />
          </Button>
          <Button variant="outline" className="exhibit-cta-secondary" onClick={onOpenLibrary}>
            全部角色 ({totalProfiles})
          </Button>
        </div>
      </div>
    </div>
  )
})
