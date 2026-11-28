import { memo } from 'react'
import type { BrandTheme } from '../../core/store/theme.store'
import { Icon } from '../icons'

export const BrandCardHeaderIcon = memo(function BrandCardHeaderIcon({ theme }: { theme: BrandTheme }) {
  return (
    <span className="hud-card-emblem" data-theme-emblem={theme} aria-hidden>
      <span className="hud-card-emblem-spinner">
        <span className="hud-card-emblem-face hud-card-emblem-front">
          <Icon name={theme === 'blackrock' ? 'brsStar' : 'mark'} size={10} />
        </span>
        <span className="hud-card-emblem-face hud-card-emblem-back">
          <Icon name={theme === 'blackrock' ? 'brsStar' : 'mark'} size={10} />
        </span>
      </span>
    </span>
  )
})
