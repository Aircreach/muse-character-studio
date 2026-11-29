import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getEffectiveStateKind,
  isStateEffectiveConfigurable,
  type Capabilities,
  type GroupedStateDefs,
  type StateDefinition,
  type StateSlot,
  type StudioBackdrop,
} from '../../../../../shared'
import { mediaPreloader } from '../../../core/media/media-preloader'
import { useTheme } from '../../../core/store/theme.store'
import {
  BackdropSwitcher,
  Button,
  Icon,
  Segmented,
  sourceFromAsset,
  type RuntimeMediaSource,
} from '../../../ui'
import { ContactSheetGrid } from './ContactSheetGrid'
import { FilmstripDeck } from './FilmstripDeck'
import { LoupeCarousel } from './LoupeCarousel'
import { StateExifBar } from './StateExifBar'
import { useLoupeNavigation } from './useLoupeNavigation'

export type GalleryMode = 'loupe' | 'contact'

export const GalleryChapter = memo(function GalleryChapter({
  profileId,
  orderedDefs,
  slots,
  runtimeMedia,
  capabilities,
  galleryMode,
  onGalleryModeChange,
  navSuspended,
  importingBase,
  onPreview,
  onSelectAsset,
  onUpload,
  onReplace,
  onImportBase,
  onGoGenerate,
}: {
  profileId: string
  orderedDefs: GroupedStateDefs
  slots: StateSlot[]
  runtimeMedia: Map<string, RuntimeMediaSource>
  capabilities: Capabilities | null
  galleryMode: GalleryMode
  onGalleryModeChange: (mode: GalleryMode) => void
  navSuspended: boolean
  importingBase: boolean
  onPreview: (source: RuntimeMediaSource, label: string) => void
  onSelectAsset: (stateKey: string, assetId: string) => void
  onUpload: (stateKey: string) => void
  onReplace: (stateKey: string) => void
  onImportBase: () => void
  onGoGenerate: () => void
}) {
  const { dark } = useTheme()
  const [selectedStateKey, setSelectedStateKey] = useState<string>('')
  const [slideDir, setSlideDir] = useState<'next' | 'prev'>('next')
  const [stateSwitchSeq, setStateSwitchSeq] = useState(0)
  const [modeSwitchSeq, setModeSwitchSeq] = useState(0)
  const [backdrop, setBackdrop] = useState<StudioBackdrop>(() => (dark ? 'black' : 'white'))
  const [splitCompare, setSplitCompare] = useState(false)
  const [filmEdges, setFilmEdges] = useState({ left: false, right: false })

  const carouselRef = useRef<HTMLDivElement>(null)
  const filmDeckRef = useRef<HTMLDivElement>(null)
  const filmstripRef = useRef<HTMLDivElement>(null)

  const slotMap = useMemo(() => {
    const map = new Map<string, StateSlot>()
    for (const s of slots) map.set(s.stateKey, s)
    return map
  }, [slots])

  useEffect(() => {
    setBackdrop(dark ? 'black' : 'white')
  }, [dark])

  useEffect(() => {
    setSelectedStateKey('')
    setStateSwitchSeq(0)
    setModeSwitchSeq(0)
    setSplitCompare(false)
  }, [profileId])

  useEffect(() => {
    setSplitCompare(false)
  }, [selectedStateKey])

  const syncFilmEdges = useCallback(() => {
    const el = filmstripRef.current
    if (!el) return
    const left = el.scrollLeft > 6
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 6
    setFilmEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }))
  }, [])

  useEffect(() => {
    if (galleryMode !== 'loupe') return
    const el = filmstripRef.current
    if (!el) return
    syncFilmEdges()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncFilmEdges) : null
    ro?.observe(el)
    window.addEventListener('resize', syncFilmEdges, { passive: true })
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', syncFilmEdges)
    }
  }, [galleryMode, orderedDefs.all.length, profileId, syncFilmEdges])

  const handleSelectState = useCallback((stateKey: string, dir: 'next' | 'prev') => {
    setSlideDir(dir)
    setSelectedStateKey(stateKey)
    setStateSwitchSeq((n) => n + 1)
  }, [])

  const handleGalleryModeChange = useCallback(
    (nextMode: GalleryMode) => {
      if (nextMode !== galleryMode) setModeSwitchSeq((n) => n + 1)
      onGalleryModeChange(nextMode)
    },
    [galleryMode, onGalleryModeChange],
  )

  const defaultDef = orderedDefs.runtime[0] ?? orderedDefs.all[0]
  const activeDef = orderedDefs.all.find((def) => def.stateKey === selectedStateKey) ?? defaultDef
  const effectiveSelectedKey = activeDef?.stateKey ?? ''

  useLoupeNavigation({
    enabled: galleryMode === 'loupe',
    suspended: navSuspended,
    splitCompare,
    defs: orderedDefs.all,
    selectedStateKey: effectiveSelectedKey,
    carouselRef,
    filmDeckRef,
    filmstripRef,
    onSelectState: handleSelectState,
    onSyncFilmEdges: syncFilmEdges,
  })

  const resolveStateSource = useCallback(
    (def: StateDefinition | null | undefined): RuntimeMediaSource | null => {
      if (!def) return null
      const kind = getEffectiveStateKind(def)
      const isCfg = isStateEffectiveConfigurable(def)
      const slot = slotMap.get(def.stateKey)
      const sel = slot?.assets.find((a) => a.isSelected) ?? slot?.assets[0]
      const rt = kind === 'runtime_active' && def.runtimeStateKey ? runtimeMedia.get(def.runtimeStateKey) ?? null : null

      if (kind === 'base') return sel ? sourceFromAsset(sel) : null
      if (kind === 'runtime_active') {
        if (isCfg) return sel ? sourceFromAsset(sel) : rt
        return rt
      }
      return sel ? sourceFromAsset(sel) : null
    },
    [runtimeMedia, slotMap],
  )

  const activeIdx = activeDef ? orderedDefs.all.findIndex((def) => def.stateKey === activeDef.stateKey) : 0
  const prevDef = activeIdx > 0 ? orderedDefs.all[activeIdx - 1] : null
  const nextDef = activeIdx < orderedDefs.all.length - 1 ? orderedDefs.all[activeIdx + 1] : null
  const activeSlot = activeDef ? slotMap.get(activeDef.stateKey) : undefined
  const activeSlotSelected = activeSlot?.assets.find((a) => a.isSelected) ?? activeSlot?.assets[0]
  const activeKind = activeDef ? getEffectiveStateKind(activeDef) : 'base'
  const activeIsBase = activeKind === 'base'
  const activeIsConfigurable = activeDef ? isStateEffectiveConfigurable(activeDef) : false
  const activeRuntimeSource =
    activeKind === 'runtime_active' && activeDef?.runtimeStateKey
      ? runtimeMedia.get(activeDef.runtimeStateKey) ?? null
      : null
  const activeLoupeSource = resolveStateSource(activeDef)
  const prevSource = resolveStateSource(prevDef)
  const nextSource = resolveStateSource(nextDef)

  // Idle-warm adjacent Loupe states (prev/next) so keyboard & wheel scrubbing is instantaneous
  useEffect(() => {
    if (galleryMode !== 'loupe') return
    for (const src of [nextSource, prevSource]) {
      if (!src) continue
      const url = dark && src.darkUrl ? src.darkUrl : src.url
      mediaPreloader.warm(url, src.kind)
    }
  }, [dark, galleryMode, nextSource, prevSource])

  const activeEmpty =
    activeKind === 'base'
      ? { title: '尚未配置基础形象', note: '上传图片/视频，或一键导入内置运行时原图。', icon: 'image' as const }
      : activeKind === 'runtime_active'
        ? activeIsConfigurable
          ? { title: '尚未配置该状态素材', note: '当前为独立状态模式，可为此状态上传或生成专属素材。', icon: 'image' as const }
          : { title: '暂无运行时画面', note: '将真实媒体放入 server/data/runtime-media/ 后自动展示。', icon: 'film' as const }
        : activeKind === 'runtime_retired'
          ? {
              title: '当前运行时已停用',
              note: '该状态已从当前能力矩阵移出；历史本地素材已无损保留，能力恢复后自动重新启用。',
              icon: 'layers' as const,
            }
          : { title: '非独立运行时槽位', note: '由 Muse 内部动画派生，无独立媒体文件。', icon: 'layers' as const }

  return (
    <div
      key={galleryMode}
      className="gallery-mode-stage"
      data-mode={galleryMode}
      data-animated={modeSwitchSeq > 0 ? 'true' : 'false'}
    >
      {galleryMode === 'loupe' && activeDef ? (
        <div className="stack" style={{ gap: 16 }}>
          <div className="loupe-bar">
            <Segmented
              ariaLabel="切换浏览模式"
              value={galleryMode}
              onChange={(v) => handleGalleryModeChange(v as GalleryMode)}
              options={[
                { value: 'loupe', label: '大图浏览' },
                { value: 'contact', label: '网格总览', icon: 'grid' },
              ]}
            />

            <div className="loupe-bar-right">
              {!activeIsBase ? (
                <Button
                  variant={splitCompare ? 'accent' : 'outline'}
                  size="sm"
                  onClick={() => setSplitCompare((v) => !v)}
                >
                  <Icon name="compare" size={13} />
                  {splitCompare ? '退出对比' : '对比视图'}
                </Button>
              ) : null}

              {activeLoupeSource ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onPreview(activeLoupeSource, `${activeDef.name} · ${activeLoupeSource.label}`)}
                >
                  <Icon name="expand" size={13} />
                  全屏预览
                </Button>
              ) : null}

              <BackdropSwitcher value={backdrop} onChange={setBackdrop} />
            </div>
          </div>

          <LoupeCarousel
            carouselRef={carouselRef}
            backdrop={backdrop}
            splitCompare={splitCompare}
            slideDir={slideDir}
            animateSlide={stateSwitchSeq > 0}
            activeDef={activeDef}
            activeIdx={activeIdx}
            totalCount={orderedDefs.all.length}
            allowCompare={!activeIsBase}
            activeLoupeSource={activeLoupeSource}
            activeLocalSource={activeSlotSelected ? sourceFromAsset(activeSlotSelected) : null}
            activeRuntimeSource={activeRuntimeSource}
            activeEmpty={activeEmpty}
            prevDef={prevDef}
            nextDef={nextDef}
            prevSource={prevSource}
            nextSource={nextSource}
            onSelectState={handleSelectState}
            onPreview={onPreview}
          />

          <FilmstripDeck
            deckRef={filmDeckRef}
            stripRef={filmstripRef}
            edges={filmEdges}
            orderedDefs={orderedDefs}
            slotMap={slotMap}
            runtimeMedia={runtimeMedia}
            activeStateKey={activeDef.stateKey}
            onSyncEdges={syncFilmEdges}
            onSelectState={handleSelectState}
          />

          <StateExifBar
            def={activeDef}
            slot={activeSlot}
            selectedAsset={activeSlotSelected}
            isConfigurable={activeIsConfigurable}
            loupeSource={activeLoupeSource}
            capabilities={capabilities}
            importingBase={importingBase}
            onSelectAsset={onSelectAsset}
            onUpload={onUpload}
            onReplace={onReplace}
            onImportBase={onImportBase}
            onGoGenerate={onGoGenerate}
          />
        </div>
      ) : (
        <ContactSheetGrid
          orderedDefs={orderedDefs}
          slotMap={slotMap}
          runtimeMedia={runtimeMedia}
          capabilities={capabilities}
          onSwitchMode={handleGalleryModeChange}
          onPreview={onPreview}
          onSelectAsset={onSelectAsset}
          onUpload={onUpload}
          onReplace={onReplace}
          onGoGenerate={onGoGenerate}
        />
      )}
    </div>
  )
})
