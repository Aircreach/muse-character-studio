import type { RefObject } from 'react'
import type { StateDefinition, StudioBackdrop } from '../../../../../shared'
import { formatIndex } from '../../../core/utils/format'
import {
  BrandCardFace,
  RuntimeMedia,
  SplitCompareStage,
  type IconName,
  type RuntimeMediaSource,
} from '../../../ui'

export function LoupeCarousel({
  carouselRef,
  backdrop,
  splitCompare,
  slideDir,
  animateSlide = false,
  activeDef,
  activeIdx,
  totalCount,
  allowCompare,
  activeLoupeSource,
  activeLocalSource,
  activeRuntimeSource,
  activeEmpty,
  prevDef,
  nextDef,
  prevSource,
  nextSource,
  onSelectState,
  onPreview,
}: {
  carouselRef: RefObject<HTMLDivElement | null>
  backdrop: StudioBackdrop
  splitCompare: boolean
  slideDir: 'next' | 'prev'
  animateSlide?: boolean
  activeDef: StateDefinition
  activeIdx: number
  totalCount: number
  allowCompare: boolean
  activeLoupeSource: RuntimeMediaSource | null
  activeLocalSource: RuntimeMediaSource | null
  activeRuntimeSource: RuntimeMediaSource | null
  activeEmpty: { title: string; note: string; icon: IconName }
  prevDef: StateDefinition | null
  nextDef: StateDefinition | null
  prevSource: RuntimeMediaSource | null
  nextSource: RuntimeMediaSource | null
  onSelectState: (stateKey: string, dir: 'next' | 'prev') => void
  onPreview: (source: RuntimeMediaSource, label: string) => void
}) {
  const leftCount = Math.max(0, activeIdx)
  const rightCount = Math.max(0, totalCount - 1 - activeIdx)

  return (
    <div
      ref={carouselRef}
      className="loupe-carousel"
      data-has-left={!splitCompare && leftCount > 0 ? 'true' : 'false'}
      data-has-right={!splitCompare && rightCount > 0 ? 'true' : 'false'}
    >
      {!splitCompare && leftCount >= 2 ? <div className="stack-ghost stack-left-2" aria-hidden /> : null}

      {!splitCompare && prevDef ? (
        <button
          type="button"
          className="stack-peek stack-left-1"
          aria-label={`切换至上一个状态：${prevDef.name}`}
          title={`上一个：${prevDef.name}`}
          onClick={() => onSelectState(prevDef.stateKey, 'prev')}
        >
          {prevSource ? (
            <RuntimeMedia source={prevSource} mode="still" badge={false} emptyTitle="" />
          ) : (
            <div className="stack-peek-empty">
              <BrandCardFace size="xs" muted />
            </div>
          )}
          <span className="stack-peek-veil" aria-hidden />
        </button>
      ) : null}

      <div className="loupe-stage-box reg-frame" data-backdrop={backdrop}>
        {splitCompare && allowCompare ? (
          <SplitCompareStage
            localSource={activeLocalSource}
            runtimeSource={activeRuntimeSource}
            runtimeEmptyTitle={activeEmpty.title}
            runtimeEmptyNote={activeEmpty.note}
          />
        ) : (
          <div
            key={activeDef.stateKey}
            className="loupe-stage-inner"
            data-dir={slideDir}
            data-animated={animateSlide ? 'true' : 'false'}
          >
            <RuntimeMedia
              source={activeLoupeSource}
              emptyTitle={activeEmpty.title}
              emptyNote={activeEmpty.note}
              emptyIcon={activeEmpty.icon}
              onActivate={(s) => onPreview(s, `${activeDef.name} · ${s.label}`)}
            />
          </div>
        )}
        {!splitCompare ? (
          <span className="loupe-stage-hud" aria-hidden>
            {formatIndex(activeIdx + 1)} / {formatIndex(totalCount)} // {activeDef.stateKey.toUpperCase()}
          </span>
        ) : null}
      </div>

      {!splitCompare && nextDef ? (
        <button
          type="button"
          className="stack-peek stack-right-1"
          aria-label={`切换至下一个状态：${nextDef.name}`}
          title={`下一个：${nextDef.name}`}
          onClick={() => onSelectState(nextDef.stateKey, 'next')}
        >
          {nextSource ? (
            <RuntimeMedia source={nextSource} mode="still" badge={false} emptyTitle="" />
          ) : (
            <div className="stack-peek-empty">
              <BrandCardFace size="xs" muted />
            </div>
          )}
          <span className="stack-peek-veil" aria-hidden />
        </button>
      ) : null}

      {!splitCompare && rightCount >= 2 ? <div className="stack-ghost stack-right-2" aria-hidden /> : null}
    </div>
  )
}
