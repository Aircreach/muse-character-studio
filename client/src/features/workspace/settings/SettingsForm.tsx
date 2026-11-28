import { useCallback, useEffect, useMemo, useState, type RefObject } from 'react'
import {
  LIMITS,
  SETTINGS_GROUPS,
  type CharacterSettings,
  type SettingsField,
  type SettingsPatch,
} from '../../../../../shared'
import { useDraft } from '../../../core/hooks/useDraft'
import { Badge, Button, Field, Icon, TextArea, TextInput } from '../../../ui'
import { ChapterStrip } from './ChapterStrip'
import { CustomFieldsSection } from './CustomFieldsSection'
import { SettingsPreviewModal } from './SettingsPreviewModal'

const ALL_SECTION_IDS = [...SETTINGS_GROUPS.map((g) => g.id), 'group-custom']

export function SettingsForm({
  profileId,
  initial,
  settingsText,
  onSave,
  saving,
  scrollRootRef,
}: {
  profileId: string
  initial: CharacterSettings
  settingsText: string
  onSave: (patch: SettingsPatch) => Promise<unknown>
  saving: boolean
  scrollRootRef?: RefObject<HTMLDivElement | null>
}) {
  const draft = useDraft<SettingsPatch>('settings', profileId, {})
  const [previewOpen, setPreviewOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<string>(SETTINGS_GROUPS[0].id)

  const merged: CharacterSettings = useMemo(
    () => ({ ...initial, ...draft.value, customFields: draft.value.customFields ?? initial.customFields }),
    [initial, draft.value],
  )

  const dirtyCount = Object.keys(draft.value).length
  const hasDraft = dirtyCount > 0
  const setField = (key: SettingsField, value: string) => draft.setValue({ ...draft.value, [key]: value })

  const handleSave = useCallback(() => {
    if (saving) return
    void onSave(draft.value)
      .then(() => draft.clear())
      .catch(() => undefined)
  }, [draft, onSave, saving])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleSave])

  useEffect(() => {
    const elements = ALL_SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    )
    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return

    const rootEl = scrollRootRef?.current ?? null
    const useInternalRoot = Boolean(rootEl && rootEl.scrollHeight > rootEl.clientHeight + 4)

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]?.target.id) setActiveSection(visible[0].target.id)
      },
      {
        root: useInternalRoot ? rootEl : null,
        rootMargin: '-76px 0px -60% 0px',
        threshold: [0, 0.2],
      },
    )

    for (const el of elements) observer.observe(el)
    return () => observer.disconnect()
  }, [profileId, scrollRootRef])

  return (
    <div className="manuscript-wrap">
      <ChapterStrip merged={merged} activeSection={activeSection} onSelectSection={setActiveSection} />

      {SETTINGS_GROUPS.map((g) => (
        <section key={g.id} id={g.id} className="manuscript-section">
          <div>
            <span className="mono">CHAPTER {g.num}</span>
            <h2 className="panel-title" style={{ marginTop: 4 }}>
              {g.title}
            </h2>
            <p className="panel-note">{g.note}</p>
          </div>
          <div className="form-grid">
            {g.fields.map((f) => {
              const val = merged[f.key] ?? ''
              return (
                <Field
                  key={f.key}
                  label={f.label}
                  wide={f.textarea}
                  counter={val.length > 0 ? `${val.length} / ${LIMITS.SETTING_FIELD_MAX}` : undefined}
                >
                  {f.textarea ? (
                    <TextArea
                      rows={3}
                      maxLength={LIMITS.SETTING_FIELD_MAX}
                      value={val}
                      onChange={(e) => setField(f.key, e.target.value)}
                    />
                  ) : (
                    <TextInput
                      maxLength={LIMITS.SETTING_FIELD_MAX}
                      value={val}
                      onChange={(e) => setField(f.key, e.target.value)}
                    />
                  )}
                </Field>
              )
            })}
          </div>
        </section>
      ))}

      <CustomFieldsSection
        customFields={merged.customFields}
        onChange={(next) => draft.setValue({ ...draft.value, customFields: next })}
      />

      <div className="save-bar" data-dirty={hasDraft ? 'true' : 'false'}>
        <div className="save-bar-left">
          <Button variant={hasDraft ? 'accent' : 'primary'} size="sm" disabled={saving} onClick={handleSave}>
            <Icon name="check" size={14} />
            {saving ? '保存中…' : '保存设定'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPreviewOpen(true)}>
            整合预览
          </Button>
          {hasDraft ? (
            <Button variant="ghost" size="sm" onClick={() => draft.clear()}>
              放弃草稿
            </Button>
          ) : null}
        </div>
        <div className="save-bar-right">
          {hasDraft ? (
            <Badge tone="warn">{dirtyCount} 项未保存 · ⌘S</Badge>
          ) : (
            <span className="meta save-bar-hint">草稿自动保留 · ⌘S 快捷保存</span>
          )}
        </div>
      </div>

      <SettingsPreviewModal open={previewOpen} onOpenChange={setPreviewOpen} settingsText={settingsText} />
    </div>
  )
}
