// server/src/modules/generation/generation.service.ts — Candidate generation, adoption, discard, and job tracking.

import type { Asset, GenerationCandidate, GenerationJobSummary, StateSlot } from '../../../../shared'
import type { MuseRuntimeProvider } from '../../adapters/muse'
import { nowIso, sha256Hex, uuidv7 } from '../../core/crypto'
import { ActionError, ConflictError } from '../../core/errors'
import type { AssetStoragePort } from '../../domain/ports/asset-storage'
import type { MediaInspectorPort } from '../../domain/ports/media-inspector'
import type { AssetRecord, StudioRepositories } from '../../domain/ports/repositories'
import type { AssetService } from '../asset/asset.service'
import type { ProfileService } from '../profile/profile.service'
import type { StateDefService } from '../state-def/state-def.service'

export class GenerationService {
  constructor(
    private readonly repos: StudioRepositories,
    private readonly storage: AssetStoragePort,
    private readonly inspector: MediaInspectorPort,
    private readonly profiles: ProfileService,
    private readonly stateDefs: StateDefService,
    private readonly assets: AssetService,
    private readonly getMuse: () => MuseRuntimeProvider,
  ) {}

  async generate(input: {
    profileId: string
    stateKey: string
    stateBrief: string
    extra: string
  }): Promise<{ candidate: GenerationCandidate; jobId: string }> {
    const detail = this.profiles.getDetail(input.profileId)
    this.stateDefs.ensureUsableByKey(input.stateKey)
    const jobId = uuidv7()

    try {
      const media = await this.getMuse().generateAsset({
        profileId: input.profileId,
        stateKey: input.stateKey,
        stateBrief: input.stateBrief,
        extra: input.extra,
        settingsText: detail.settingsText,
      })

      const format = media.mimeType.includes('png')
        ? 'png'
        : media.mimeType.includes('jpeg')
          ? 'jpg'
          : 'webp'
      const assetId = uuidv7()
      const dims = this.inspector.inspect(media.bytes, format)
      const sha256 = sha256Hex(media.bytes)
      const filePath = this.storage.put(input.profileId, assetId, format, media.bytes)
      const createdAt = nowIso()

      const record: AssetRecord = {
        id: assetId,
        profileId: input.profileId,
        mediaType: 'image',
        format,
        filePath,
        thumbnailPath: null,
        width: dims.width,
        height: dims.height,
        fileSize: media.bytes.length,
        sha256,
        source: 'generated',
        prompt: media.prompt,
        note: null,
        status: 'candidate',
        stateKey: input.stateKey,
        createdAt,
      }

      this.repos.uow.transaction(() => {
        this.repos.assets.create(record)
        this.repos.jobs.create({
          id: jobId,
          profileId: input.profileId,
          stateKey: input.stateKey,
          status: 'done',
          error: null,
          createdAt,
        })
      })

      return {
        candidate: {
          id: record.id,
          profileId: record.profileId,
          stateKey: input.stateKey,
          assetId: record.id,
          url: `/assets/${record.profileId}/${record.id}.${record.format}`,
          prompt: media.prompt,
          status: 'candidate',
          createdAt: record.createdAt,
        },
        jobId,
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      this.repos.jobs.create({
        id: jobId,
        profileId: input.profileId,
        stateKey: input.stateKey,
        status: 'error',
        error: message,
        createdAt: nowIso(),
      })
      throw err
    }
  }

  adopt(input: {
    profileId: string
    assetId: string
    stateKey: string
    select: boolean
  }): { asset: Asset; slot: StateSlot } {
    const asset = this.assets.requireOwnedAsset(input.assetId, input.profileId)
    if (asset.status !== 'candidate') {
      throw new ConflictError('adoptCandidate：该素材不是候选（status 不是 candidate），无需采纳')
    }
    this.stateDefs.ensureUsableByKey(input.stateKey)

    this.repos.uow.transaction(() => {
      this.repos.assets.promoteCandidateToAsset(input.assetId)
      this.repos.slots.upsertLink(input.profileId, input.stateKey, input.assetId, input.select, uuidv7(), nowIso())
    })

    const updated = this.assets.requireOwnedAsset(input.assetId, input.profileId)
    const slot = this.repos.slots.buildSlot(input.profileId, input.stateKey)
    return { asset: this.repos.assets.toDomain(updated, ''), slot }
  }

  discard(assetId: string): { discarded: boolean } {
    const asset = this.assets.requireOwnedAsset(assetId)
    if (asset.status !== 'candidate') {
      throw new ConflictError('discardCandidate：该素材不是候选（status 不是 candidate）')
    }

    this.repos.uow.transaction(() => {
      this.repos.slots.deleteLinksByAssetId(assetId)
      this.repos.assets.deleteById(assetId)
    })

    this.storage.delete(asset.profileId, asset.id, asset.format)
    return { discarded: true }
  }

  listJobs(profileId: string): { jobs: GenerationJobSummary[] } {
    const detail = this.profiles.getDetail(profileId)
    return { jobs: detail.jobs }
  }

  static extractCandidateId(raw: Record<string, unknown>): string {
    const id = (raw.assetId as string | undefined) ?? (raw.candidateId as string | undefined)
    if (!id) throw new ActionError('需要 assetId（或兼容别名 candidateId）')
    return id
  }
}
