// server/src/domain/settings-formatter.ts — Pure domain service for compiling settingsText.
// Matches online verified format character-for-character on seed data (see server/BACKEND.md).

import type { CharacterSettings } from '../../../shared'

function withLines(fn: (push: (label: string, value: string | undefined | null) => void) => void): string[] {
  const out: string[] = []
  fn((label, value) => {
    if (value && value.trim() !== '') out.push(`- ${label}：${value}`)
  })
  return out
}

export function buildSettingsText(
  profile: { name: string; subtitle: string | null },
  s: CharacterSettings,
): string {
  const lines: string[] = []
  const section = (title: string, body: string[]) => {
    if (body.length > 0) lines.push('', `## ${title}`, ...body)
  }

  lines.push(`# ${profile.name}${profile.subtitle ? ` · ${profile.subtitle}` : ''}`)

  section(
    '基础身份',
    withLines((p) => {
      p('名字', s.characterName)
      p('身份定位', s.identity)
      p('来源', s.origin)
      p('与用户的关系', s.relationship)
      p('背景', s.background)
      p('世界观', s.worldSetting)
    }),
  )

  section(
    '人格设定',
    withLines((p) => {
      p('核心性格', s.personality)
      p('情绪倾向', s.temperament)
      p('价值观', s.values)
      p('优点', s.strengths)
      p('缺点', s.weaknesses)
      p('情绪特征', s.emotionalTraits)
      p('小习惯', s.quirks)
    }),
  )

  section(
    '交流设定',
    withLines((p) => {
      p('说话风格', s.speakingStyle)
      p('语气', s.tone)
      p('回答方式', s.responseStyle)
      p('禁止行为', s.forbiddenBehaviors)
      p('词汇习惯', s.vocabulary)
      p('称呼方式', s.addressStyle)
      p('口头禅', s.catchphrases)
    }),
  )

  section(
    '外观设定',
    withLines((p) => {
      p('整体外观', s.appearance)
      p('发型发色', s.hair)
      p('眼睛', s.eyes)
      p('服装', s.outfit)
      p('主要配色', s.colorPalette)
      p('视觉风格', s.visualStyle)
      p('一致性规则', s.consistencyRules)
      p('配饰', s.accessories)
      p('体貌特征', s.bodyFeatures)
    }),
  )

  section(
    '图片生成设定',
    withLines((p) => {
      p('生成提示词', s.generationPrompt)
      p('负面提示词', s.negativePrompt)
      p('构图偏好', s.compositionPreferences)
      p('图片约束', s.imageConstraints)
    }),
  )

  if (s.customFields.length > 0) {
    section(
      '自定义补充',
      s.customFields.map((f) => `- ${f.key}：${f.value}`),
    )
  }

  return lines.join('\n')
}
