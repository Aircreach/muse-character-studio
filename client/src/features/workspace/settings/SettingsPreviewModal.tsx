import { useState } from 'react'
import { Button, Icon, Modal } from '../../../ui'

export function SettingsPreviewModal({
  open,
  onOpenChange,
  settingsText,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  settingsText: string
}) {
  const [copied, setCopied] = useState(false)

  const copySettingsText = async () => {
    if (!settingsText) return
    try {
      await navigator.clipboard.writeText(settingsText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* ignore */
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="整合设定预览" wide>
      <div className="split">
        <p className="meta">以下为上次保存后由服务端生成的整合文本（只读快照，不写入 Muse 长期记忆）。</p>
        {settingsText ? (
          <Button variant="outline" size="sm" onClick={copySettingsText}>
            <Icon name={copied ? 'check' : 'copy'} size={14} />
            {copied ? '已复制' : '复制文本'}
          </Button>
        ) : null}
      </div>
      <pre className="pre-block">{settingsText || '（暂无整合文本，请先保存一次设定。）'}</pre>
    </Modal>
  )
}
