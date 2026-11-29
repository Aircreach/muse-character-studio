import { memo, useState } from 'react'
import {
  getEffectiveStateKind,
  isStateEffectiveConfigurable,
  type StateDefinition,
  type StateSlot,
} from '../../../../../shared'
import {
  Badge,
  Button,
  Icon,
  RuntimeMedia,
  StatusMark,
  sourceFromAsset,
  type RuntimeMediaSource,
} from '../../../ui'

interface EmptyCopy {
  title: string
  note: string
  icon: 'image' | 'film' | 'layers'
}

function getEmptyCopy(def: StateDefinition): EmptyCopy {
  const kind = getEffectiveStateKind(def)
  const isCfg = isStateEffectiveConfigurable(def)
  if (kind === 'base') {
    return { title: '尚未配置基础形象', note: '上传图片或视频，或在生成中心采纳候选后显示。', icon: 'image' }
  }
  if (kind === 'runtime_active') {
    if (isCfg) {
      return { title: '尚未配置状态素材', note: '当前为独立状态模式，可上传或生成此状态专属素材。', icon: 'image' }
    }
    return {
      title: '暂无运行时画面',
      note: '将真实帧或视频放入 server/data/runtime-media/ 后自动展示。',
      icon: 'film',
    }
  }
  if (kind === 'runtime_retired') {
    return {
      title: '当前运行时已停用',
      note: '该状态已从当前能力矩阵移出；若曾保存本地素材，仍会无损保留。',
      icon: 'layers',
    }
  }
  return {
    title: '非独立运行时槽位',
    note: '由 Muse 内部状态派生，无独立静态/视频文件。',
    icon: 'layers',
  }
}

function LocalCompareGrid({
  localSource,
  runtimeSource,
  empty,
}: {
  localSource: RuntimeMediaSource | null
  runtimeSource: RuntimeMediaSource | null
  empty: EmptyCopy
}) {
  return (
    <div className="compare">
      <figure>
        <div className="media-11">
          <RuntimeMedia
            source={localSource}
            mode="hover-play"
            badge={false}
            emptyTitle="本地无素材"
            emptyNote="该状态没有本地素材。"
          />
        </div>
        <figcaption>本地素材</figcaption>
      </figure>
      <figure>
        <div className="media-11">
          <RuntimeMedia
            source={runtimeSource}
            mode="hover-play"
            badge={false}
            emptyTitle={empty.title}
            emptyNote={empty.note}
            emptyIcon={empty.icon}
          />
        </div>
        <figcaption>Muse 运行时</figcaption>
      </figure>
    </div>
  )
}

export const GalleryCard = memo(function GalleryCard({
  def,
  slot,
  runtimeMedia,
  onPreview,
  onSelectAsset,
  onUpload,
  onGenerate,
  onReplace,
}: {
  def: StateDefinition
  slot: StateSlot | undefined
  runtimeMedia?: RuntimeMediaSource | null
  onPreview: (source: RuntimeMediaSource, label: string) => void
  onSelectAsset: (stateKey: string, assetId: string) => void
  onUpload: (stateKey: string) => void
  onGenerate: () => void
  onReplace: (stateKey: string) => void
}) {
  const [compare, setCompare] = useState(false)
  const selected = slot?.assets.find((a) => a.isSelected) ?? slot?.assets[0]
  const kind = getEffectiveStateKind(def)
  const isBaseAnchor = kind === 'base'
  const isConfigurable = isStateEffectiveConfigurable(def)
  const isRetired = kind === 'runtime_retired'
  const isExtension = kind === 'studio_concept' || isRetired
  const empty = getEmptyCopy(def)
  const localSource = selected ? sourceFromAsset(selected) : null
  const primaryRuntimeSource = isConfigurable ? (localSource ?? runtimeMedia ?? null) : (runtimeMedia ?? null)

  if (isBaseAnchor) {
    return (
      <article className="base-anchor-card">
        <div className="base-anchor-media">
          <RuntimeMedia
            source={localSource}
            mode="hover-play"
            badge={false}
            emptyTitle={empty.title}
            emptyNote={empty.note}
            emptyIcon={empty.icon}
            onActivate={(s) => onPreview(s, `${def.name} · ${s.label}`)}
          />
        </div>

        <div className="base-anchor-body">
          <div className="stack-sm">
            <div className="cluster">
              <Badge tone="accent">可配置 · 核心锚点</Badge>
              {def.required ? <Badge tone="neutral">必需</Badge> : null}
            </div>
            <div className="split">
              <h3 className="panel-title">{def.name}</h3>
              <span className="mono">{def.stateKey}</span>
            </div>
            <p className="prose">{def.description}</p>
            <StatusMark
              tone={selected ? 'good' : 'warn'}
              label={
                selected
                  ? `已选定基础素材 · 共 ${slot?.assets.length ?? 0} 张候选`
                  : '尚未选定素材（激活角色前需先配置）'
              }
            />
          </div>

          {slot && slot.assets.length > 1 ? (
            <div className="stack-sm">
              <span className="meta">切换此槽位素材</span>
              <div className="thumb-strip">
                {slot.assets.map((a) => (
                  <button
                    key={a.linkId}
                    type="button"
                    className="thumb"
                    onClick={() => onSelectAsset(def.stateKey, a.id)}
                    aria-pressed={a.isSelected}
                    aria-label={`选择素材 ${a.filePath}`}
                  >
                    {a.url ? (
                      <RuntimeMedia source={sourceFromAsset(a)} mode="still" badge={false} emptyTitle="无预览" />
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="action-row">
            <Button variant="primary" size="sm" onClick={() => onUpload(def.stateKey)}>
              <Icon name="upload" size={14} />
              上传素材
            </Button>
            <Button variant="outline" size="sm" onClick={onGenerate}>
              <Icon name="spark" size={14} />
              前往生成
            </Button>
            {selected ? (
              <Button variant="ghost" size="sm" onClick={() => onReplace(def.stateKey)}>
                替换当前形象
              </Button>
            ) : null}
          </div>
        </div>
      </article>
    )
  }

  if (isExtension) {
    const hasLocal = (slot?.assets.length ?? 0) > 0
    return (
      <article className="gallery-card-compact">
        <div className="split">
          <div className="cluster" style={{ gap: 6 }}>
            <h3 className="card-title">{def.name}</h3>
            {isRetired ? (
              <Badge tone={hasLocal ? 'warn' : 'neutral'}>
                {hasLocal ? '运行时已停用 · 保留本地素材' : '当前运行时未启用'}
              </Badge>
            ) : null}
          </div>
          <span className="mono">{def.stateKey}</span>
        </div>
        <p className="meta">{def.description}</p>
        {hasLocal && localSource ? (
          <div className="media-43" style={{ borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
            <RuntimeMedia
              source={localSource}
              mode="hover-play"
              badge={false}
              emptyTitle={empty.title}
              emptyNote={empty.note}
              emptyIcon={empty.icon}
              onActivate={(s) => onPreview(s, `${def.name} · ${s.label}`)}
            />
          </div>
        ) : null}
        <div className="split">
          <StatusMark
            tone={isRetired && hasLocal ? 'warn' : 'neutral'}
            label={
              isRetired
                ? hasLocal
                  ? `保留 ${slot?.assets.length ?? 0} 项本地素材`
                  : '当前能力矩阵未启用'
                : '非独立槽位'
            }
          />
          <Button variant="ghost" size="sm" onClick={() => setCompare((v) => !v)}>
            <Icon name="compare" size={13} />
            {compare ? '收起' : '对比本地'}
          </Button>
        </div>
        {compare ? <LocalCompareGrid localSource={localSource} runtimeSource={null} empty={empty} /> : null}
      </article>
    )
  }

  return (
    <article className="gallery-card">
      <div className="media-43">
        <RuntimeMedia
          source={primaryRuntimeSource}
          mode="hover-play"
          badge={false}
          emptyTitle={empty.title}
          emptyNote={empty.note}
          emptyIcon={empty.icon}
          onActivate={(s) => onPreview(s, `${def.name} · ${s.label}`)}
        />
      </div>

      <div className="card-body">
        <div className="split">
          <div className="cluster" style={{ gap: 6 }}>
            <h3 className="card-title">{def.name}</h3>
            <Badge tone={isConfigurable ? 'accent' : 'good'}>
              {isConfigurable ? '独立可配置' : '自动驱动'}
            </Badge>
          </div>
          <span className="mono">{def.stateKey}</span>
        </div>
        <p className="meta">{def.description}</p>

        {isConfigurable && slot && slot.assets.length > 1 ? (
          <div className="thumb-strip">
            {slot.assets.map((a) => (
              <button
                key={a.linkId}
                type="button"
                className="thumb"
                onClick={() => onSelectAsset(def.stateKey, a.id)}
                aria-pressed={a.isSelected}
                aria-label={`选择素材 ${a.filePath}`}
              >
                {a.url ? (
                  <RuntimeMedia source={sourceFromAsset(a)} mode="still" badge={false} emptyTitle="无预览" />
                ) : null}
              </button>
            ))}
          </div>
        ) : null}

        {isConfigurable ? (
          <div className="action-row" style={{ marginTop: 'auto', paddingTop: 4 }}>
            <Button variant="primary" size="sm" onClick={() => onUpload(def.stateKey)}>
              <Icon name="upload" size={14} />
              上传
            </Button>
            {selected ? (
              <Button variant="ghost" size="sm" onClick={() => onReplace(def.stateKey)}>
                替换
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" onClick={() => setCompare((v) => !v)}>
              <Icon name="compare" size={13} />
              {compare ? '收起' : '对照'}
            </Button>
          </div>
        ) : (
          <div className="split" style={{ marginTop: 'auto', paddingTop: 4 }}>
            <StatusMark tone="accent" label="Muse 运行时 · 悬停播放" />
            <Button variant="ghost" size="sm" onClick={() => setCompare((v) => !v)}>
              <Icon name="compare" size={14} />
              {compare ? '收起对照' : '对比本地'}
            </Button>
          </div>
        )}

        {compare ? (
          <LocalCompareGrid localSource={localSource} runtimeSource={runtimeMedia ?? null} empty={empty} />
        ) : null}
      </div>
    </article>
  )
})
