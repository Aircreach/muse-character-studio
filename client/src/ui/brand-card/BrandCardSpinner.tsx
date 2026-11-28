import { memo } from 'react'
import { BrandCardFace } from './BrandCardFace'
import type { BrandCardSize } from './types'

export const BrandCardSpinner = memo(function BrandCardSpinner({
  size = 'md',
  label,
}: {
  size?: 'sm' | 'md' | 'lg'
  label?: string
}) {
  const faceSize: BrandCardSize = size === 'sm' ? 'xs' : 'sm'
  return (
    <div className={`brand-loader brand-loader-${size}`} role="status" aria-live="polite">
      <div className="brand-loader-stage" aria-hidden>
        <span className="brand-loader-orbit" />
        <div className="brand-loader-card">
          <div className="brand-loader-face brand-loader-front">
            <BrandCardFace size={faceSize} />
          </div>
          <div className="brand-loader-face brand-loader-back">
            <BrandCardFace size={faceSize} />
          </div>
        </div>
        <span className="brand-loader-shadow" />
      </div>
      {label ? <span className="brand-loader-label">{label}</span> : null}
    </div>
  )
})
