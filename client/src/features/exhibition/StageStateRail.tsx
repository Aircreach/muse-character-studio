import { memo } from 'react'
import type { StageStateDescriptor } from './StageHeadline'

export const StageStateRail = memo(function StageStateRail({
  states,
  activeKey,
  onSelect,
}: {
  states: readonly StageStateDescriptor[]
  activeKey: string
  onSelect: (key: string) => void
}) {
  return (
    <nav className="exhibit-rail" aria-label="切换角色实时动态状态">
      {states.map((s) => (
        <button
          key={s.key}
          type="button"
          className="rail-step"
          aria-pressed={activeKey === s.key}
          onClick={() => onSelect(s.key)}
        >
          <span className="rail-num">{s.idx}</span>
          <span>{s.label}</span>
          <span className="rail-tick" aria-hidden />
        </button>
      ))}
    </nav>
  )
})
