import type { BrandTheme } from '../../core/store/theme.store'

export type BrandCardSize = 'full' | 'md' | 'sm' | 'xs'

export interface BrandCardFaceProps {
  theme?: BrandTheme
  size?: BrandCardSize
  muted?: boolean
  topLeft?: string
  topRight?: string
  bottomLeft?: string
  bottomRight?: string
  centerLabel?: string
  className?: string
}

export interface BrandCardRenderProps {
  size: BrandCardSize
  isCompact: boolean
  starSize: number
  markSize: number
  muted: boolean
  topLeft?: string
  topRight?: string
  bottomLeft?: string
  bottomRight?: string
  centerLabel?: string
  className: string
}
