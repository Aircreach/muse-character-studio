import {
  getEffectiveStateKind,
  type Capabilities,
  type GroupedStateDefs,
  type StateDefinition,
  type StateSlot,
} from '../../../../../shared'
import { Badge, Segmented, type RuntimeMediaSource } from '../../../ui'
import { GalleryCard } from './GalleryCard'

export function ContactSheetGrid({
  orderedDefs,
  slots,
  runtimeMedia,
  capabilities,
  onSwitchMode,
  onPreview,
  onSelectAsset,
  onUpload,
  onReplace,
  onGoGenerate,
}: {
  orderedDefs: GroupedStateDefs
  slots: StateSlot[]
  runtimeMedia: Map<string, RuntimeMediaSource>
  capabilities: Capabilities | null
  onSwitchMode: (mode: 'loupe' | 'contact') => void
  onPreview: (source: RuntimeMediaSource, label: string) => void
  onSelectAsset: (stateKey: string, assetId: string) => void
  onUpload: (stateKey: string) => void
  onReplace: (stateKey: string) => void
  onGoGenerate: () => void
}) {
  const renderCard = (def: StateDefinition) => {
    const kind = getEffectiveStateKind(def)
    const rt = kind === 'runtime_active' && def.runtimeStateKey ? runtimeMedia.get(def.runtimeStateKey) ?? null : null
    return (
      <GalleryCard
        key={def.stateKey}
        def={def}
        slot={slots.find((s) => s.stateKey === def.stateKey)}
        runtimeMedia={rt}
        onPreview={onPreview}
        onSelectAsset={(assetId) => onSelectAsset(def.stateKey, assetId)}
        onUpload={() => onUpload(def.stateKey)}
        onGenerate={onGoGenerate}
        onReplace={() => onReplace(def.stateKey)}
      />
    )
  }

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="loupe-bar">
        <Segmented
          ariaLabel="切换浏览模式"
          value="contact"
          onChange={(v) => onSwitchMode(v as 'loupe' | 'contact')}
          options={[
            { value: 'loupe', label: '大图浏览' },
            { value: 'contact', label: '网格总览', icon: 'grid' },
          ]}
        />
        <Badge tone="accent">{capabilities?.mode ?? 'shared_base'}</Badge>
      </div>

      {orderedDefs.base.length > 0 ? (
        <section className="sheet-group">
          <div className="sheet-group-head">
            <h2 className="sheet-heading">01 · 基础形象</h2>
            <span className="meta">当前模式下可配置的核心形象槽位</span>
          </div>
          {orderedDefs.base.map(renderCard)}
        </section>
      ) : null}

      {orderedDefs.runtime.length > 0 ? (
        <section className="sheet-group">
          <div className="sheet-group-head">
            <h2 className="sheet-heading">02 · 动态状态（{orderedDefs.runtime.length}）</h2>
            <span className="meta">
              {capabilities?.independentStateAssets
                ? '独立状态模式：各状态支持独立上传与替换素材，点击画面可全屏预览'
                : '由 Muse 运行时能力矩阵声明并自动驱动，点击可全屏预览'}
            </span>
          </div>
          <div className="gallery-grid">{orderedDefs.runtime.map(renderCard)}</div>
        </section>
      ) : null}

      {orderedDefs.extension.length > 0 ? (
        <section className="sheet-group">
          <div className="sheet-group-head">
            <h2 className="sheet-heading">03 · 扩展状态（{orderedDefs.extension.length}）</h2>
            <span className="meta">
              {orderedDefs.retired.length > 0
                ? `含 ${orderedDefs.retired.length} 项当前能力矩阵已停用但无损保留的状态，以及工作室概念状态`
                : '工作室概念状态，当前无独立运行时文件'}
            </span>
          </div>
          <div className="concept-grid">{orderedDefs.extension.map(renderCard)}</div>
        </section>
      ) : null}
    </div>
  )
}
