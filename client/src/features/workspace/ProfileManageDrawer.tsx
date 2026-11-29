import { useEffect } from 'react'
import type { ProfileDetail } from '../../../../shared'
import { Button, Icon } from '../../ui'

export function ProfileManageDrawer({
  open,
  detail,
  duplicating,
  onClose,
  onEdit,
  onExport,
  onDuplicate,
  onRequestArchive,
  onRequestDelete,
}: {
  open: boolean
  detail: ProfileDetail
  duplicating: boolean
  onClose: () => void
  onEdit: () => void
  onExport: () => void
  onDuplicate: () => void
  onRequestArchive: () => void
  onRequestDelete: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, open])

  if (!open) return null

  const baseSlot = detail.slots.find((s) => s.stateKey === 'base')

  return (
    <>
      <button type="button" className="drawer-scrim" aria-label="关闭角色管理面板" onClick={onClose} />
      <aside className="atelier-drawer" aria-label="角色信息与管理">
        <div className="drawer-head">
          <h2 className="drawer-title">角色信息与管理</h2>
          <button type="button" className="hud-action-text" aria-label="关闭" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className="drawer-body">
          <div className="stack-sm">
            <p className="prose">{detail.profile.description || '尚未填写人格摘要。'}</p>
            <p className="meta">
              激活只写本地记录与设定快照（providerStatus=local_record），不隐式调用 Muse avatar.set；同步到 Muse 为显式独立流程。
            </p>
          </div>

          <div className="stack-sm">
            <span className="field-label">档案操作</span>
            <div className="action-row">
              <Button variant="outline" size="sm" onClick={onEdit}>
                <Icon name="edit" size={14} />
                编辑资料
              </Button>
              <Button variant="outline" size="sm" onClick={onExport}>
                <Icon name="copy" size={14} />
                导出 JSON
              </Button>
              <Button variant="outline" size="sm" loading={duplicating} onClick={onDuplicate}>
                {!duplicating ? <Icon name="layers" size={14} /> : null}
                {duplicating ? '复制中…' : '复制角色卡'}
              </Button>
            </div>
          </div>

          <div className="stack-sm">
            <span className="field-label">技术标识与记录</span>
            <dl className="tech-grid">
              <div>
                <dt>Profile ID</dt>
                <dd className="mono">{detail.profile.id}</dd>
              </div>
              <div>
                <dt>Settings ID</dt>
                <dd className="mono">{detail.profile.settingsId ?? '—'}</dd>
              </div>
              <div>
                <dt>基础形象选中素材</dt>
                <dd className="mono">{baseSlot?.selectedAssetId ?? '未选'}</dd>
              </div>
              <div>
                <dt>最近激活时间</dt>
                <dd>{detail.activations[0]?.activatedAt ?? '无记录'}</dd>
              </div>
              <div>
                <dt>生成任务记录（近 30）</dt>
                <dd className="num">{detail.jobs.length} 条</dd>
              </div>
            </dl>
          </div>

          <div className="stack-sm" style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid var(--line)' }}>
            <span className="field-label">危险操作</span>
            <Button variant="outline" size="sm" onClick={onRequestArchive}>
              <Icon name="archive" size={14} />
              归档角色卡
            </Button>
            <Button variant="dangerOutline" size="sm" onClick={onRequestDelete}>
              <Icon name="trash" size={14} />
              删除角色卡
            </Button>
          </div>
        </div>
      </aside>
    </>
  )
}
