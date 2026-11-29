import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getDeclaredRuntimeStates, type Capabilities, type CharacterProfile } from '../../../../shared'
import { useProfileDetail } from '../../core/hooks/useStudioQueries'
import { mediaPreloader } from '../../core/media/media-preloader'
import { useTheme } from '../../core/store/theme.store'
import { useUiPrefs } from '../../core/store/ui-prefs.store'
import { formatIndex, formatShortId } from '../../core/utils/format'
import {
  Button,
  EmptyState,
  ExhibitionSkeleton,
  Icon,
  PreviewDialog,
  RuntimeMedia,
  sourceFromCoverUrl,
  type RuntimeMediaSource,
} from '../../ui'
import { BlackRockEmbers } from './BlackRockEmbers'
import { StageHeadline, type StageStateDescriptor } from './StageHeadline'
import { StageStateRail } from './StageStateRail'
import { useStageParallax } from './useStageParallax'

const STAGE_EN_LABELS: Record<string, string> = {
  idle: 'Idle',
  waking: 'Awakening',
  working: 'In Focus',
  making_something: 'Crafting',
  milestone_level_up: 'Milestone',
  connecting: 'Connecting',
  waiting_for_subagents: 'Awaiting Agents',
}

function formatStateEnLabel(stateKey: string): string {
  const known = STAGE_EN_LABELS[stateKey]
  if (known) return known
  return stateKey
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export const ExhibitionHome = memo(function ExhibitionHome({
  profiles,
  activeProfileId,
  capabilities,
  runtimeMap,
  loading,
  error,
  onOpenWorkspace,
  onOpenLibrary,
  onOpenCreate,
}: {
  profiles: CharacterProfile[]
  activeProfileId: string | null
  capabilities: Capabilities | null
  runtimeMap: Map<string, RuntimeMediaSource>
  loading: boolean
  error: boolean
  onOpenWorkspace: (id: string) => void
  onOpenLibrary: () => void
  onOpenCreate: () => void
}) {
  const { theme, descriptor, dark } = useTheme()
  const { prefs } = useUiPrefs()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [stageState, setStageState] = useState<string>('')
  const [switching, setSwitching] = useState(false)
  const [switchSeq, setSwitchSeq] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const stageRef = useRef<HTMLElement>(null)
  const floorRef = useRef<HTMLDivElement>(null)
  const beamRef = useRef<HTMLDivElement>(null)
  const haloRef = useRef<HTMLDivElement>(null)
  const starRef = useRef<HTMLDivElement>(null)
  const ghostRef = useRef<HTMLSpanElement>(null)
  const figureWrapRef = useRef<HTMLDivElement>(null)
  const telemetryRef = useRef<HTMLSpanElement>(null)
  const wheelLockRef = useRef(0)
  const switchTimerRef = useRef<number | null>(null)

  const visibleProfiles = useMemo(() => profiles.filter((p) => !p.archivedAt), [profiles])

  const featured = useMemo(() => {
    if (profiles.length === 0) return null
    if (selectedId) {
      const match = profiles.find((p) => p.id === selectedId)
      if (match) return match
    }
    return (
      profiles.find((p) => p.id === activeProfileId) ??
      profiles.find((p) => p.favorite && !p.archivedAt) ??
      profiles.find((p) => !p.archivedAt) ??
      profiles[0]
    )
  }, [activeProfileId, profiles, selectedId])

  const detail = useProfileDetail(featured?.id ?? null)

  const availableStates = useMemo<StageStateDescriptor[]>(() => {
    const declared = capabilities
      ? getDeclaredRuntimeStates(capabilities)
      : Array.from(runtimeMap.keys())
          .filter((key) => key !== 'base')
          .map((stateKey) => ({ stateKey, name: stateKey, kind: '运行时状态' }))

    const mountedRuntime = declared
      .filter((s) => runtimeMap.has(s.stateKey))
      .map((s, idx) => ({
        key: s.stateKey,
        idx: formatIndex(idx + 1),
        label: s.name || s.stateKey,
        en: formatStateEnLabel(s.stateKey),
      }))

    return [
      ...mountedRuntime,
      {
        key: 'base_portrait',
        idx: formatIndex(mountedRuntime.length + 1),
        label: '基准原图',
        en: 'Reference Plate',
      },
    ]
  }, [capabilities, runtimeMap])

  const effectiveStageState = useMemo(() => {
    if (stageState && availableStates.some((s) => s.key === stageState)) return stageState
    return availableStates[0]?.key ?? 'base_portrait'
  }, [availableStates, stageState])

  const runtimeBase = runtimeMap.get('base') ?? null

  const stageSource = useMemo(() => {
    if (effectiveStageState !== 'base_portrait') {
      const live = runtimeMap.get(effectiveStageState)
      if (live) return live
    }
    const baseSelected = detail.data?.slots.find((s) => s.stateKey === 'base')?.assets.find((a) => a.isSelected)
    if (baseSelected?.url) {
      return sourceFromCoverUrl(baseSelected.url, `${featured?.name ?? 'Muse'} 主视觉`, runtimeBase)
    }
    if (featured?.coverUrl) {
      return sourceFromCoverUrl(featured.coverUrl, `${featured.name} 主视觉`, runtimeBase)
    }
    return sourceFromCoverUrl('/assets/runtime/base.webp', `${featured?.name ?? 'Muse'} 主视觉`, runtimeBase)
  }, [detail.data, effectiveStageState, featured, runtimeBase, runtimeMap])

  useEffect(() => {
    return () => {
      if (switchTimerRef.current != null) window.clearTimeout(switchTimerRef.current)
    }
  }, [])

  // Idle-warm the next adjacent exhibition state so rail/wheel switching feels instantaneous
  useEffect(() => {
    if (availableStates.length <= 1) return
    const idx = availableStates.findIndex((s) => s.key === effectiveStageState)
    if (idx === -1) return
    const nextState = availableStates[(idx + 1) % availableStates.length]
    if (!nextState) return
    const src = nextState.key === 'base_portrait' ? runtimeBase : runtimeMap.get(nextState.key)
    if (!src) return
    const url = dark && src.darkUrl ? src.darkUrl : src.url
    mediaPreloader.warm(url, src.kind)
  }, [availableStates, dark, effectiveStageState, runtimeBase, runtimeMap])

  const handleStateSwitch = useCallback(
    (nextKey: string) => {
      if (nextKey === effectiveStageState) return
      if (switchTimerRef.current != null) window.clearTimeout(switchTimerRef.current)
      setSwitching(true)
      switchTimerRef.current = window.setTimeout(() => {
        switchTimerRef.current = null
        setStageState(nextKey)
        setSwitchSeq((n) => n + 1)
        setSwitching(false)
      }, 160)
    },
    [effectiveStageState],
  )

  const handlePersonaSwitch = useCallback(
    (nextId: string) => {
      if (nextId === featured?.id) return
      if (switchTimerRef.current != null) window.clearTimeout(switchTimerRef.current)
      setSwitching(true)
      switchTimerRef.current = window.setTimeout(() => {
        switchTimerRef.current = null
        setSelectedId(nextId)
        setSwitchSeq((n) => n + 1)
        setSwitching(false)
      }, 160)
    },
    [featured?.id],
  )

  const openLightbox = useCallback(() => setLightboxOpen(true), [])

  useStageParallax({
    stageRef,
    floorRef,
    beamRef,
    haloRef,
    starRef,
    ghostRef,
    figureWrapRef,
    telemetryRef,
    resetKey: featured?.id,
  })

  useEffect(() => {
    if (!featured || lightboxOpen) return

    const stepState = (dir: 1 | -1) => {
      if (availableStates.length <= 1) return
      const idx = availableStates.findIndex((s) => s.key === effectiveStageState)
      const next = availableStates[(idx + dir + availableStates.length) % availableStates.length]
      if (next) handleStateSwitch(next.key)
    }

    const stepPersona = (dir: 1 | -1) => {
      if (visibleProfiles.length <= 1) return
      const idx = visibleProfiles.findIndex((p) => p.id === featured.id)
      const next = visibleProfiles[(idx + dir + visibleProfiles.length) % visibleProfiles.length]
      if (next) handlePersonaSwitch(next.id)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (event.key === 'ArrowDown') {
        event.preventDefault()
        stepState(1)
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        stepState(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        stepPersona(1)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        stepPersona(-1)
      } else if (event.key === ' ' && target?.tagName !== 'BUTTON') {
        event.preventDefault()
        setLightboxOpen(true)
      }
    }

    const onWheel = (event: WheelEvent) => {
      if (window.innerWidth <= 1080) return
      const target = event.target as HTMLElement | null
      if (target?.closest('.atelier-drawer, .command, .popover, .modal')) return
      if (Math.abs(event.deltaY) < 48) return
      const now = Date.now()
      if (now - wheelLockRef.current < 650) return
      wheelLockRef.current = now
      stepState(event.deltaY > 0 ? 1 : -1)
    }

    window.addEventListener('keydown', onKeyDown)
    const stageEl = stageRef.current
    stageEl?.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      stageEl?.removeEventListener('wheel', onWheel)
    }
  }, [availableStates, effectiveStageState, featured, handlePersonaSwitch, handleStateSwitch, lightboxOpen, visibleProfiles])

  if (loading) return <ExhibitionSkeleton />

  if (error) {
    return (
      <div className="archive-canvas">
        <EmptyState title="展厅连接失败" body="请确认本地后端服务正在运行后刷新重试。" />
      </div>
    )
  }

  if (!featured) {
    return (
      <div className="archive-canvas">
        <EmptyState
          title="展厅尚无陈列角色"
          body="创建第一张角色卡，开始管理你的 Muse 形象与人格档案。"
          action={
            <Button variant="primary" onClick={onOpenCreate}>
              <Icon name="plus" size={15} />
              新建角色卡
            </Button>
          }
        />
      </div>
    )
  }

  const isActive = featured.id === activeProfileId
  const currentStage = availableStates.find((s) => s.key === effectiveStageState) ?? availableStates[0]
  const ghostLabel = descriptor.ghostLabel ?? featured.name

  return (
    <section ref={stageRef} className="exhibit-stage" aria-label="当前焦点角色展厅">
      <div ref={floorRef} className="perspective-floor" aria-hidden />
      <div ref={beamRef} className="horizon-beam" aria-hidden />

      <BlackRockEmbers active={theme === 'blackrock' && prefs.ambientFx} />

      <div className="stage-backdrop-art" aria-hidden>
        <div ref={haloRef} className="stage-flame-halo" />
        {theme === 'blackrock' ? (
          <div className="brs-hollow-world">
            <div className="brs-monolith brs-monolith-1">
              <span className="brs-mono-face brs-mono-top" />
              <span className="brs-mono-face brs-mono-front" />
              <span className="brs-mono-face brs-mono-side" />
            </div>
            <div className="brs-monolith brs-monolith-2">
              <span className="brs-mono-face brs-mono-top" />
              <span className="brs-mono-face brs-mono-front" />
              <span className="brs-mono-face brs-mono-side" />
            </div>
            <div className="brs-monolith brs-monolith-3">
              <span className="brs-mono-face brs-mono-top" />
              <span className="brs-mono-face brs-mono-front" />
              <span className="brs-mono-face brs-mono-side" />
            </div>

            <svg className="brs-chain brs-chain-left" viewBox="0 0 28 240" fill="none">
              <rect x="8" y="6" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
              <line x1="14" y1="28" x2="14" y2="54" stroke="currentColor" strokeWidth="1.2" />
              <rect x="8" y="48" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
              <line x1="14" y1="70" x2="14" y2="96" stroke="currentColor" strokeWidth="1.2" />
              <rect x="8" y="90" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
              <line x1="14" y1="112" x2="14" y2="138" stroke="currentColor" strokeWidth="1.2" />
              <rect x="8" y="132" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
              <line x1="14" y1="154" x2="14" y2="180" stroke="currentColor" strokeWidth="1.2" />
              <rect x="8" y="174" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            <svg className="brs-chain brs-chain-right" viewBox="0 0 28 200" fill="none">
              <rect x="8" y="6" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
              <line x1="14" y1="28" x2="14" y2="54" stroke="currentColor" strokeWidth="1.2" />
              <rect x="8" y="48" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
              <line x1="14" y1="70" x2="14" y2="96" stroke="currentColor" strokeWidth="1.2" />
              <rect x="8" y="90" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
              <line x1="14" y1="112" x2="14" y2="138" stroke="currentColor" strokeWidth="1.2" />
              <rect x="8" y="132" width="12" height="28" rx="6" stroke="currentColor" strokeWidth="1.2" />
            </svg>

            <svg className="brs-reticle" viewBox="0 0 560 560" fill="none">
              <circle cx="280" cy="280" r="244" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.9" strokeDasharray="3 8" />
              <circle cx="280" cy="280" r="196" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1" strokeDasharray="28 12 4 12" />
              <path d="M280 18 V58 M280 502 V542 M18 280 H58 M502 280 H542" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
              <polygon points="280,58 286,66 280,74 274,66" fill="currentColor" fillOpacity="0.55" />
              <polygon points="280,486 286,494 280,502 274,494" fill="currentColor" fillOpacity="0.55" />
            </svg>
          </div>
        ) : null}
        <div ref={starRef} className="stage-star-orbit">
          <Icon name="brsStar" size={560} className="w-full h-full" />
        </div>
        <span ref={ghostRef} className="stage-ghost-type">
          {ghostLabel}
        </span>
      </div>

      <div className="stage-vignette" aria-hidden />

      <div ref={figureWrapRef} className="exhibit-figure-parallax">
        <div className="exhibit-figure" data-switching={switching ? 'true' : 'false'}>
          <div className="stage-scanline" aria-hidden />
          <div key={switchSeq} className="stage-shutter-iris" aria-hidden />
          <div key={`${featured.id}:${effectiveStageState}`} className="exhibit-figure-inner">
            <RuntimeMedia
              source={stageSource}
              badge={false}
              loaderSize="md"
              emptyTitle="暂无画面"
              emptyNote="进入画室上传基础形象或检查运行时媒体。"
              onActivate={openLightbox}
            />
          </div>
        </div>
      </div>

      <StageHeadline
        featured={featured}
        isActive={isActive}
        currentStage={currentStage}
        totalProfiles={profiles.length}
        theme={theme}
        onOpenWorkspace={onOpenWorkspace}
        onOpenLibrary={onOpenLibrary}
      />

      <StageStateRail states={availableStates} activeKey={effectiveStageState} onSelect={handleStateSwitch} />

      <div className="exhibit-bottom">
        <div className="persona-strip" role="group" aria-label="切换展厅陈列角色">
          {visibleProfiles.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              className="persona-tab"
              aria-pressed={p.id === featured.id}
              onClick={() => handlePersonaSwitch(p.id)}
            >
              <span className="mono">{formatIndex(idx + 1)}</span>
              <span>{p.subtitle || p.name}</span>
            </button>
          ))}
        </div>

        <div className="cluster" style={{ gap: 14 }}>
          <span ref={telemetryRef} className="stage-telemetry" aria-hidden>
            AXIS +0.00 / +0.00
          </span>
          <span className="kbd-hint" aria-hidden>
            ↑↓ 切态 · ←→ 换角
          </span>
          <span className="mono">ID {formatShortId(featured.id)}</span>
          <button
            type="button"
            className="hud-action-text"
            aria-label="全屏预览当前画面"
            onClick={openLightbox}
          >
            <Icon name="expand" size={13} />
            <span>全屏预览</span>
          </button>
        </div>
      </div>

      <PreviewDialog
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        source={stageSource}
        label={`${featured.name}${featured.subtitle ? ` · ${featured.subtitle}` : ''} — ${currentStage?.label ?? '展陈'}`}
      />
    </section>
  )
})
