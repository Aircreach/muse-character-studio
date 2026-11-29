// server/src/modules/asset/asset.service.ts — Binary assets, state slot links, covers, references & integrity verification.

import {
  ALLOWED_MEDIA_MIMES,
  RUNTIME_BASE_MD5,
  type Asset,
  type CharacterProfile,
  type ReferenceKind,
  type StateSlot,
} from '../../../../shared'
import type { MuseRuntimeProvider } from '../../adapters/muse'
import { md5Hex, nowIso, sha256Hex, uuidv7 } from '../../core/crypto'
import { ActionError, ConflictError, NotFoundError } from '../../core/errors'
import type { AssetStoragePort } from '../../domain/ports/asset-storage'
import type { MediaInspectorPort } from '../../domain/ports/media-inspector'
import type { AssetRecord, StudioRepositories } from '../../domain/ports/repositories'
import type { ProfileService } from '../profile/profile.service'
import type { StateDefService } from '../state-def/state-def.service'

export class AssetService {
  constructor(
    private readonly repos: StudioRepositories,
    private readonly storage: AssetStoragePort,
    private readonly inspector: MediaInspectorPort,
    private readonly profiles: ProfileService,
    private readonly stateDefs: StateDefService,
    private readonly getMuse: () => MuseRuntimeProvider,
  ) {}

  requireOwnedAsset(assetId: string, profileId?: string): AssetRecord {
    const record = this.repos.assets.findById(assetId)
    if (!record) throw new NotFoundError(`素材不存在：${assetId}`)
    if (profileId && record.profileId !== profileId) {
      throw new ActionError(`素材 ${assetId} 不属于角色卡 ${profileId}`)
    }
    return record
  }

  /**
   * Assets shared via duplicateProfile belong to the original profile, but remain usable
   * (selectable, cover, reference) by any profile that owns OR links them in its gallery.
   */
  requireUsableAsset(assetId: string, profileId: string): AssetRecord {
    const record = this.repos.assets.findById(assetId)
    if (!record) throw new NotFoundError(`素材不存在：${assetId}`)
    if (record.profileId === profileId) return record
    if (this.repos.slots.isAssetLinkedToProfile(profileId, assetId)) return record
    throw new ActionError(`素材 ${assetId} 不属于角色卡 ${profileId}，也未链入其画廊`)
  }

  linkToSlot(profileId: string, stateKey: string, assetId: string, select: boolean): StateSlot {
    this.stateDefs.ensureUsableByKey(stateKey)
    this.repos.uow.transaction(() => {
      this.repos.slots.upsertLink(profileId, stateKey, assetId, select, uuidv7(), nowIso())
    })
    return this.repos.slots.buildSlot(profileId, stateKey)
  }

  upload(input: {
    profileId: string
    dataBase64: string
    mimeType: string
    note: string
    select: boolean
    source: 'upload' | 'imported'
    stateKey: string | null
  }): { asset: Asset; slot?: StateSlot } {
    this.profiles.requireRecord(input.profileId)
    const mapped = ALLOWED_MEDIA_MIMES[input.mimeType]
    if (!mapped) {
      throw new ActionError(`uploadAsset：不支持的文件类型：${input.mimeType}（仅 png/jpeg/webp/gif/mp4/webm）`)
    }
    if (input.select && !input.stateKey) {
      throw new ActionError('uploadAsset：select=true 时必须指定 stateKey')
    }
    if (input.stateKey) this.stateDefs.ensureUsableByKey(input.stateKey)
    if (!/^[A-Za-z0-9+/=\r\n]+$/.test(input.dataBase64)) {
      throw new ActionError('uploadAsset：dataBase64 不是合法的 base64')
    }

    const bytes = new Uint8Array(Buffer.from(input.dataBase64, 'base64'))
    if (bytes.length === 0) throw new ActionError('uploadAsset：文件内容为空')

    const sha256 = sha256Hex(bytes)
    const dims = this.inspector.inspect(bytes, mapped.format)
    const assetId = uuidv7()
    const filePath = this.storage.put(input.profileId, assetId, mapped.format, bytes)

    const record: AssetRecord = {
      id: assetId,
      profileId: input.profileId,
      mediaType: mapped.mediaType,
      format: mapped.format,
      filePath,
      thumbnailPath: null,
      width: dims.width,
      height: dims.height,
      fileSize: bytes.length,
      sha256,
      source: input.source,
      prompt: null,
      note: input.note || null,
      status: 'asset',
      stateKey: input.stateKey,
      createdAt: nowIso(),
    }

    let slot: StateSlot | undefined
    this.repos.uow.transaction(() => {
      this.repos.assets.create(record)
      if (input.stateKey) {
        this.repos.slots.upsertLink(input.profileId, input.stateKey, assetId, input.select, uuidv7(), nowIso())
      }
    })
    if (input.stateKey) slot = this.repos.slots.buildSlot(input.profileId, input.stateKey)

    return {
      asset: this.repos.assets.toDomain(record, ''),
      ...(slot ? { slot } : {}),
    }
  }

  selectStateAsset(input: { profileId: string; stateKey: string; assetId: string }): { slot: StateSlot } {
    const asset = this.requireUsableAsset(input.assetId, input.profileId)
    if (asset.status !== 'asset') {
      throw new ConflictError('selectStateAsset：候选素材须先采纳（adoptCandidate）才能被选中')
    }
    return { slot: this.linkToSlot(input.profileId, input.stateKey, input.assetId, true) }
  }

  linkAssetToState(input: { profileId: string; stateKey: string; assetId: string }): { slot: StateSlot } {
    const asset = this.requireUsableAsset(input.assetId, input.profileId)
    if (asset.status !== 'asset') {
      throw new ConflictError('linkAssetToState：候选素材须先采纳（adoptCandidate）才能链入画廊')
    }
    return { slot: this.linkToSlot(input.profileId, input.stateKey, input.assetId, false) }
  }

  unlinkStateAsset(linkId: string): { deleted: boolean; slot: StateSlot } {
    const link = this.repos.slots.findLinkById(linkId)
    if (!link) throw new NotFoundError(`unlinkStateAsset：链接不存在：${linkId}`)
    this.repos.slots.deleteLinkById(linkId)
    this.stateDefs.requireByKey(link.stateKey)
    return { deleted: true, slot: this.repos.slots.buildSlot(link.profileId, link.stateKey) }
  }

  deleteAsset(input: { assetId: string; profileId?: string }): { deleted: boolean } {
    const asset = input.profileId
      ? this.requireUsableAsset(input.assetId, input.profileId)
      : this.requireOwnedAsset(input.assetId)

    if (this.repos.slots.isAssetSelectedAnywhere(input.assetId)) {
      throw new ConflictError('deleteAsset：该素材正被某个状态槽位选中，须先取消选中或换选其他素材')
    }

    this.repos.uow.transaction(() => {
      this.repos.slots.deleteLinksByAssetId(input.assetId)
      this.repos.references.deleteByAssetId(input.assetId)
      this.repos.assets.deleteById(input.assetId)
    })

    this.storage.delete(asset.profileId, asset.id, asset.format)
    return { deleted: true }
  }

  setCover(input: { profileId: string; assetId: string | null }): { profile: CharacterProfile } {
    this.profiles.requireRecord(input.profileId)
    if (input.assetId) this.requireUsableAsset(input.assetId, input.profileId)
    this.repos.profiles.setCoverAssetId(input.profileId, input.assetId, nowIso())
    return { profile: this.profiles.toDomain(this.profiles.requireRecord(input.profileId)) }
  }

  setReference(input: { profileId: string; assetId: string; kind: ReferenceKind }) {
    this.requireUsableAsset(input.assetId, input.profileId)
    const existing = this.repos.references.findByTriple(input.profileId, input.assetId, input.kind)
    if (existing) return { reference: existing }

    const record = {
      id: uuidv7(),
      profileId: input.profileId,
      assetId: input.assetId,
      kind: input.kind,
      createdAt: nowIso(),
    }
    this.repos.references.create(record)
    return { reference: record }
  }

  removeReference(id: string): { deleted: boolean } {
    const existing = this.repos.references.findById(id)
    if (!existing) throw new NotFoundError(`removeReference：参考标记不存在：${id}`)
    this.repos.references.deleteById(id)
    return { deleted: true }
  }

  verifyIntegrity(profileId: string): { checked: number; mismatched: string[] } {
    this.profiles.requireRecord(profileId)
    const assets = this.repos.assets.listAllLinkedOrOwnedByProfile(profileId)
    const mismatched: string[] = []
    for (const a of assets) {
      const data = this.storage.read(a.profileId, a.id, a.format)
      if (!data) {
        mismatched.push(a.id)
        continue
      }
      if (a.sha256 && sha256Hex(data) !== a.sha256) {
        mismatched.push(a.id)
      }
    }
    return { checked: assets.length, mismatched }
  }

  async importRuntimeBase(profileId: string) {
    this.profiles.requireRecord(profileId)
    const found = await this.getMuse().readRuntimeBase()
    const sha256 = sha256Hex(found.bytes)
    const md5 = md5Hex(found.bytes)
    const existing = this.repos.assets.findBySha256(profileId, sha256, 'asset')
    if (existing) {
      const slot = this.linkToSlot(profileId, 'base', existing.id, true)
      return {
        asset: this.repos.assets.toDomain(existing, ''),
        alreadyPresent: true,
        slot,
        warning:
          md5 === RUNTIME_BASE_MD5
            ? undefined
            : `MD5 ${md5} 与已验证原图 ${RUNTIME_BASE_MD5} 不一致，这张可能不是 v1 原图`,
      }
    }

    const dims = this.inspector.inspect(found.bytes, 'webp')
    const assetId = uuidv7()
    const filePath = this.storage.put(profileId, assetId, 'webp', found.bytes)
    const record: AssetRecord = {
      id: assetId,
      profileId,
      mediaType: 'image',
      format: 'webp',
      filePath,
      thumbnailPath: null,
      width: dims.width,
      height: dims.height,
      fileSize: found.bytes.length,
      sha256,
      source: 'imported',
      prompt: null,
      note: `运行时原图导入 · MD5 ${md5}${md5 === RUNTIME_BASE_MD5 ? '（已验证 v1 原图）' : '（与已验证原图 MD5 不一致）'}`,
      status: 'asset',
      stateKey: 'base',
      createdAt: nowIso(),
    }

    this.repos.uow.transaction(() => {
      this.repos.assets.create(record)
      this.repos.slots.upsertLink(profileId, 'base', assetId, true, uuidv7(), nowIso())
    })
    const slot = this.repos.slots.buildSlot(profileId, 'base')
    return { asset: this.repos.assets.toDomain(record, ''), alreadyPresent: false, slot }
  }
}
