// server/src/domain/ports/repositories.ts — [Repository + Unit of Work Pattern]
// Pure persistence contracts isolating domain services from SQLite implementation details.

import type {
  ActivationRecord,
  Asset,
  AssetSource,
  CharacterSettings,
  CustomField,
  GenerationCandidate,
  GenerationJobSummary,
  ReferenceKind,
  SettingsField,
  StateDefinition,
  StateSlot,
} from '../../../../shared'

export interface UnitOfWork {
  /** Executes fn atomically; rolls back on throw. */
  transaction<T>(fn: () => T): T
}

export interface ProfileRecord {
  id: string
  name: string
  subtitle: string
  description: string
  tags: string[]
  favorite: boolean
  coverAssetId: string | null
  settingsId: string | null
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface AssetRecord {
  id: string
  profileId: string
  mediaType: 'image' | 'video' | 'animation'
  format: string
  filePath: string
  thumbnailPath: string | null
  width: number | null
  height: number | null
  fileSize: number | null
  sha256: string | null
  source: AssetSource
  prompt: string | null
  note: string | null
  status: 'asset' | 'candidate'
  stateKey: string | null
  createdAt: string
}

export interface StateLinkRecord {
  id: string
  profileId: string
  stateKey: string
  assetId: string
  isSelected: boolean
  createdAt: string
}

export interface AssetReferenceRecord {
  id: string
  profileId: string
  assetId: string
  kind: ReferenceKind
  createdAt: string
}

export interface ProfileRepository {
  count(): number
  listAll(): ProfileRecord[]
  listIds(): string[]
  findById(id: string): ProfileRecord | null
  exists(id: string): boolean
  create(record: ProfileRecord): void
  updateMeta(id: string, patch: { name: string; subtitle: string; description: string; tags: string[]; updatedAt: string }): void
  setFavorite(id: string, favorite: boolean, updatedAt: string): void
  setArchivedAt(id: string, archivedAt: string | null, updatedAt: string): void
  setCoverAssetId(id: string, assetId: string | null, updatedAt: string): void
  deleteById(id: string): void
}

export interface SettingsRepository {
  findByProfileId(profileId: string): CharacterSettings | null
  create(id: string, profileId: string, fields: Record<SettingsField, string>, customFields: CustomField[], updatedAt: string): void
  update(profileId: string, fields: Partial<Record<SettingsField, string>>, customFields: CustomField[], updatedAt: string): void
  deleteByProfileId(profileId: string): void
}

export interface StateDefRepository {
  listAll(): StateDefinition[]
  findById(id: string): StateDefinition | null
  findByKey(stateKey: string): StateDefinition | null
  maxSortOrder(): number
  create(def: StateDefinition): void
  createIgnoreDuplicate(def: StateDefinition): void
  update(id: string, patch: { name: string; description: string; required: boolean; sortOrder: number }): void
  deleteById(id: string): void
}

export interface AssetRepository {
  findById(id: string): AssetRecord | null
  findByIds(ids: string[]): Map<string, AssetRecord>
  findBySha256(profileId: string, sha256: string, status: 'asset' | 'candidate'): AssetRecord | null
  listOwnedByProfile(profileId: string): AssetRecord[]
  listUsableAssetsByProfile(profileId: string): AssetRecord[]
  listAllLinkedOrOwnedByProfile(profileId: string): AssetRecord[]
  countUsableAssets(profileId: string): number
  countUsableAssetsByProfiles(profileIds: string[]): Map<string, number>
  listCandidatesByProfile(profileId: string): GenerationCandidate[]
  create(record: AssetRecord): AssetRecord
  promoteCandidateToAsset(id: string): void
  deleteById(id: string): void
  deleteByProfileId(profileId: string): void
  toDomain(record: AssetRecord, baseUrl?: string): Asset
}

export interface SlotRepository {
  listLinksByProfile(profileId: string): StateLinkRecord[]
  listLinksBySlot(profileId: string, stateKey: string): StateLinkRecord[]
  findLinkById(linkId: string): StateLinkRecord | null
  findLink(profileId: string, stateKey: string, assetId: string): StateLinkRecord | null
  isAssetLinkedToProfile(profileId: string, assetId: string): boolean
  isAssetSelectedAnywhere(assetId: string): boolean
  countConfiguredSlots(profileId: string, configurableStateKeys: string[]): number
  countConfiguredSlotsByProfiles(profileIds: string[], configurableStateKeys: string[]): Map<string, number>
  upsertLink(profileId: string, stateKey: string, assetId: string, select: boolean, id: string, createdAt: string): void
  insertLink(link: StateLinkRecord): void
  deleteLinkById(linkId: string): void
  deleteLinksByAssetId(assetId: string): void
  deleteLinksByStateKey(stateKey: string): void
  deleteLinksByProfileId(profileId: string): void
  buildSlot(profileId: string, stateKey: string): StateSlot
  buildSlotsByProfile(profileId: string, stateKeys: string[]): StateSlot[]
}

export interface ReferenceRepository {
  listByProfile(profileId: string): AssetReferenceRecord[]
  listReferenceAssets(profileId: string): Asset[]
  findById(id: string): AssetReferenceRecord | null
  findByTriple(profileId: string, assetId: string, kind: ReferenceKind): AssetReferenceRecord | null
  create(record: AssetReferenceRecord): void
  createIgnoreDuplicate(record: AssetReferenceRecord): void
  deleteById(id: string): void
  deleteByAssetId(assetId: string): void
  deleteByProfileId(profileId: string): void
}

export interface ActivationRepository {
  getActiveProfileId(): string | null
  setActiveProfileId(profileId: string): void
  clearActiveProfile(): void
  listByProfile(profileId: string): ActivationRecord[]
  create(record: ActivationRecord): void
  deleteByProfileId(profileId: string): void
}

export interface JobRepository {
  listByProfile(profileId: string, limit?: number): GenerationJobSummary[]
  create(job: { id: string; profileId: string; stateKey: string; status: string; error: string | null; createdAt: string }): void
  deleteByProfileId(profileId: string): void
}

export interface StudioRepositories {
  uow: UnitOfWork
  profiles: ProfileRepository
  settings: SettingsRepository
  stateDefs: StateDefRepository
  assets: AssetRepository
  slots: SlotRepository
  references: ReferenceRepository
  activations: ActivationRepository
  jobs: JobRepository
}
