// shared/types.ts — Canonical domain model shared by client and server.
// Identity rule: profile.id (UUIDv7) is the sole identity; profile.name may repeat.

export type MediaType = 'image' | 'video' | 'animation'
export type AssetSource = 'upload' | 'generated' | 'imported'
export type ReferenceKind = 'appearance' | 'style'
export type StudioBackdrop = 'white' | 'matte' | 'black'

export interface Asset {
  id: string
  profileId: string
  mediaType: MediaType
  format: string
  filePath: string
  thumbnailPath: string | null
  width: number | null
  height: number | null
  fileSize: number | null
  sha256: string | null
  source: AssetSource
  prompt: string | null
  createdAt: string
  /** UI-only: preview URL supplied by the server for this asset. */
  url?: string | null
  /** UI-only: human note, e.g. "MD5 2fb6… · 原图恢复". */
  note?: string | null
}

export type EffectiveStateKind = 'base' | 'runtime_active' | 'runtime_retired' | 'studio_concept'

export interface StateDefinition {
  id: string
  stateKey: string
  name: string
  description: string
  required: boolean
  /** Persisted configurability flag (only `base` is true in shared_base seed). */
  configurable: boolean
  /** Runtime-only states (idle/waking/…) have a runtimeStateKey; the rest are null. */
  runtimeStateKey: string | null
  sortOrder: number
  /** Dynamically projected role against current Capabilities. */
  effectiveKind?: EffectiveStateKind
  /** Dynamically projected configurability against current Capabilities. */
  effectiveConfigurable?: boolean
  /** True when dynamically synthesized from Capabilities.runtimeStates without a DB row yet. */
  capabilityBacked?: boolean
}

export interface SlotAsset extends Asset {
  linkId: string
  isSelected: boolean
}

export interface StateSlot {
  stateKey: string
  selectedAssetId: string | null
  assets: SlotAsset[]
}

export interface CustomField {
  key: string
  value: string
}

export interface CharacterSettings {
  id: string
  profileId: string
  characterName: string
  identity: string
  origin: string
  background: string
  worldSetting: string
  relationship: string
  personality: string
  temperament: string
  values: string
  strengths: string
  weaknesses: string
  emotionalTraits: string
  quirks: string
  speakingStyle: string
  tone: string
  vocabulary: string
  addressStyle: string
  responseStyle: string
  catchphrases: string
  forbiddenBehaviors: string
  appearance: string
  hair: string
  eyes: string
  outfit: string
  accessories: string
  bodyFeatures: string
  colorPalette: string
  visualStyle: string
  consistencyRules: string
  generationPrompt: string
  negativePrompt: string
  compositionPreferences: string
  imageConstraints: string
  customFields: CustomField[]
}

export type SettingsField = keyof Omit<CharacterSettings, 'id' | 'profileId' | 'customFields'>

export type SettingsPatch = Partial<Omit<CharacterSettings, 'id' | 'profileId' | 'customFields'>> & {
  customFields?: CustomField[]
}

export interface CharacterProfile {
  id: string
  name: string
  subtitle: string | null
  description: string | null
  coverAssetId: string | null
  settingsId: string | null
  galleryId: string | null
  tags: string[]
  favorite: boolean
  createdAt: string
  updatedAt: string
  archivedAt: string | null
  /** Denormalised by getStudio for library cards. */
  coverUrl?: string | null
  progress?: { configured: number; total: number }
}

export interface RuntimeAvatarInfo {
  label: string
  md5: string
  width: number
  height: number
  sourcePath: string
  note: string
}

export interface RuntimeStateInfo {
  stateKey: string
  name: string
  kind: string
}

export interface Capabilities {
  mode: 'shared_base' | 'independent_state'
  avatarSupported: boolean
  candidateActivation: boolean
  staticImage: boolean
  videoVariants: boolean
  independentStateAssets: boolean
  sharedBaseAvatar: boolean
  candidateIdReusable: boolean
  availableStates: string[]
  darkModeVariants?: boolean
  notes?: string[]
  runtimeAvatar?: RuntimeAvatarInfo
  runtimeStates?: RuntimeStateInfo[]
}

export interface GenerationCandidate {
  id: string
  profileId: string
  stateKey: string
  assetId: string | null
  url: string | null
  prompt: string
  status: 'candidate' | 'adopted' | 'discarded'
  createdAt: string
}

export interface RuntimeMediaItem {
  stateKey: string
  kind: 'video' | 'image'
  url: string
  posterUrl: string | null
  darkUrl: string | null
  label: string
}

export interface RuntimeAssetsResult {
  baseImageUrl: string | null
  baseSha256: string | null
  stateFrames: Record<string, string>
  items: RuntimeMediaItem[]
  /** Dedicated base portrait item, separated from dynamic runtime states. */
  baseItem?: RuntimeMediaItem | null
  /** Mounted runtime media items matching current Capabilities.availableStates (in capability order). */
  stateItems?: RuntimeMediaItem[]
  /** Media items present on disk but not declared in current Capabilities.availableStates. */
  unmatchedItems?: RuntimeMediaItem[]
  /** Declared runtime state keys that currently have mounted media. */
  matchedStates?: string[]
  /** Declared runtime state keys that currently lack mounted local media. */
  missingStates?: string[]
  warning?: string
}

export interface ActivationRecord {
  id: string
  profileId: string
  activatedAt: string
  providerStatus: 'local_record'
  snapshotJson: string
}

export interface GenerationJobSummary {
  id: string
  stateKey: string
  status: string
  createdAt: string
}

export interface ProfileDetail {
  profile: CharacterProfile
  settings: CharacterSettings | null
  settingsText: string
  stateDefs: StateDefinition[]
  slots: StateSlot[]
  assets: Asset[]
  candidates: GenerationCandidate[]
  references: Asset[]
  jobs: GenerationJobSummary[]
  activations: ActivationRecord[]
  isActive: boolean
}

export interface StudioOverview {
  profiles: CharacterProfile[]
  activeProfileId: string | null
  capabilities: Capabilities
}

export type View =
  | { kind: 'home' }
  | { kind: 'library' }
  | { kind: 'workspace'; id: string }
  | { kind: 'system' }
