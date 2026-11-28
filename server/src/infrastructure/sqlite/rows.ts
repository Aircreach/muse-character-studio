// server/src/infrastructure/sqlite/rows.ts — SQLite row shapes & row <-> domain mappers.

import {
  SETTINGS_FIELDS,
  SETTINGS_FIELD_TO_COLUMN,
  type Asset,
  type AssetSource,
  type CharacterProfile,
  type CharacterSettings,
  type CustomField,
  type ReferenceKind,
  type SettingsField,
  type StateDefinition,
} from '../../../../shared'
import type {
  AssetRecord,
  AssetReferenceRecord,
  ProfileRecord,
  StateLinkRecord,
} from '../../domain/ports/repositories'

export interface DbProfileRow {
  id: string
  name: string
  subtitle: string
  description: string
  tags: string
  favorite: number
  cover_asset_id: string | null
  settings_id: string | null
  archived_at: string | null
  created_at: string
  updated_at: string
}

export interface DbSettingsRow {
  id: string
  profile_id: string
  character_name: string
  identity: string
  origin: string
  background: string
  world_setting: string
  relationship: string
  personality: string
  temperament: string
  values_text: string
  strengths: string
  weaknesses: string
  emotional_traits: string
  quirks: string
  speaking_style: string
  tone: string
  vocabulary: string
  address_style: string
  response_style: string
  catchphrases: string
  forbidden_behaviors: string
  appearance: string
  hair: string
  eyes: string
  outfit: string
  accessories: string
  body_features: string
  color_palette: string
  visual_style: string
  consistency_rules: string
  generation_prompt: string
  negative_prompt: string
  composition_preferences: string
  image_constraints: string
  custom_fields: string
  updated_at: string
}

export interface DbStateDefRow {
  id: string
  state_key: string
  name: string
  description: string
  required: number
  configurable: number
  runtime_state_key: string | null
  sort_order: number
}

export interface DbAssetRow {
  id: string
  profile_id: string
  media_type: string
  format: string
  file_path: string
  thumbnail_path: string | null
  width: number | null
  height: number | null
  file_size: number | null
  sha256: string | null
  source: string
  prompt: string | null
  note: string | null
  status: string
  state_key: string | null
  created_at: string
}

export interface DbLinkRow {
  id: string
  profile_id: string
  state_key: string
  asset_id: string
  is_selected: number
  created_at: string
}

export interface DbActivationRow {
  id: string
  profile_id: string
  activated_at: string
  provider_status: string
  snapshot_json: string
}

export interface DbJobRow {
  id: string
  profile_id: string
  state_key: string
  status: string
  error: string | null
  created_at: string
}

export interface DbReferenceRow {
  id: string
  profile_id: string
  asset_id: string
  kind: string
  created_at: string
}

export function settingsRowToDomain(row: DbSettingsRow): CharacterSettings {
  const out: Record<string, unknown> = {
    id: row.id,
    profileId: row.profile_id,
    customFields: JSON.parse(row.custom_fields) as CustomField[],
  }
  const record = row as unknown as Record<string, string>
  for (const field of SETTINGS_FIELDS) {
    out[field] = record[SETTINGS_FIELD_TO_COLUMN[field]] ?? ''
  }
  return out as unknown as CharacterSettings
}

export function settingsDomainToColumns(
  s: Partial<Record<SettingsField, string>>,
): Partial<Record<keyof DbSettingsRow, string>> {
  const out: Partial<Record<keyof DbSettingsRow, string>> = {}
  for (const field of SETTINGS_FIELDS) {
    if (s[field] !== undefined) {
      out[SETTINGS_FIELD_TO_COLUMN[field] as keyof DbSettingsRow] = s[field]
    }
  }
  return out
}

export function profileRowToRecord(row: DbProfileRow): ProfileRecord {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle,
    description: row.description,
    tags: JSON.parse(row.tags) as string[],
    favorite: row.favorite === 1,
    coverAssetId: row.cover_asset_id,
    settingsId: row.settings_id,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function profileRecordToDomain(
  row: ProfileRecord,
  extra: {
    assetCount: number
    configuredStates: number
    totalStates: number
    isActive: boolean
    coverUrl: string | null
  },
): CharacterProfile {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle || null,
    description: row.description || null,
    coverAssetId: row.coverAssetId,
    settingsId: row.settingsId,
    galleryId: null,
    tags: row.tags,
    favorite: row.favorite,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    archivedAt: row.archivedAt,
    coverUrl: extra.coverUrl,
    progress: { configured: extra.configuredStates, total: extra.totalStates },
  }
}

export function profileRowToDomain(
  row: DbProfileRow,
  extra: {
    assetCount: number
    configuredStates: number
    totalStates: number
    isActive: boolean
    coverUrl: string | null
  },
): CharacterProfile {
  return profileRecordToDomain(profileRowToRecord(row), extra)
}

export function stateDefRowToDomain(row: DbStateDefRow): StateDefinition {
  return {
    id: row.id,
    stateKey: row.state_key,
    name: row.name,
    description: row.description,
    required: row.required === 1,
    configurable: row.configurable === 1,
    runtimeStateKey: row.runtime_state_key,
    sortOrder: row.sort_order,
  }
}

export function assetRowToRecord(row: DbAssetRow): AssetRecord {
  return {
    id: row.id,
    profileId: row.profile_id,
    mediaType: row.media_type as Asset['mediaType'],
    format: row.format,
    filePath: row.file_path,
    thumbnailPath: row.thumbnail_path,
    width: row.width,
    height: row.height,
    fileSize: row.file_size,
    sha256: row.sha256,
    source: row.source as AssetSource,
    prompt: row.prompt,
    note: row.note,
    status: row.status as 'asset' | 'candidate',
    stateKey: row.state_key,
    createdAt: row.created_at,
  }
}

export function assetRecordToDomain(row: AssetRecord, baseUrl = ''): Asset {
  return {
    id: row.id,
    profileId: row.profileId,
    mediaType: row.mediaType,
    format: row.format,
    filePath: row.filePath,
    thumbnailPath: row.thumbnailPath,
    width: row.width,
    height: row.height,
    fileSize: row.fileSize,
    sha256: row.sha256,
    source: row.source,
    prompt: row.prompt,
    createdAt: row.createdAt,
    url: `${baseUrl}/assets/${row.profileId}/${row.id}.${row.format}`,
    note: row.note,
  }
}

export function assetRowToDomain(row: DbAssetRow, baseUrl = ''): Asset {
  return assetRecordToDomain(assetRowToRecord(row), baseUrl)
}

export function linkRowToRecord(row: DbLinkRow): StateLinkRecord {
  return {
    id: row.id,
    profileId: row.profile_id,
    stateKey: row.state_key,
    assetId: row.asset_id,
    isSelected: row.is_selected === 1,
    createdAt: row.created_at,
  }
}

export function referenceRowToRecord(row: DbReferenceRow): AssetReferenceRecord {
  return {
    id: row.id,
    profileId: row.profile_id,
    assetId: row.asset_id,
    kind: row.kind as ReferenceKind,
    createdAt: row.created_at,
  }
}
