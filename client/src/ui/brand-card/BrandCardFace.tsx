// client/src/ui/brand-card/BrandCardFace.tsx — [Strategy / Registry Pattern]
// Dispatches to theme-specific collector card renderers without branching monoliths.

import { memo, type ComponentType } from 'react'
import { useTheme, type BrandTheme } from '../../core/store/theme.store'
import { BlackRockCardFace } from './themes/blackrock-face'
import { DaylightCardFace } from './themes/daylight-face'
import { NocturneCardFace } from './themes/nocturne-face'
import type { BrandCardFaceProps, BrandCardRenderProps, BrandCardSize } from './types'

const FACE_STRATEGIES: Record<BrandTheme, ComponentType<BrandCardRenderProps>> = {
  blackrock: BlackRockCardFace,
  nocturne: NocturneCardFace,
  daylight: DaylightCardFace,
}

const STAR_SIZES: Record<BrandCardSize, number> = { full: 54, md: 36, sm: 23, xs: 16 }
const MARK_SIZES: Record<BrandCardSize, number> = { full: 42, md: 30, sm: 20, xs: 14 }

export const BrandCardFace = memo(function BrandCardFace({
  theme: themeProp,
  size = 'full',
  muted = false,
  topLeft,
  topRight,
  bottomLeft,
  bottomRight,
  centerLabel,
  className = '',
}: BrandCardFaceProps) {
  const { theme: activeTheme } = useTheme()
  const theme = themeProp ?? activeTheme
  const FaceComponent = FACE_STRATEGIES[theme] ?? DaylightCardFace

  return (
    <FaceComponent
      size={size}
      isCompact={size === 'sm' || size === 'xs'}
      starSize={STAR_SIZES[size]}
      markSize={MARK_SIZES[size]}
      muted={muted}
      topLeft={topLeft}
      topRight={topRight}
      bottomLeft={bottomLeft}
      bottomRight={bottomRight}
      centerLabel={centerLabel}
      className={className}
    />
  )
})
