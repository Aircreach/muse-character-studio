import { useEffect, useRef } from 'react'
import type { NoticeItem } from '../../core/store/notices.store'
import { Icon } from '../../ui'

export type ConnectionState = 'loading' | 'ready' | 'error'

export function NoticePopover({
  open,
  onToggle,
  onClose,
  notices,
  connection,
}: {
  open: boolean
  onToggle: () => void
  onClose: () => void
  notices: readonly NoticeItem[]
  connection: ConnectionState
}) {
  const anchorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!anchorRef.current?.contains(event.target as Node)) onClose()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose, open])

  return (
    <div className="menu-anchor" ref={anchorRef}>
      <button
        type="button"
        className="hud-action-text"
        aria-label="操作记录"
        aria-expanded={open}
        onClick={onToggle}
      >
        <Icon name="bell" size={14} />
        {notices.length > 0 ? <span className="dot-count" aria-hidden /> : null}
      </button>
      {open ? (
        <div className="popover" role="region" aria-label="最近操作记录">
          <div className="popover-head">
            <p className="popover-title">
              操作记录 · {connection === 'error' ? '服务离线' : connection === 'loading' ? '连接中' : '在线'}
            </p>
            <span className="mono">{notices.length}</span>
          </div>
          {notices.length === 0 ? (
            <p className="command-empty">暂无操作记录。</p>
          ) : (
            <ul className="notice-list">
              {notices.map((item) => (
                <li key={item.id}>{item.text}</li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
