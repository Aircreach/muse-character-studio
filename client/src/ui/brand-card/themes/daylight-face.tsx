import { Icon } from '../../icons'
import type { BrandCardRenderProps } from '../types'

export function DaylightCardFace({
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
      className={`card-back card-back-daylight card-back-${size} ${muted ? 'card-back-muted' : ''} ${className}`.trim()}
    >
      <div className="cb-aura" aria-hidden />
      <svg className="cb-frame-svg" viewBox="0 0 240 330" preserveAspectRatio="none" aria-hidden>
        <rect
          x="12"
          y="12"
          width="216"
          height="306"
          rx="6"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.36"
          strokeWidth={isCompact ? '2.2' : '1.1'}
        />
        <rect
          x="19"
          y="19"
          width="202"
          height="292"
          rx="3"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeWidth={isCompact ? '1.5' : '0.85'}
        />
        <circle cx="120" cy="162" r="66" fill="none" stroke="currentColor" strokeOpacity="0.24" strokeWidth="1" />
        <circle cx="120" cy="162" r="50" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="2 4" strokeWidth="1" />
        {!isCompact ? (
          <path d="M120 82 V108 M120 216 V242 M40 162 H66 M174 162 H200" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
        ) : null}
      </svg>

      {!isCompact ? (
        <div className="cb-top-bar">
          <span>{topLeft ?? 'MUSE STUDIO'}</span>
          <span>{topRight ?? 'ARCHIVE'}</span>
        </div>
      ) : null}

      <div className="cb-center-seal">
        <Icon name="mark" size={markSize} className="cb-star-glow" />
        {size === 'full' || centerLabel ? (
          <span className="cb-seal-serif">{centerLabel ?? 'Folio'}</span>
        ) : null}
      </div>

      {!isCompact ? (
        <div className="cb-bottom-bar">
          <span className="cb-bottom-name">{bottomLeft ?? 'ARCHIVAL PLATE'}</span>
          <span>{bottomRight ?? 'ED.III'}</span>
        </div>
      ) : null}
    </div>
  )
}
