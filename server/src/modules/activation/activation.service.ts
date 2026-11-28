// server/src/modules/activation/activation.service.ts — Local profile activation & immutable snapshot history.
// Hard invariant: never implicitly calls Muse avatar.set or modifies long-term memory.

import type { ActivationRecord } from '../../../../shared'
import type { MuseRuntimeProvider } from '../../adapters/muse'
import { nowIso, uuidv7 } from '../../core/crypto'
import { ConflictError } from '../../core/errors'
import type { StudioRepositories } from '../../domain/ports/repositories'
import type { AssetService } from '../asset/asset.service'
import type { ProfileService } from '../profile/profile.service'

export class ActivationService {
  constructor(
    private readonly repos: StudioRepositories,
    private readonly profiles: ProfileService,
    private readonly assets: AssetService,
    private readonly getMuse: () => MuseRuntimeProvider,
  ) {}

  activate(input: { profileId: string; note: string }): {
    activation: ActivationRecord
    activeProfileId: string
  } {
    const profileRecord = this.profiles.requireRecord(input.profileId)
    if (profileRecord.archivedAt) {
      throw new ConflictError('activateProfile：该角色卡已归档，须先恢复才能激活')
    }

    const detail = this.profiles.getDetail(input.profileId)
    const baseSlot = detail.slots.find((s) => s.stateKey === 'base')
    const baseAssetId = baseSlot?.selectedAssetId ?? null
    if (!baseAssetId) {
      throw new ConflictError('activateProfile：基础形象（base）槽位没有选中素材，须先上传或选择一张基础形象素材')
    }

    const baseAsset = this.assets.requireUsableAsset(baseAssetId, input.profileId)
    const stateSelections: Record<string, string | null> = {}
    for (const s of detail.slots) stateSelections[s.stateKey] = s.selectedAssetId

    const snapshot = {
      mode: this.getMuse().getCapabilities().mode,
      baseAssetId,
      baseAssetSha256: baseAsset.sha256,
      stateSelections,
      settingsText: detail.settingsText,
      note: input.note || undefined,
    }

    const activation: ActivationRecord = {
      id: uuidv7(),
      profileId: input.profileId,
      activatedAt: nowIso(),
      providerStatus: 'local_record',
      snapshotJson: JSON.stringify(snapshot),
    }

    this.repos.uow.transaction(() => {
      this.repos.activations.create(activation)
      this.repos.activations.setActiveProfileId(input.profileId)
    })

    return { activation, activeProfileId: input.profileId }
  }

  deactivate(): { activeProfileId: null } {
    this.repos.activations.clearActiveProfile()
    return { activeProfileId: null }
  }

  listActivations(profileId: string): { activations: ActivationRecord[] } {
    const detail = this.profiles.getDetail(profileId)
    return { activations: detail.activations }
  }
}
