import { memo, useEffect, useRef, useState } from 'react'
import { observeViewportVisibility } from '../../core/motion'
import type { BrandTheme } from '../../core/store/theme.store'
import { formatIndex } from '../../core/utils/format'
import { BrandCardFace, Icon } from '../../ui'
import { useSpatialTilt } from './useSpatialTilt'

export const AddProfileCard = memo(function AddProfileCard({
  nextNumber,
  theme,
  onClick,
}: {
  nextNumber: number
  theme: BrandTheme
  onClick: () => void
}) {
  const cardRef = useRef<HTMLButtonElement>(null)
  const specularRef = useRef<HTMLDivElement>(null)
  const rigRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(true)
  const formatted = formatIndex(nextNumber)

  const tilt = useSpatialTilt(cardRef, {
    maxTiltDeg: 3.2,
    damping: 0.14,
    specularRef,
    secondaryTiltRef: rigRef,
    secondaryBaseTransform: 'translate3d(0, -14px, 16px)',
    secondaryTiltScale: 2.8,
  })

  useEffect(() => {
    const el = cardRef.current
    if (!el) return
    return observeViewportVisibility(el, setInView, '40px 0px')
  }, [])

  return (
    <button
      ref={cardRef}
      type="button"
      className="add-plate-card reg-frame"
      data-in-view={inView ? 'true' : 'false'}
      onClick={onClick}
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
      aria-label="新建角色卡"
    >
      <div ref={specularRef} className="add-chamber-light" aria-hidden />

      <div className="add-plate-head" aria-hidden>
        <span className="add-head-kicker">
          <span className="add-head-jewel" />
          <span className="mono">NEW FOLIO</span>
        </span>
        <span className="add-head-num mono">+{formatted}</span>
      </div>

      <div className="add-chamber-stage" aria-hidden>
        <div className="add-stage-spotlight" />
        <div className="add-stage-horizon" />

        <div className="add-card-sculpture">
          <div ref={rigRef} className="add-sculpture-rig">
            <div className="add-pedestal-base">
              <span className="add-pedestal-ring add-pedestal-ring-outer" />
              <span className="add-pedestal-ring add-pedestal-ring-inner" />
              <span className="add-contact-shadow" />
            </div>

            <div className="add-sculpture-breathe">
              <div className="add-orbit-ring">
                <span className="add-orbit-spark" />
              </div>

              <div className="add-layer-ghost-wrap">
                <div className="add-layer-ghost">
                  <span className="add-ghost-grid" />
                  <span className="add-ghost-cross" />
                  <span className="add-ghost-code">SPEC // {formatted}</span>
                </div>
              </div>

              <div className="add-layer-mid-wrap">
                <div className="add-layer-mid">
                  <span className="add-mid-sheen" />
                </div>
              </div>

              <div className="add-card-slab">
                <span className="add-slab-extrude add-slab-extrude-3" />
                <span className="add-slab-extrude add-slab-extrude-1" />
                <div className="add-slab-face">
                  <BrandCardFace
                    theme={theme}
                    size="md"
                    topLeft="NEW"
                    topRight={`#${formatted}`}
                    bottomLeft="MUSE"
                    bottomRight=""
                  />
                  <div className="add-card-foil" />
                </div>
                <span className="add-card-plus-shadow" />
                <span className="add-card-plus-medallion-wrap">
                  <span className="add-card-plus-medallion">
                    <span className="add-medallion-ring" />
                    <Icon name="plus" size={14} />
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="add-plate-foot">
        <div className="add-foot-title-row">
          <span className="add-plate-title">新建角色卡</span>
          <Icon name="arrowRight" size={13} className="add-foot-arrow" />
        </div>
        <span className="add-plate-sub">开启新形象与独立人格档案</span>
      </div>
    </button>
  )
})
