import { Icon } from '../../icons'
import type { BrandCardRenderProps } from '../types'

export function BlackRockCardFace({
  size,
  isCompact,
  starSize,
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
      className={`card-back card-back-blackrock card-back-${size} ${muted ? 'card-back-muted' : ''} ${className}`.trim()}
    >
      <div className="cb-brs-checker" aria-hidden />
      <div className="cb-brs-sheen" aria-hidden />
      <div className="cb-aura cb-aura-brs" aria-hidden />

      <svg className="cb-frame-svg" viewBox="0 0 240 330" preserveAspectRatio="none" aria-hidden>
        <path
          d="M20 8 H220 L232 20 V310 L220 322 H20 L8 310 V20 Z"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.58"
          strokeWidth={isCompact ? '2.1' : '0.95'}
        />
        <path
          d="M26 15 H214 L225 26 V304 L214 315 H26 L15 304 V26 Z"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth={isCompact ? '1.3' : '0.75'}
        />
        <path
          d="M8 38 V20 L20 8 H38 M202 8 H220 L232 20 V38 M8 292 V310 L20 322 H38 M202 322 H220 L232 310 V292"
          fill="none"
          stroke="#9be8ff"
          strokeOpacity="0.88"
          strokeWidth={isCompact ? '2.4' : '1.5'}
        />
        <polygon points="120,66 196,162 120,258 44,162" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.9" />
        <polygon points="120,84 180,162 120,240 60,162" fill="none" stroke="#80e3ff" strokeOpacity="0.34" strokeDasharray="2 3" strokeWidth="0.85" />
        <circle cx="120" cy="162" r="76" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.85" />
        <circle cx="120" cy="162" r="58" fill="none" stroke="currentColor" strokeOpacity="0.46" strokeDasharray="16 6 3 6" strokeWidth="1.05" />
        <circle cx="120" cy="162" r="42" fill="none" stroke="#b6f0ff" strokeOpacity="0.34" strokeWidth="0.75" />
        <path
          d="M52 198 Q106 164 148 144 Q180 128 206 106"
          fill="none"
          stroke="#7ce3ff"
          strokeOpacity="0.58"
          strokeWidth={isCompact ? '2' : '1.35'}
          strokeLinecap="round"
        />
        <path
          d="M72 206 Q116 174 156 154 Q182 140 198 126"
          fill="none"
          stroke="#00b8ff"
          strokeOpacity="0.34"
          strokeWidth="0.9"
          strokeLinecap="round"
        />

        {!isCompact ? (
          <>
            <path
              d="M15 144 H22 M15 153 H20 M15 162 H25 M15 171 H20 M15 180 H22 M225 144 H218 M225 153 H220 M225 162 H215 M225 171 H220 M225 180 H218"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
            <line x1="36" y1="162" x2="64" y2="162" stroke="#8be6ff" strokeOpacity="0.5" strokeWidth="0.9" />
            <line x1="176" y1="162" x2="204" y2="162" stroke="#8be6ff" strokeOpacity="0.5" strokeWidth="0.9" />
            <line x1="120" y1="54" x2="120" y2="88" stroke="#8be6ff" strokeOpacity="0.5" strokeWidth="0.9" />
            <line x1="120" y1="236" x2="120" y2="270" stroke="#8be6ff" strokeOpacity="0.5" strokeWidth="0.9" />
            <rect x="118.2" y="84.2" width="3.6" height="3.6" transform="rotate(45 120 86)" fill="#a8eeff" />
            <rect x="118.2" y="236.2" width="3.6" height="3.6" transform="rotate(45 120 238)" fill="#a8eeff" />
            <line x1="28" y1="40" x2="212" y2="40" stroke="currentColor" strokeOpacity="0.2" strokeWidth="0.75" />
            <line x1="28" y1="288" x2="212" y2="288" stroke="currentColor" strokeOpacity="0.2" strokeWidth="0.75" />
          </>
        ) : null}
      </svg>

      {!isCompact ? (
        <div className="cb-top-bar cb-top-brs">
          <span>{topLeft ?? 'AIRCREACH ★ MUSE'}</span>
          <span className="cb-ed-pill">{topRight ?? 'ED.III'}</span>
        </div>
      ) : null}

      <div className="cb-center-seal">
        <span className="cb-star-halo-ring" aria-hidden />
        <Icon name="brsStar" size={starSize} className="cb-star-glow cb-star-brs" />
        {size === 'full' || centerLabel ? (
          <div className="cb-brs-title-lockup">
            <span className="cb-brs-bar" aria-hidden />
            <span className="cb-seal-code">{centerLabel ?? 'BLACK ★ ROCK'}</span>
            <span className="cb-brs-bar" aria-hidden />
          </div>
        ) : null}
      </div>

      {!isCompact ? (
        <div className="cb-bottom-bar cb-bottom-brs">
          <span className="cb-bottom-name">{bottomLeft ?? 'COLLECTOR PLATE'}</span>
          <span className="cb-bottom-code">
            <span className="cb-gem-dot" aria-hidden />
            {bottomRight ?? 'ARCHIVE'}
          </span>
        </div>
      ) : null}
    </div>
  )
}
