import { memo } from 'react'
import { useTheme } from '../core/store/theme.store'
import { useUiPrefs } from '../core/store/ui-prefs.store'

export type BlackRockAtmosphereVariant = 'archive' | 'system' | 'workspace'

/**
 * Lightweight, 100% GPU-composited Aircreach ★ [Black Rock] Hollow World architectural decor layer.
 * Brings iconic BRS motifs (isometric obsidian checkerboard monoliths, architectural chains,
 * star-constellation reticle, checkered corner veil, and drifting azure soul-flame motes)
 * into Archive, System, and Workspace views with zero JS frame loop overhead.
 */
export const BlackRockAtmosphere = memo(function BlackRockAtmosphere({
  variant,
}: {
  variant: BlackRockAtmosphereVariant
}) {
  const { theme } = useTheme()
  const { prefs } = useUiPrefs()

  if (theme !== 'blackrock') return null

  return (
    <div
      className={`brs-atmo brs-atmo-${variant}`}
      data-fx={prefs.ambientFx ? 'on' : 'off'}
      aria-hidden
    >
      {/* Subtle Hollow-World Checkered Obsidian Corner Wash */}
      <div className="brs-atmo-checker" />

      {/* Precision Orbital Star-Constellation Telemetry Reticle */}
      <svg className="brs-atmo-reticle" viewBox="0 0 520 520" fill="none">
        <circle cx="260" cy="260" r="236" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.9" strokeDasharray="3 9" />
        <circle cx="260" cy="260" r="184" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="24 12 4 12" />
        <circle cx="260" cy="260" r="126" stroke="currentColor" strokeOpacity="0.14" strokeWidth="0.8" />
        <path d="M260 12 V54 M260 466 V508 M12 260 H54 M466 260 H508" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1" />
        <polygon points="260,56 266,64 260,72 254,64" fill="currentColor" fillOpacity="0.5" />
        <polygon points="260,448 266,456 260,464 254,456" fill="currentColor" fillOpacity="0.5" />
      </svg>

      {/* Architectural Vertical Chain-Link Tether */}
      <svg className="brs-atmo-chain brs-atmo-chain-r" viewBox="0 0 28 280" fill="none">
        <rect x="8" y="6" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
        <line x1="14" y1="28" x2="14" y2="54" stroke="currentColor" strokeWidth="1.2" />
        <rect x="8" y="48" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
        <line x1="14" y1="70" x2="14" y2="96" stroke="currentColor" strokeWidth="1.2" />
        <rect x="8" y="90" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
        <line x1="14" y1="112" x2="14" y2="138" stroke="currentColor" strokeWidth="1.2" />
        <rect x="8" y="132" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
        <line x1="14" y1="154" x2="14" y2="180" stroke="currentColor" strokeWidth="1.2" />
        <rect x="8" y="174" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
        <line x1="14" y1="196" x2="14" y2="222" stroke="currentColor" strokeWidth="1.2" />
        <rect x="8" y="216" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
      </svg>

      {/* Peripheral Floating 3D Isometric Obsidian Checkerboard Monoliths */}
      <div className="brs-atmo-cube brs-atmo-cube-a">
        <span className="brs-mono-face brs-mono-top" />
        <span className="brs-mono-face brs-mono-front" />
        <span className="brs-mono-face brs-mono-side" />
      </div>
      <div className="brs-atmo-cube brs-atmo-cube-b">
        <span className="brs-mono-face brs-mono-top" />
        <span className="brs-mono-face brs-mono-front" />
        <span className="brs-mono-face brs-mono-side" />
      </div>

      {/* Pure-CSS Drifting Azure Soul-Flame Embers (Zero JS Overhead) */}
      {prefs.ambientFx ? (
        <div className="brs-atmo-embers">
          <span className="brs-mote brs-mote-1" />
          <span className="brs-mote brs-mote-2" />
          <span className="brs-mote brs-mote-3" />
          <span className="brs-mote brs-mote-4" />
          <span className="brs-mote brs-mote-5" />
          <span className="brs-mote brs-mote-6" />
        </div>
      ) : null}
    </div>
  )
})
