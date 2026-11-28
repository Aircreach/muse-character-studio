// shared/contracts.ts — Typed RPC Action contract map shared by client & server.
// 30 real published online actions + 9 local compatibility aliases (see server/BACKEND.md).

import type {
  ActivationRecord,
  Asset,
  Capabilities,
  CharacterProfile,
  CharacterSettings,
  GenerationCandidate,
  ProfileDetail,
  ReferenceKind,
  RuntimeAssetsResult,
  SettingsPatch,
  StateDefinition,
  StateSlot,
  StudioOverview,
} from './types'

export interface ActionFn<I, O> {
  (input: I): Promise<O>
}

export type RealActions = {
  seedStudio: ActionFn<Record<string, never>, { seeded: boolean; profileIds: string[] }>
  getStudio: ActionFn<Record<string, never>, StudioOverview>
  getCapabilities: ActionFn<Record<string, never>, { capabilities: Capabilities }>
  getProfileDetail: ActionFn<{ id: string }, ProfileDetail>
  createProfile: ActionFn<
    { name: string; subtitle?: string; description?: string; tags?: string[] },
    { profile: CharacterProfile }
  >
  updateProfile: ActionFn<
    { id: string; name?: string; subtitle?: string; description?: string; tags?: string[] },
    { profile: CharacterProfile }
  >
  toggleFavorite: ActionFn<{ id: string }, { profile: CharacterProfile }>
  archiveProfile: ActionFn<{ id: string }, { profile: CharacterProfile }>
  restoreProfile: ActionFn<{ id: string }, { profile: CharacterProfile }>
  deleteProfile: ActionFn<{ id: string }, { deleted: boolean }>
  duplicateProfile: ActionFn<{ id: string }, { profile: CharacterProfile }>
  saveSettings: ActionFn<
    { profileId: string; settings?: CharacterSettings; patch?: SettingsPatch },
    { settings: CharacterSettings; settingsText: string }
  >
  uploadAsset: ActionFn<
    { profileId: string; stateKey?: string | null; file: File; note?: string; select?: boolean },
    { asset: Asset; slot?: StateSlot }
  >
  selectStateAsset: ActionFn<
    { profileId: string; stateKey: string; assetId: string },
    { slot: StateSlot }
  >
  linkAssetToState: ActionFn<
    { profileId: string; stateKey: string; assetId: string },
    { slot: StateSlot }
  >
  unlinkStateAsset: ActionFn<{ linkId: string }, { deleted: boolean; slot: StateSlot }>
  deleteAsset: ActionFn<{ profileId?: string; assetId: string }, { deleted: boolean }>
  setCover: ActionFn<{ profileId: string; assetId: string | null }, { profile: CharacterProfile }>
  setReference: ActionFn<
    { profileId: string; assetId: string; kind: ReferenceKind },
    { reference: { id: string; profileId: string; assetId: string; kind: string; createdAt: string } }
  >
  removeReference: ActionFn<{ id: string }, { deleted: boolean }>
  generateAsset: ActionFn<
    { profileId: string; stateKey: string; stateBrief: string; extra: string },
    { candidate: GenerationCandidate; jobId: string }
  >
  adoptCandidate: ActionFn<
    { profileId: string; candidateId?: string; assetId?: string; stateKey: string; select?: boolean },
    { asset: Asset; slot: StateSlot }
  >
  discardCandidate: ActionFn<{ candidateId?: string; assetId?: string }, { discarded: boolean }>
  activateProfile: ActionFn<
    { profileId: string; note?: string },
    { activation: ActivationRecord; activeProfileId: string }
  >
  deactivateProfile: ActionFn<Record<string, never>, { activeProfileId: null }>
  exportProfile: ActionFn<{ profileId: string }, { json: string }>
  importProfile: ActionFn<
    { json: string } | { profileJson: string; settingsJson: string },
    { profile: CharacterProfile }
  >
  addStateDefinition: ActionFn<
    { stateKey: string; name: string; description?: string },
    { definition: StateDefinition }
  >
  updateStateDefinition: ActionFn<
    { id: string; name: string; description: string; required: boolean; sortOrder: number },
    { definition: StateDefinition }
  >
  deleteStateDefinition: ActionFn<{ id: string }, { deleted: boolean }>
}

export type LocalAliasActions = {
  /** [LOCAL ALIAS] Equivalent to selectStateAsset. */
  selectAsset: ActionFn<{ profileId: string; stateKey: string; assetId: string }, { slot: StateSlot }>
  /** [LOCAL ALIAS] Equivalent to discardCandidate. */
  deleteCandidate: ActionFn<{ candidateId?: string; assetId?: string }, { discarded: boolean }>
  /** [LOCAL ALIAS] Read-only projection derived from getProfileDetail. */
  getSettingsText: ActionFn<{ profileId: string }, { settingsText: string }>
  /** [LOCAL ALIAS] Imports bundled/local runtime base image into profile base slot. */
  importRuntimeBase: ActionFn<
    { profileId: string },
    { asset: Asset; alreadyPresent: boolean; slot: StateSlot; warning?: string }
  >
  /** [LOCAL ALIAS] Read-only projection derived from getProfileDetail. */
  listActivations: ActionFn<{ profileId: string }, { activations: ActivationRecord[] }>
  /** [LOCAL ALIAS] Reads real runtime media manifest from server/data/runtime-media/. */
  getRuntimeAssets: ActionFn<Record<string, never>, RuntimeAssetsResult>
  /** [LOCAL ALIAS] Verifies asset file existence & SHA-256 hashes on disk. */
  verifyAssetIntegrity: ActionFn<{ profileId: string }, { checked: number; mismatched: string[] }>
  /** [LOCAL ALIAS] Muse-dependent; throws [MUSE_DEPENDENT] locally. */
  clearAvatar: ActionFn<Record<string, never>, { cleared: boolean }>
  /** [LOCAL ALIAS] Read-only projection derived from getProfileDetail. */
  listGenerationJobs: ActionFn<{ profileId: string }, { jobs: ProfileDetail['jobs'] }>
}

export type Actions = RealActions & LocalAliasActions
export type RealActionName = keyof RealActions
export type LocalAliasActionName = keyof LocalAliasActions
export type ActionName = keyof Actions
