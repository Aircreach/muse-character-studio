import { memo } from 'react'
import {
  getEffectiveStateKind,
  type Capabilities,
  type SlotAsset,
  type StateDefinition,
  type StateSlot,
} from '../../../../../shared'
import { Badge, Button, Icon, RuntimeMedia, sourceFromAsset, type RuntimeMediaSource } from '../../../ui'

export const StateExifBar = memo(function StateExifBar({
  def,
  slot,
  selectedAsset,
  isConfigurable,
  loupeSource,
  capabilities,
  importingBase,
  onSelectAsset,
  onUpload,
  onReplace,
  onImportBase,
  onGoGenerate,
}: {
  def: StateDefinition
  slot: StateSlot | undefined
  selectedAsset: SlotAsset | undefined
  isConfigurable: boolean
  loupeSource: RuntimeMediaSource | null
  capabilities: Capabilities | null
  importingBase: boolean
  onSelectAsset: (stateKey: string, assetId: string) => void
  onUpload: (stateKey: string) => void
  onReplace: (stateKey: string) => void
  onImportBase: () => void
  onGoGenerate: () => void
}) {
  const kind = getEffectiveStateKind(def)
  const hasLocalAssets = (slot?.assets.length ?? 0) > 0

  return (
    <div className="state-exif-bar">
      <div className="stack-sm">
        <div className="cluster">
          {kind === 'base' ? (
            <Badge tone="accent">基础形象</Badge>
          ) : kind === 'runtime_active' ? (
            <Badge tone={isConfigurable ? 'accent' : 'good'}>
              {isConfigurable ? '动态状态 · 可配置' : '动态状态'}
            </Badge>
          ) : kind === 'runtime_retired' ? (
            <Badge tone={hasLocalAssets ? 'warn' : 'neutral'}>
              {hasLocalAssets ? '运行时已停用 · 保留本地素材' : '当前运行时未启用'}
            </Badge>
          ) : (
            <Badge>扩展状态</Badge>
          )}
          <span className="mono">
            {def.stateKey} // {capabilities?.mode ?? 'shared_base'}
          </span>
        </div>
        <h2 className="panel-title">{def.name}</h2>
        <p className="prose">{def.description}</p>

        {(isConfigurable || hasLocalAssets) && slot && slot.assets.length > 1 ? (
          <div className="stack-sm" style={{ marginTop: 6 }}>
            <span className="meta">切换此槽位已选素材</span>
            <div className="thumb-strip">
              {slot.assets.map((a) => (
                <button
                  key={a.linkId}
                  type="button"
                  className="thumb"
                  aria-pressed={a.isSelected}
                  aria-label={`选用素材 ${a.filePath}`}
                  onClick={() => onSelectAsset(def.stateKey, a.id)}
                >
                  <RuntimeMedia source={sourceFromAsset(a)} mode="still" badge={false} emptyTitle="" />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="stack-sm">
        <dl className="tech-grid">
          <div>
            <dt>媒体来源</dt>
            <dd>{loupeSource?.label ?? '无画面'}</dd>
          </div>
          <div>
            <dt>本地槽位素材</dt>
            <dd className="mono">
              {slot?.assets.length ?? 0} 项
              {selectedAsset?.sha256 ? ` · SHA256 ${selectedAsset.sha256.slice(0, 10)}…` : ''}
            </dd>
          </div>
        </dl>

        {isConfigurable ? (
          <div className="action-row" style={{ marginTop: 8 }}>
            <Button variant="primary" size="sm" onClick={() => onUpload(def.stateKey)}>
              <Icon name="upload" size={14} />
              上传素材
            </Button>
            {!selectedAsset && def.stateKey === 'base' ? (
              <Button variant="outline" size="sm" loading={importingBase} onClick={onImportBase}>
                {!importingBase ? <Icon name="image" size={14} /> : null}
                {importingBase ? '导入中…' : '导入运行时原图'}
              </Button>
            ) : null}
            <Button variant="outline" size="sm" onClick={onGoGenerate}>
              <Icon name="spark" size={14} />
              前往生成
            </Button>
            {selectedAsset ? (
              <Button variant="ghost" size="sm" onClick={() => onReplace(def.stateKey)}>
                替换
              </Button>
            ) : null}
          </div>
        ) : kind === 'runtime_retired' ? (
          <p className="meta" style={{ marginTop: 6 }}>
            该状态已从当前能力矩阵中移出，不参与当前运行时同步；已保存的本地素材无损保留，能力矩阵恢复后将自动重新启用。
          </p>
        ) : (
          <p className="meta" style={{ marginTop: 6 }}>
            此状态由 Muse 运行时自动驱动或派生，只读展示。支持鼠标滚轮、键盘 ← / → 或点击堆叠图快速切换，点击画面开启光学灯箱。
          </p>
        )}
      </div>
    </div>
  )
})
