// server/src/domain/profile-serializer.ts — [Strategy / Codec Registry Pattern]
// Handles versioned profile export/import formats (v1 + legacy local alias) with clean extensibility.

import {
  EMPTY_SETTINGS,
  LIMITS,
  PROFILE_EXPORT_FORMAT,
  SETTINGS_FIELDS,
  type CustomField,
  type ProfileDetail,
  type SettingsField,
} from '../../../shared'
import { ActionError } from '../core/errors'

export interface DecodedProfileImport {
  requestedId: string | null
  name: string
  subtitle: string
  description: string
  tags: string[]
  favorite: boolean
  settings: Record<SettingsField, string>
  customFields: CustomField[]
  stateDefinitions: Array<{ stateKey: string; name: string; description: string }>
}

export interface ProfileImportCodec {
  readonly format: string
  canDecode(doc: Record<string, unknown>): boolean
  decode(doc: Record<string, unknown>): DecodedProfileImport
}

export class ProfileV1Codec implements ProfileImportCodec {
  readonly format = PROFILE_EXPORT_FORMAT

  canDecode(doc: Record<string, unknown>): boolean {
    return doc.format === PROFILE_EXPORT_FORMAT
  }

  encode(detail: ProfileDetail, exportedAt: string): string {
    const settings = detail.settings
    if (!settings) {
      throw new ActionError(`exportProfile：角色卡 ${detail.profile.id} 没有设定记录`)
    }
    const doc = {
      format: PROFILE_EXPORT_FORMAT,
      exportedAt,
      profile: {
        id: detail.profile.id,
        name: detail.profile.name,
        subtitle: detail.profile.subtitle,
        description: detail.profile.description,
        tags: detail.profile.tags,
        favorite: detail.profile.favorite,
      },
      settings: { ...settings },
      settingsText: detail.settingsText,
      stateDefinitions: detail.stateDefs.map((d) => ({
        stateKey: d.stateKey,
        name: d.name,
        description: d.description,
      })),
      gallery: detail.slots.map((s) => ({
        stateKey: s.stateKey,
        selectedAssetId: s.selectedAssetId,
        assetIds: s.assets.map((a) => a.id),
      })),
      assets: detail.assets.map((a) => ({
        id: a.id,
        sha256: a.sha256,
        format: a.format,
        source: a.source,
      })),
      note: '素材文件字节未包含在此导出中；asset id 与 sha256 用于核对。',
    }
    return JSON.stringify(doc, null, 2)
  }

  decode(doc: Record<string, unknown>): DecodedProfileImport {
    const exportedProfile = doc.profile as Record<string, unknown> | undefined
    const exportedSettings = doc.settings as Record<string, unknown> | undefined
    if (!exportedProfile || typeof exportedProfile.name !== 'string' || !exportedProfile.name) {
      throw new ActionError('importProfile：导出文件里没有有效的 profile')
    }

    const tags = Array.isArray(exportedProfile.tags)
      ? (exportedProfile.tags as unknown[])
          .filter((t): t is string => typeof t === 'string')
          .slice(0, LIMITS.TAGS_MAX_COUNT)
      : []

    const settings: Record<SettingsField, string> = { ...EMPTY_SETTINGS }
    if (exportedSettings) {
      for (const f of SETTINGS_FIELDS) {
        if (typeof exportedSettings[f] === 'string') {
          settings[f] = (exportedSettings[f] as string).slice(0, LIMITS.SETTING_FIELD_MAX)
        }
      }
    }

    const customFields: CustomField[] = Array.isArray(exportedSettings?.customFields)
      ? (exportedSettings.customFields as unknown[])
          .filter(
            (c): c is { key: string; value: string } =>
              Boolean(c) && typeof c === 'object' && typeof (c as Record<string, unknown>).key === 'string',
          )
          .slice(0, LIMITS.CUSTOM_FIELDS_MAX_COUNT)
          .map((c) => ({
            key: String(c.key).slice(0, LIMITS.CUSTOM_FIELD_KEY_MAX),
            value: typeof c.value === 'string' ? c.value.slice(0, LIMITS.SETTING_FIELD_MAX) : '',
          }))
      : []

    const stateDefinitions: Array<{ stateKey: string; name: string; description: string }> = []
    if (Array.isArray(doc.stateDefinitions)) {
      for (const d of doc.stateDefinitions as Array<Record<string, unknown>>) {
        if (typeof d?.stateKey !== 'string' || typeof d?.name !== 'string') continue
        stateDefinitions.push({
          stateKey: d.stateKey,
          name: d.name.slice(0, LIMITS.STATE_NAME_MAX),
          description: typeof d.description === 'string' ? d.description.slice(0, LIMITS.STATE_DESC_MAX) : '',
        })
      }
    }

    return {
      requestedId: typeof exportedProfile.id === 'string' && exportedProfile.id ? exportedProfile.id : null,
      name: exportedProfile.name.slice(0, LIMITS.PROFILE_NAME_MAX),
      subtitle:
        typeof exportedProfile.subtitle === 'string'
          ? exportedProfile.subtitle.slice(0, LIMITS.PROFILE_SUBTITLE_MAX)
          : '',
      description:
        typeof exportedProfile.description === 'string'
          ? exportedProfile.description.slice(0, LIMITS.PROFILE_DESC_MAX)
          : '',
      tags,
      favorite: exportedProfile.favorite === true,
      settings,
      customFields,
      stateDefinitions,
    }
  }
}

export class ProfileCodecRegistry {
  private readonly codecs: ProfileImportCodec[] = []
  private readonly v1 = new ProfileV1Codec()

  constructor() {
    this.register(this.v1)
  }

  register(codec: ProfileImportCodec): this {
    this.codecs.push(codec)
    return this
  }

  encodeV1(detail: ProfileDetail, exportedAt: string): string {
    return this.v1.encode(detail, exportedAt)
  }

  decodeRawInput(raw: Record<string, unknown>): DecodedProfileImport {
    let doc: Record<string, unknown>
    if (typeof raw.json === 'string') {
      try {
        doc = JSON.parse(raw.json) as Record<string, unknown>
      } catch {
        throw new ActionError('importProfile：json 解析失败')
      }
    } else if (typeof raw.profileJson === 'string' || typeof raw.settingsJson === 'string') {
      try {
        const profilePart =
          typeof raw.profileJson === 'string' ? (JSON.parse(raw.profileJson) as Record<string, unknown>) : {}
        const settingsPart =
          typeof raw.settingsJson === 'string' ? (JSON.parse(raw.settingsJson) as Record<string, unknown>) : {}
        doc = { format: PROFILE_EXPORT_FORMAT, profile: profilePart, settings: settingsPart }
      } catch {
        throw new ActionError('importProfile：profileJson / settingsJson 解析失败')
      }
    } else {
      throw new ActionError('importProfile：需要 json（线上导出格式）')
    }

    const codec = this.codecs.find((c) => c.canDecode(doc))
    if (!codec) {
      throw new ActionError('importProfile：不是 Muse Character Studio 的导出文件（format 不符）')
    }
    return codec.decode(doc)
  }
}
