// shared/settings-schema.ts — Single Source of Truth for the 33 character settings fields.
// Drives SQLite column mapping, Zod validation, Workspace progress counters, and SettingsForm chapters.

import type { SettingsField } from './types'

export interface SettingsFieldSpec {
  key: SettingsField
  column: string
  label: string
  textarea?: boolean
}

export interface SettingsGroupSpec {
  id: string
  num: string
  title: string
  note: string
  fields: readonly SettingsFieldSpec[]
}

export const SETTINGS_GROUPS: readonly SettingsGroupSpec[] = [
  {
    id: 'group-identity',
    num: '01',
    title: '基础身份',
    note: '角色在设定中的名字、定位、世界观与关系。',
    fields: [
      { key: 'characterName', column: 'character_name', label: '角色名' },
      { key: 'origin', column: 'origin', label: '来源（原作 / 原创）' },
      { key: 'relationship', column: 'relationship', label: '与用户的关系' },
      { key: 'identity', column: 'identity', label: '身份定位', textarea: true },
      { key: 'background', column: 'background', label: '背景故事', textarea: true },
      { key: 'worldSetting', column: 'world_setting', label: '所属世界观', textarea: true },
    ],
  },
  {
    id: 'group-personality',
    num: '02',
    title: '人格性格',
    note: '核心性格、情绪基调、价值观与独特习惯。',
    fields: [
      { key: 'temperament', column: 'temperament', label: '情绪倾向' },
      { key: 'personality', column: 'personality', label: '核心性格', textarea: true },
      { key: 'values', column: 'values_text', label: '价值观', textarea: true },
      { key: 'strengths', column: 'strengths', label: '性格特点', textarea: true },
      { key: 'weaknesses', column: 'weaknesses', label: '性格弱点', textarea: true },
      { key: 'emotionalTraits', column: 'emotional_traits', label: '情绪表现', textarea: true },
      { key: 'quirks', column: 'quirks', label: '特殊习惯', textarea: true },
    ],
  },
  {
    id: 'group-voice',
    num: '03',
    title: '交流风格',
    note: '语言节奏、语气温度与称呼习惯。',
    fields: [
      { key: 'tone', column: 'tone', label: '语气' },
      { key: 'addressStyle', column: 'address_style', label: '称呼用户的方式' },
      { key: 'speakingStyle', column: 'speaking_style', label: '说话风格', textarea: true },
      { key: 'vocabulary', column: 'vocabulary', label: '用词习惯', textarea: true },
      { key: 'responseStyle', column: 'response_style', label: '回答方式', textarea: true },
      { key: 'catchphrases', column: 'catchphrases', label: '常用表达', textarea: true },
    ],
  },
  {
    id: 'group-appearance',
    num: '04',
    title: '外观设定',
    note: '视觉辨识要素与必须严格保持的一致性规则。',
    fields: [
      { key: 'hair', column: 'hair', label: '发型、发色' },
      { key: 'eyes', column: 'eyes', label: '眼睛' },
      { key: 'colorPalette', column: 'color_palette', label: '主要配色' },
      { key: 'visualStyle', column: 'visual_style', label: '视觉风格' },
      { key: 'accessories', column: 'accessories', label: '配饰' },
      { key: 'appearance', column: 'appearance', label: '整体外观', textarea: true },
      { key: 'outfit', column: 'outfit', label: '服装', textarea: true },
      { key: 'bodyFeatures', column: 'body_features', label: '身体特征', textarea: true },
      { key: 'consistencyRules', column: 'consistency_rules', label: '必须保持的外观特征', textarea: true },
    ],
  },
  {
    id: 'group-rules',
    num: '05',
    title: '行为规则',
    note: '明确禁止的行为与性格边界，与交流风格独立保存。',
    fields: [
      { key: 'forbiddenBehaviors', column: 'forbidden_behaviors', label: '不希望出现的行为', textarea: true },
    ],
  },
  {
    id: 'group-generation',
    num: '06',
    title: '图片生成设定',
    note: '基础提示词、负向约束与构图偏好；保存设定不会自动触发生成。',
    fields: [
      { key: 'generationPrompt', column: 'generation_prompt', label: '基础生成提示词', textarea: true },
      { key: 'negativePrompt', column: 'negative_prompt', label: '禁止出现的内容', textarea: true },
      { key: 'compositionPreferences', column: 'composition_preferences', label: '构图偏好', textarea: true },
      { key: 'imageConstraints', column: 'image_constraints', label: '图片约束', textarea: true },
    ],
  },
] as const

/** Canonical ordered list of all 33 settings fields (matches SQLite column order). */
export const SETTINGS_FIELD_SPECS: readonly SettingsFieldSpec[] = [
  { key: 'characterName', column: 'character_name', label: '角色名' },
  { key: 'identity', column: 'identity', label: '身份定位', textarea: true },
  { key: 'origin', column: 'origin', label: '来源（原作 / 原创）' },
  { key: 'background', column: 'background', label: '背景故事', textarea: true },
  { key: 'worldSetting', column: 'world_setting', label: '所属世界观', textarea: true },
  { key: 'relationship', column: 'relationship', label: '与用户的关系' },
  { key: 'personality', column: 'personality', label: '核心性格', textarea: true },
  { key: 'temperament', column: 'temperament', label: '情绪倾向' },
  { key: 'values', column: 'values_text', label: '价值观', textarea: true },
  { key: 'strengths', column: 'strengths', label: '性格特点', textarea: true },
  { key: 'weaknesses', column: 'weaknesses', label: '性格弱点', textarea: true },
  { key: 'emotionalTraits', column: 'emotional_traits', label: '情绪表现', textarea: true },
  { key: 'quirks', column: 'quirks', label: '特殊习惯', textarea: true },
  { key: 'speakingStyle', column: 'speaking_style', label: '说话风格', textarea: true },
  { key: 'tone', column: 'tone', label: '语气' },
  { key: 'vocabulary', column: 'vocabulary', label: '用词习惯', textarea: true },
  { key: 'addressStyle', column: 'address_style', label: '称呼用户的方式' },
  { key: 'responseStyle', column: 'response_style', label: '回答方式', textarea: true },
  { key: 'catchphrases', column: 'catchphrases', label: '常用表达', textarea: true },
  { key: 'forbiddenBehaviors', column: 'forbidden_behaviors', label: '不希望出现的行为', textarea: true },
  { key: 'appearance', column: 'appearance', label: '整体外观', textarea: true },
  { key: 'hair', column: 'hair', label: '发型、发色' },
  { key: 'eyes', column: 'eyes', label: '眼睛' },
  { key: 'outfit', column: 'outfit', label: '服装', textarea: true },
  { key: 'accessories', column: 'accessories', label: '配饰' },
  { key: 'bodyFeatures', column: 'body_features', label: '身体特征', textarea: true },
  { key: 'colorPalette', column: 'color_palette', label: '主要配色' },
  { key: 'visualStyle', column: 'visual_style', label: '视觉风格' },
  { key: 'consistencyRules', column: 'consistency_rules', label: '必须保持的外观特征', textarea: true },
  { key: 'generationPrompt', column: 'generation_prompt', label: '基础生成提示词', textarea: true },
  { key: 'negativePrompt', column: 'negative_prompt', label: '禁止出现的内容', textarea: true },
  { key: 'compositionPreferences', column: 'composition_preferences', label: '构图偏好', textarea: true },
  { key: 'imageConstraints', column: 'image_constraints', label: '图片约束', textarea: true },
] as const

export const SETTINGS_FIELDS = SETTINGS_FIELD_SPECS.map((s) => s.key) as readonly SettingsField[]

export const SETTINGS_FIELD_TO_COLUMN: Readonly<Record<SettingsField, string>> = Object.fromEntries(
  SETTINGS_FIELD_SPECS.map((s) => [s.key, s.column]),
) as Record<SettingsField, string>

export const EMPTY_SETTINGS: Readonly<Record<SettingsField, string>> = Object.fromEntries(
  SETTINGS_FIELD_SPECS.map((s) => [s.key, '']),
) as Record<SettingsField, string>
