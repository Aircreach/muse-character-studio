import type { Asset } from '../../../../../shared'
import { Button, EmptyState, Icon, RuntimeMedia, sourceFromAsset, type RuntimeMediaSource } from '../../../ui'

export function ReferencesTab({
  assets,
  onUpload,
  onPreview,
  onDelete,
}: {
  assets: Asset[]
  onUpload: () => void
  onPreview: (source: RuntimeMediaSource, label: string) => void
  onDelete: (a: Asset) => void
}) {
  return (
    <section className="sheet-group" aria-label="参考情绪板">
      <div className="sheet-group-head">
        <div>
          <h2 className="sheet-heading">04 // 参考墙</h2>
          <p className="meta">外观与画风参考图；支持 png / jpeg / webp / gif / mp4 / webm</p>
        </div>
        <Button variant="outline" size="sm" onClick={onUpload}>
          <Icon name="upload" size={14} />
          上传素材
        </Button>
      </div>

      {assets.length === 0 ? (
        <EmptyState
          icon="image"
          title="参考墙尚为空白"
          body="上传外观或画风参考图后将集中展示于此，点击可高清检视。"
          action={
            <Button variant="primary" size="sm" onClick={onUpload}>
              <Icon name="upload" size={14} />
              上传第一张素材
            </Button>
          }
        />
      ) : (
        <div className="tile-grid">
          {assets.map((a) => {
            const source = sourceFromAsset(a, '参考素材')
            return (
              <figure key={a.id} className="gallery-card" style={{ margin: 0 }}>
                <div className="media-11">
                  <RuntimeMedia
                    source={source}
                    badge={false}
                    emptyTitle="素材无预览"
                    emptyNote="该素材没有可显示的文件。"
                    onActivate={(s) => onPreview(s, `参考素材 · ${a.format.toUpperCase()}`)}
                  />
                </div>
                <figcaption className="ref-cap">
                  <span className="mono ellipsis">
                    {a.sha256 ? `${a.sha256.slice(0, 10)}…` : a.format} · {a.source}
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => onDelete(a)} aria-label="删除参考素材">
                    <Icon name="trash" size={14} />
                  </Button>
                </figcaption>
              </figure>
            )
          })}
        </div>
      )}
    </section>
  )
}
