import { LIMITS, type CustomField } from '../../../../../shared'
import { Button, Icon, TextInput } from '../../../ui'

export function CustomFieldsSection({
  customFields,
  onChange,
}: {
  customFields: CustomField[]
  onChange: (next: CustomField[]) => void
}) {
  return (
    <section id="group-custom" className="manuscript-section">
      <div className="split">
        <div>
          <span className="mono">CHAPTER 07</span>
          <h2 className="panel-title" style={{ marginTop: 4 }}>
            自定义补充
          </h2>
          <p className="panel-note">
            战斗状态、日常细节、情绪触发规则等扩展设定，最多 {LIMITS.CUSTOM_FIELDS_MAX_COUNT} 项。
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={customFields.length >= LIMITS.CUSTOM_FIELDS_MAX_COUNT}
          onClick={() => onChange([...customFields, { key: '', value: '' }])}
        >
          <Icon name="plus" size={14} />
          新增字段
        </Button>
      </div>
      <div className="stack-sm">
        {customFields.length === 0 ? (
          <p className="meta">暂无自定义字段。点击右侧「新增字段」可补充任意结构化设定。</p>
        ) : (
          customFields.map((cf, i) => (
            <div key={i} className="custom-row">
              <TextInput
                placeholder="字段名"
                maxLength={LIMITS.CUSTOM_FIELD_KEY_MAX}
                value={cf.key}
                onChange={(e) => {
                  const next = [...customFields]
                  next[i] = { ...next[i], key: e.target.value }
                  onChange(next)
                }}
              />
              <TextInput
                placeholder="设定内容"
                maxLength={LIMITS.SETTING_FIELD_MAX}
                value={cf.value}
                onChange={(e) => {
                  const next = [...customFields]
                  next[i] = { ...next[i], value: e.target.value }
                  onChange(next)
                }}
              />
              <Button
                variant="ghost"
                size="sm"
                aria-label="删除此字段"
                onClick={() => onChange(customFields.filter((_, j) => j !== i))}
              >
                <Icon name="trash" size={14} />
              </Button>
            </div>
          ))
        )}
      </div>
    </section>
  )
}
