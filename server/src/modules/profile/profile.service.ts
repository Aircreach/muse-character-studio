// server/src/modules/profile/profile.service.ts — Character Profile lifecycle, detail projection, and export/import.

import {
  EMPTY_SETTINGS,
  isStateEffectiveConfigurable,
  projectStateDefinitions,
  type CharacterProfile,
  type ProfileDetail,
  type SettingsField,
} from '../../../../shared'
import type { MuseRuntimeProvider } from '../../adapters/muse'
import { nowIso, uuidv7 } from '../../core/crypto'
import { ConflictError, NotFoundError } from '../../core/errors'
import type { AssetStoragePort } from '../../domain/ports/asset-storage'
import type { ProfileRecord, StudioRepositories } from '../../domain/ports/repositories'
import { ProfileCodecRegistry } from '../../domain/profile-serializer'
import { buildSettingsText } from '../../domain/settings-formatter'
import { profileRecordToDomain } from '../../infrastructure/sqlite/rows'

export class ProfileService {
  constructor(
    private readonly repos: StudioRepositories,
    private readonly storage: AssetStoragePort,
    private readonly codecs: ProfileCodecRegistry,
    private readonly getMuse: () => MuseRuntimeProvider,
  ) {}

  requireRecord(id: string): ProfileRecord {
    const record = this.repos.profiles.findById(id)
    if (!record) throw new NotFoundError(`角色卡不存在：${id}`)
    return record
  }

  toDomainBatch(
    records: ProfileRecord[],
    preloaded?: { activeProfileId?: string | null; capabilities?: ReturnType<MuseRuntimeProvider['getCapabilities']> },
  ): CharacterProfile[] {
    if (records.length === 0) return []
    const capabilities = preloaded?.capabilities ?? this.getMuse().getCapabilities()
    const activeProfileId =
      preloaded && 'activeProfileId' in preloaded
        ? (preloaded.activeProfileId ?? null)
        : this.repos.activations.getActiveProfileId()
    const defs = projectStateDefinitions(this.repos.stateDefs.listAll(), capabilities)
    const configurableKeys = defs.filter(isStateEffectiveConfigurable).map((d) => d.stateKey)

    const profileIds = records.map((r) => r.id)
    const coverAssetIds = records.map((r) => r.coverAssetId).filter((id): id is string => Boolean(id))

    const assetCounts = this.repos.assets.countUsableAssetsByProfiles(profileIds)
    const configuredCounts = this.repos.slots.countConfiguredSlotsByProfiles(profileIds, configurableKeys)
    const coverAssets = this.repos.assets.findByIds(coverAssetIds)

    return records.map((record) => {
      const coverAsset = record.coverAssetId ? coverAssets.get(record.coverAssetId) ?? null : null
      const coverUrl = coverAsset ? `/assets/${coverAsset.profileId}/${coverAsset.id}.${coverAsset.format}` : null
      return profileRecordToDomain(record, {
        assetCount: assetCounts.get(record.id) ?? 0,
        configuredStates: configuredCounts.get(record.id) ?? 0,
        totalStates: configurableKeys.length,
        isActive: activeProfileId === record.id,
        coverUrl,
      })
    })
  }

  toDomain(record: ProfileRecord): CharacterProfile {
    return this.toDomainBatch([record])[0]
  }

  getDetail(profileId: string): ProfileDetail {
    const record = this.requireRecord(profileId)
    const capabilities = this.getMuse().getCapabilities()
    const activeProfileId = this.repos.activations.getActiveProfileId()
    const stateDefs = projectStateDefinitions(this.repos.stateDefs.listAll(), capabilities)
    const configurableKeys = stateDefs.filter(isStateEffectiveConfigurable).map((d) => d.stateKey)

    const settings = this.repos.settings.findByProfileId(profileId)
    const assetCount = this.repos.assets.countUsableAssets(profileId)
    const configuredStates = this.repos.slots.countConfiguredSlots(profileId, configurableKeys)
    const coverAsset = record.coverAssetId ? this.repos.assets.findById(record.coverAssetId) : null
    const coverUrl = coverAsset ? `/assets/${coverAsset.profileId}/${coverAsset.id}.${coverAsset.format}` : null
    const isActive = activeProfileId === profileId

    const profile = profileRecordToDomain(record, {
      assetCount,
      configuredStates,
      totalStates: configurableKeys.length,
      isActive,
      coverUrl,
    })

    const slots = this.repos.slots.buildSlotsByProfile(
      profileId,
      stateDefs.map((d) => d.stateKey),
    )
    const assets = this.repos.assets.listUsableAssetsByProfile(profileId).map((a) => this.repos.assets.toDomain(a, ''))
    const candidates = this.repos.assets.listCandidatesByProfile(profileId)
    const references = this.repos.references.listReferenceAssets(profileId)
    const jobs = this.repos.jobs.listByProfile(profileId, 30)
    const activations = this.repos.activations.listByProfile(profileId)

    return {
      profile,
      settings,
      settingsText: settings ? buildSettingsText(profile, settings) : '',
      stateDefs,
      slots,
      assets,
      candidates,
      references,
      jobs,
      activations,
      isActive,
    }
  }

  create(input: { name: string; subtitle: string; description: string; tags?: string[] }): CharacterProfile {
    const now = nowIso()
    const id = uuidv7()
    const settingsId = uuidv7()

    this.repos.uow.transaction(() => {
      this.repos.profiles.create({
        id,
        name: input.name,
        subtitle: input.subtitle,
        description: input.description,
        tags: input.tags ?? [],
        favorite: false,
        coverAssetId: null,
        settingsId,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      })
      const initialFields: Record<SettingsField, string> = {
        ...EMPTY_SETTINGS,
        characterName: input.name,
      }
      this.repos.settings.create(settingsId, id, initialFields, [], now)
    })

    return this.toDomain(this.requireRecord(id))
  }

  update(input: {
    id: string
    name: string
    subtitle?: string
    description?: string
    tags?: string[]
  }): CharacterProfile {
    const current = this.requireRecord(input.id)
    this.repos.profiles.updateMeta(input.id, {
      name: input.name,
      subtitle: input.subtitle ?? current.subtitle,
      description: input.description ?? current.description,
      tags: input.tags ?? current.tags,
      updatedAt: nowIso(),
    })
    return this.toDomain(this.requireRecord(input.id))
  }

  duplicate(sourceId: string): CharacterProfile {
    const src = this.requireRecord(sourceId)
    const srcSettings = this.repos.settings.findByProfileId(sourceId)
    if (!srcSettings) throw new NotFoundError(`角色卡 ${sourceId} 没有设定记录`)

    const now = nowIso()
    const newId = uuidv7()
    const newSettingsId = uuidv7()

    this.repos.uow.transaction(() => {
      this.repos.profiles.create({
        id: newId,
        name: src.name,
        subtitle: src.subtitle,
        description: src.description,
        tags: src.tags,
        favorite: src.favorite,
        coverAssetId: src.coverAssetId,
        settingsId: newSettingsId,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      })
      this.repos.settings.create(newSettingsId, newId, srcSettings, srcSettings.customFields, now)

      // Share gallery links without duplicating binary asset files
      for (const link of this.repos.slots.listLinksByProfile(sourceId)) {
        this.repos.slots.insertLink({
          id: uuidv7(),
          profileId: newId,
          stateKey: link.stateKey,
          assetId: link.assetId,
          isSelected: link.isSelected,
          createdAt: now,
        })
      }

      for (const ref of this.repos.references.listByProfile(sourceId)) {
        this.repos.references.createIgnoreDuplicate({
          id: uuidv7(),
          profileId: newId,
          assetId: ref.assetId,
          kind: ref.kind,
          createdAt: now,
        })
      }
    })

    return this.toDomain(this.requireRecord(newId))
  }

  toggleFavorite(id: string): CharacterProfile {
    const current = this.requireRecord(id)
    this.repos.profiles.setFavorite(id, !current.favorite, nowIso())
    return this.toDomain(this.requireRecord(id))
  }

  archive(id: string): CharacterProfile {
    if (this.repos.activations.getActiveProfileId() === id) {
      throw new ConflictError('archiveProfile：该角色卡当前已激活，须先解除激活才能归档')
    }
    this.requireRecord(id)
    const now = nowIso()
    this.repos.profiles.setArchivedAt(id, now, now)
    return this.toDomain(this.requireRecord(id))
  }

  restore(id: string): CharacterProfile {
    this.requireRecord(id)
    this.repos.profiles.setArchivedAt(id, null, nowIso())
    return this.toDomain(this.requireRecord(id))
  }

  delete(id: string): { deleted: boolean } {
    if (this.repos.activations.getActiveProfileId() === id) {
      throw new ConflictError('deleteProfile：该角色卡当前已激活，须先解除激活才能删除')
    }
    this.requireRecord(id)
    const ownedAssets = this.repos.assets.listOwnedByProfile(id)

    this.repos.uow.transaction(() => {
      this.repos.assets.deleteByProfileId(id)
      this.repos.slots.deleteLinksByProfileId(id)
      this.repos.settings.deleteByProfileId(id)
      this.repos.jobs.deleteByProfileId(id)
      this.repos.activations.deleteByProfileId(id)
      this.repos.references.deleteByProfileId(id)
      this.repos.profiles.deleteById(id)
    })

    for (const a of ownedAssets) {
      this.storage.delete(a.profileId, a.id, a.format)
    }

    return { deleted: true }
  }

  exportProfile(profileId: string): { json: string } {
    const detail = this.getDetail(profileId)
    return { json: this.codecs.encodeV1(detail, nowIso()) }
  }

  importProfile(raw: Record<string, unknown>): CharacterProfile {
    const decoded = this.codecs.decodeRawInput(raw)
    const now = nowIso()
    const id =
      decoded.requestedId && !this.repos.profiles.exists(decoded.requestedId)
        ? decoded.requestedId
        : uuidv7()
    const settingsId = uuidv7()

    this.repos.uow.transaction(() => {
      this.repos.profiles.create({
        id,
        name: decoded.name,
        subtitle: decoded.subtitle,
        description: decoded.description,
        tags: decoded.tags,
        favorite: decoded.favorite,
        coverAssetId: null,
        settingsId,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      })
      this.repos.settings.create(settingsId, id, decoded.settings, decoded.customFields, now)

      if (decoded.stateDefinitions.length > 0) {
        let nextSort = this.repos.stateDefs.maxSortOrder() + 1
        for (const d of decoded.stateDefinitions) {
          this.repos.stateDefs.createIgnoreDuplicate({
            id: uuidv7(),
            stateKey: d.stateKey,
            name: d.name,
            description: d.description,
            required: false,
            configurable: false,
            runtimeStateKey: null,
            sortOrder: nextSort,
          })
          nextSort += 1
        }
      }
    })

    return this.toDomain(this.requireRecord(id))
  }
}
