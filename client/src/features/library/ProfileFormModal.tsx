// client/src/features/library/ProfileFormModal.tsx — Unified Create & Edit profile modal.
// Eliminates duplicated CreateProfileModal (App.tsx) and ProfileEditModal (Workspace.tsx).

import { useState } from 'react'
import { LIMITS, type CharacterProfile } from '../../../../shared'
import { formatTagsText, parseTagsText } from '../../core/utils/tags'
import { Button, Field, Icon, Modal, TextArea, TextInput } from '../../ui'

export interface ProfileFormValues {
  name: string
  subtitle: string
  description: string
  tags: string[]
}

export function ProfileFormModal({
  mode,
  initialProfile,
  busy,
  onClose,
  onSubmit,
}: {
  mode: 'create' | 'edit'
  initialProfile?: CharacterProfile
  busy: boolean
  onClose: () => void
  onSubmit: (values: ProfileFormValues) => void
}) {
  const isCreate = mode === 'create'
  const [name, setName] = useState(initialProfile?.name ?? '黑岩射手')
  const [subtitle, setSubtitle] = useState(initialProfile ? (initialProfile.subtitle ?? '') : '新人格')
  const [description, setDescription] = useState(initialProfile?.description ?? '')
  const [tagsText, setTagsText] = useState(initialProfile ? formatTagsText(initialProfile.tags) : '')

  const handleSubmit = () => {
    const cleanName = name.trim()
    if (!cleanName) return
    onSubmit({
      name: cleanName,
      subtitle: subtitle.trim(),
      description: description.trim(),
      tags: parseTagsText(tagsText),
    })
  }

  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={isCreate ? '新建角色卡' : '编辑角色卡片资料'}>
      <div className="stack">
        {isCreate ? <p className="meta">创建后将直接进入该角色卡的画室，配置基础形象与 7 组结构化设定。</p> : null}

        <Field label={isCreate ? '角色名称' : '角色名称（允许同名，ID 为唯一身份）'}>
          <TextInput value={name} maxLength={LIMITS.PROFILE_NAME_MAX} onChange={(e) => setName(e.target.value)} />
        </Field>

        <Field label={isCreate ? '副标题' : '副标题（用于区分同角色的不同人格）'}>
          <TextInput
            value={subtitle}
            maxLength={LIMITS.PROFILE_SUBTITLE_MAX}
            placeholder={isCreate ? '例如：战斗形态 / 校园日常' : '例如：原作人格 / 日常人格'}
            onChange={(e) => setSubtitle(e.target.value)}
          />
        </Field>

        <Field label={isCreate ? '人格摘要（可选）' : '人格摘要'}>
          <TextArea
            rows={isCreate ? 2 : 3}
            maxLength={LIMITS.PROFILE_DESC_MAX}
            value={description}
            placeholder={isCreate ? '简述这套人格的性格与视觉气质' : '一两句话概括这套形象与人格的气质'}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>

        <Field label={isCreate ? '标签（可选，逗号或顿号分隔）' : '标签（顿号、逗号或空格分隔，最多 12 个）'}>
          <TextInput
            value={tagsText}
            placeholder={isCreate ? '例如：冬日、温和' : '原作、战斗'}
            onChange={(e) => setTagsText(e.target.value)}
          />
        </Field>

        <div className="action-row end">
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button variant="primary" loading={busy} disabled={!name.trim()} onClick={handleSubmit}>
            {!busy ? <Icon name={isCreate ? 'plus' : 'check'} size={14} /> : null}
            {busy ? (isCreate ? '创建中…' : '保存中…') : isCreate ? '创建并进入画室' : '保存资料'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
