import { memo, useEffect, useRef, type RefObject } from 'react'
import {
  getEffectiveStateKind,
  isStateEffectiveConfigurable,
  type GroupedStateDefs,
  type StateDefinition,
  type StateSlot,
} from '../../../../../shared'
import { BrandCardFace, Icon, RuntimeMedia, sourceFromAsset, type RuntimeMediaSource } from '../../../ui'

export const FilmstripDeck = memo(function FilmstripDeck({
  deckRef,
  stripRef,
  edges,
  orderedDefs,
  slotMap,
  runtimeMedia,
  activeStateKey,
  onSyncEdges,
  onSelectState,
}: {
  deckRef: RefObject<HTMLDivElement | null>
  stripRef: RefObject<HTMLDivElement | null>
  edges: { left: boolean; right: boolean }
  orderedDefs: GroupedStateDefs
  slotMap: Map<string, StateSlot>
  runtimeMedia: Map<string, RuntimeMediaSource>
  activeStateKey: string
  onSyncEdges: () => void
  onSelectState: (stateKey: string, dir: 'next' | 'prev') => void
}) {
  const tileRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const activeIdx = orderedDefs.all.findIndex((d) => d.stateKey === activeStateKey)

  useEffect(() => {
    const tile = tileRefs.current[activeStateKey]
    if (!tile) return
    tile.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    const timer = window.setTimeout(onSyncEdges, 340)
    return () => window.clearTimeout(timer)
  }, [activeStateKey, onSyncEdges])

  const renderTile = (def: StateDefinition) => {
    const slot = slotMap.get(def.stateKey)
    const sel = slot?.assets.find((a) => a.isSelected) ?? slot?.assets[0]
    const kind = getEffectiveStateKind(def)
    const isCfg = isStateEffectiveConfigurable(def)
    const rt = kind === 'runtime_active' && def.runtimeStateKey ? runtimeMedia.get(def.runtimeStateKey) ?? null : null
    const thumbSource =
      kind === 'base'
        ? sel
          ? sourceFromAsset(sel)
          : null
        : kind === 'runtime_active'
          ? isCfg
            ? (sel ? sourceFromAsset(sel) : rt)
            : rt
          : sel
            ? sourceFromAsset(sel)
            : null
    const dotTone =
      kind === 'base' || isCfg
        ? sel
          ? 'dot-good'
          : 'dot-warn'
        : kind === 'runtime_active'
          ? 'dot-accent'
          : kind === 'runtime_retired' && sel
            ? 'dot-warn'
            : 'dot-neutral'

    return (
      <button
        key={def.stateKey}
        ref={(el) => {
          tileRefs.current[def.stateKey] = el
        }}
        type="button"
        className="film-tile"
        aria-current={activeStateKey === def.stateKey ? 'true' : undefined}
        onClick={() => {
          const nextIdx = orderedDefs.all.findIndex((item) => item.stateKey === def.stateKey)
          onSelectState(def.stateKey, nextIdx > activeIdx ? 'next' : 'prev')
        }}
      >
        <div className="film-thumb">
          {thumbSource ? (
            <RuntimeMedia source={thumbSource} mode="still" badge={false} emptyTitle="" />
          ) : (
            <div className="film-empty">
              <BrandCardFace size="xs" muted />
            </div>
          )}
        </div>
        <div className="film-label">
          <span className="ellipsis">{def.name}</span>
          <span className={`film-dot ${dotTone}`} aria-hidden />
        </div>
      </button>
    )
  }

  return (
    <div ref={deckRef} className="filmstrip-deck" data-fade-left={edges.left} data-fade-right={edges.right}>
      <button
        type="button"
        className="film-nav-btn film-nav-left"
        data-available={edges.left ? 'true' : 'false'}
        disabled={!edges.left}
        tabIndex={edges.left ? 0 : -1}
        aria-label="向左翻阅状态胶片"
        title="向左翻页（支持滚轮）"
        onClick={() => stripRef.current?.scrollBy({ left: -280, behavior: 'smooth' })}
      >
        <Icon name="chevronLeft" size={15} />
      </button>

      <div
        ref={stripRef}
        className="filmstrip"
        role="navigation"
        aria-label="全部状态胶片条"
        onScroll={onSyncEdges}
      >
        {orderedDefs.base.map(renderTile)}
        {orderedDefs.runtime.length > 0 ? (
          <>
            <span className="film-sep" aria-hidden />
            {orderedDefs.runtime.map(renderTile)}
          </>
        ) : null}
        {orderedDefs.extension.length > 0 ? (
          <>
            <span className="film-sep" aria-hidden />
            {orderedDefs.extension.map(renderTile)}
          </>
        ) : null}
      </div>

      <button
        type="button"
        className="film-nav-btn film-nav-right"
        data-available={edges.right ? 'true' : 'false'}
        disabled={!edges.right}
        tabIndex={edges.right ? 0 : -1}
        aria-label="向右翻阅状态胶片"
        title="向右翻页（支持滚轮）"
        onClick={() => stripRef.current?.scrollBy({ left: 280, behavior: 'smooth' })}
      >
        <Icon name="chevronRight" size={15} />
      </button>
    </div>
  )
})
