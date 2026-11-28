import { Icon } from '../../icons'
import type { BrandCardRenderProps } from '../types'

export function NocturneCardFace({
  size,
  isCompact,
  markSize,
  muted,
  topLeft,
  topRight,
  bottomLeft,
  bottomRight,
  centerLabel,
  className,
}: BrandCardRenderProps) {
  return (
    <div
      className={`card-back card-back-nocturne card-back-${size} ${muted ? 'card-back-muted' : ''} ${className}`.trim()}
    >
      <div className="cb-aura" aria-hidden />
      <svg className="cb-frame-svg" viewBox="0 0 240 330" preserveAspectRatio="none" aria-hidden>
        <rect
          x="11"
          y="11"
          width="218"
          height="308"
          rx="8"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.52"
          strokeWidth={isCompact ? '2.2' : '1.1'}
        />
        <rect
          x="18"
          y="18"
          width="204"
          height="294"
          rx="4"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.24"
          strokeWidth={isCompact ? '1.5' : '0.85'}
        />
        <polygon points="120,86 184,162 120,238 56,162" fill="none" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1.1" />
        <circle cx="120" cy="162" r="64" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
        <circle cx="120" cy="162" r="46" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="0.95" />
        {!isCompact ? (
          <path d="M120 26 V46 M120 284 V304" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
        ) : null}
      </svg>

      {!isCompact ? (
        <div className="cb-top-bar">
          <span>{topLeft ?? 'MUSE // NOCTURNE'}</span>
          <span>{topRight ?? 'SILVER'}</span>
        </div>
      ) : null}

      <div className="cb-center-seal">
        <Icon name="mark" size={markSize} className="cb-star-glow" />
        {size === 'full' || centerLabel ? (
          <span className="cb-seal-serif">{centerLabel ?? 'Monograph'}</span>
        ) : null}
      </div>

      {!isCompact ? (
        <div className="cb-bottom-bar">
          <span className="cb-bottom-name">{bottomLeft ?? 'SILVER PROOF'}</span>
          <span>{bottomRight ?? 'NO.00'}</span>
        </div>
      ) : null}
    </div>
  )
}
