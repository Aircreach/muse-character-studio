import type { BrandTheme } from '../../core/store/theme.store'
import { formatIndex } from '../../core/utils/format'
import { BrandCardFace, Icon } from '../../ui'

export function AddProfileCard({
  nextNumber,
  theme,
  onClick,
}: {
  nextNumber: number
  theme: BrandTheme
  onClick: () => void
}) {
  const formatted = formatIndex(nextNumber)
  return (
    <button type="button" className="add-plate-card reg-frame" onClick={onClick} aria-label="新建角色卡">
      <div className="add-plate-head" aria-hidden>
        <span className="mono">NEW FOLIO</span>
        <span className="mono">+{formatted}</span>
      </div>

      <div className="add-card-sculpture" aria-hidden>
        <div className="add-card-ghost">
          <span className="add-card-ghost-cross" />
        </div>
        <div className="add-card-hero">
          <BrandCardFace
            theme={theme}
            size="md"
            topLeft="NEW"
            topRight="+"
            bottomLeft="MUSE FOLIO"
            bottomRight={`NO.${formatted}`}
          />
          <div className="add-card-foil" />
          <span className="add-card-plus-badge">
            <Icon name="plus" size={15} />
          </span>
        </div>
      </div>

      <div className="add-plate-foot">
        <span className="add-plate-title">新建角色卡</span>
        <span className="add-plate-sub">开启新形象与独立人格档案</span>
      </div>
    </button>
  )
}
