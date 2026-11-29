import { afterEach, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  EMPTY_SETTINGS,
  PROFILE_EXPORT_FORMAT,
  SETTINGS_FIELDS,
  buildCapabilities,
  type ProfileDetail,
  type RuntimeAssetsResult,
} from '../../shared'
import { dispatchAction, LOCAL_ALIASES, REAL_ACTIONS, type ActionContext } from '../src/actions'
import {
  LOCAL_AUDITED_CAPABILITIES,
  MuseDependentError,
  RUNTIME_BASE_HINT,
  readLocalRuntimeBase,
  readRuntimeMedia,
  type MuseCapabilities,
  type MuseRuntimeProvider,
} from '../src/adapters/muse'
import { createStudioContainer } from '../src/core/container'
import { createDefaultMediaInspector } from '../src/infrastructure/media/dimension-parsers'
import { initDb, openDb } from '../src/infrastructure/sqlite/database'

// Valid 1x1 transparent PNG
const ONE_PX_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const ONE_PX_PNG_BYTES = new Uint8Array(Buffer.from(ONE_PX_PNG_BASE64, 'base64'))

const tempDirs: string[] = []

function makeTestContext(muse?: MuseRuntimeProvider): ActionContext {
  const dir = mkdtempSync(join(tmpdir(), 'mcs-test-'))
  tempDirs.push(dir)
  const db = openDb(':memory:')
  initDb(db)
  return {
    db,
    projectRoot: dir,
    assetsDir: join(dir, 'assets'),
    muse,
  }
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('Action Registry Contract', () => {
  test('exposes exact 30 real actions and 9 local aliases', () => {
    expect(Object.keys(REAL_ACTIONS).length).toBe(30)
    expect(Object.keys(LOCAL_ALIASES).length).toBe(9)
  })

  test('supports ActionBus middleware pipeline', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mcs-mw-'))
    tempDirs.push(dir)
    const db = openDb(':memory:')
    initDb(db)
    const trace: string[] = []

    const container = createStudioContainer({
      db,
      projectRoot: dir,
      assetsDir: join(dir, 'assets'),
      middlewares: [
        async (inv, next) => {
          trace.push(`before:${inv.action}:${inv.kind}`)
          const res = await next()
          trace.push(`after:${inv.action}`)
          return res
        },
      ],
    })

    await container.bus.dispatch(container.services, 'getCapabilities', {})
    expect(trace).toEqual(['before:getCapabilities:real', 'after:getCapabilities'])
  })
})

describe('Core Studio, Profile, Settings, StateDef, Asset & Activation Workflows', () => {
  test('seedStudio is idempotent and getStudio returns A/B profiles', async () => {
    const ctx = makeTestContext()
    const first = (await dispatchAction(ctx, 'seedStudio', {})) as { seeded: boolean; profileIds: string[] }
    expect(first.seeded).toBe(true)
    expect(first.profileIds.length).toBe(2)

    const second = (await dispatchAction(ctx, 'seedStudio', {})) as { seeded: boolean; profileIds: string[] }
    expect(second.seeded).toBe(false)
    expect(second.profileIds).toEqual(first.profileIds)

    const overview = (await dispatchAction(ctx, 'getStudio', {})) as {
      profiles: Array<{ id: string; name: string }>
      activeProfileId: string | null
      capabilities: { mode: string }
    }
    expect(overview.profiles.length).toBe(2)
    expect(overview.activeProfileId).toBeNull()
    expect(overview.capabilities.mode).toBe('shared_base')
  })

  test('profile CRUD, update preserves omitted fields, favorite, archive/restore, delete', async () => {
    const ctx = makeTestContext()
    await dispatchAction(ctx, 'seedStudio', {})

    const created = (await dispatchAction(ctx, 'createProfile', {
      name: '测试角色',
      subtitle: '初始副标题',
      description: '简介文本',
      tags: ['测试', '原型'],
    })) as { profile: { id: string; name: string; subtitle: string; description: string; tags: string[]; favorite: boolean } }

    expect(created.profile.name).toBe('测试角色')
    expect(created.profile.tags).toEqual(['测试', '原型'])

    const updated = (await dispatchAction(ctx, 'updateProfile', {
      id: created.profile.id,
      name: '测试角色改名',
    })) as { profile: { name: string; subtitle: string; description: string; tags: string[] } }

    expect(updated.profile.name).toBe('测试角色改名')
    expect(updated.profile.subtitle).toBe('初始副标题')
    expect(updated.profile.description).toBe('简介文本')
    expect(updated.profile.tags).toEqual(['测试', '原型'])

    const favOn = (await dispatchAction(ctx, 'toggleFavorite', { id: created.profile.id })) as {
      profile: { favorite: boolean }
    }
    expect(favOn.profile.favorite).toBe(true)

    const archived = (await dispatchAction(ctx, 'archiveProfile', { id: created.profile.id })) as {
      profile: { archivedAt: string | null }
    }
    expect(archived.profile.archivedAt).not.toBeNull()

    const restored = (await dispatchAction(ctx, 'restoreProfile', { id: created.profile.id })) as {
      profile: { archivedAt: string | null }
    }
    expect(restored.profile.archivedAt).toBeNull()

    const deleted = (await dispatchAction(ctx, 'deleteProfile', { id: created.profile.id })) as { deleted: boolean }
    expect(deleted.deleted).toBe(true)
  })

  test('saveSettings supports both patch and full 33-field settings shapes', async () => {
    const ctx = makeTestContext()
    const seeded = (await dispatchAction(ctx, 'seedStudio', {})) as { profileIds: string[] }
    const profileId = seeded.profileIds[0]!

    const patched = (await dispatchAction(ctx, 'saveSettings', {
      profileId,
      patch: { tone: '冷冽', background: '虚空世界' },
    })) as { settings: { tone: string; background: string; hair: string }; settingsText: string }

    expect(patched.settings.tone).toBe('冷冽')
    expect(patched.settings.background).toBe('虚空世界')
    expect(patched.settings.hair).toBe('黑色长发')
    expect(patched.settingsText).toContain('- 背景：虚空世界')

    const fullPayload = { ...EMPTY_SETTINGS, characterName: '全量覆盖名', customFields: [{ key: '武器', value: '黑岩巨炮' }] }
    const fullSaved = (await dispatchAction(ctx, 'saveSettings', {
      profileId,
      settings: fullPayload,
    })) as { settings: { characterName: string; customFields: Array<{ key: string; value: string }> }; settingsText: string }

    expect(fullSaved.settings.characterName).toBe('全量覆盖名')
    expect(fullSaved.settings.customFields).toEqual([{ key: '武器', value: '黑岩巨炮' }])

    const textOnly = (await dispatchAction(ctx, 'getSettingsText', { profileId })) as { settingsText: string }
    expect(textOnly.settingsText).toBe(fullSaved.settingsText)
  })

  test('asset upload, dimensions, SHA-256 integrity, slot selection, activation guards, and duplicate sharing', async () => {
    const ctx = makeTestContext()
    const seeded = (await dispatchAction(ctx, 'seedStudio', {})) as { profileIds: string[] }
    const profileId = seeded.profileIds[0]!

    // Activate fails before base asset exists
    await expect(dispatchAction(ctx, 'activateProfile', { profileId })).rejects.toThrow('基础形象（base）槽位没有选中素材')

    // Upload 1x1 PNG & link/select into base slot
    const uploaded = (await dispatchAction(ctx, 'uploadAsset', {
      profileId,
      dataBase64: ONE_PX_PNG_BASE64,
      mimeType: 'image/png',
      stateKey: 'base',
      select: true,
      note: '测试基准图',
    })) as { asset: { id: string; width: number | null; height: number | null; sha256: string }; slot: { selectedAssetId: string } }

    expect(uploaded.asset.width).toBe(1)
    expect(uploaded.asset.height).toBe(1)
    expect(uploaded.slot.selectedAssetId).toBe(uploaded.asset.id)

    // Integrity check passes
    const integrityOk = (await dispatchAction(ctx, 'verifyAssetIntegrity', { profileId })) as {
      checked: number
      mismatched: string[]
    }
    expect(integrityOk).toEqual({ checked: 1, mismatched: [] })

    // Selected asset cannot be deleted
    await expect(
      dispatchAction(ctx, 'deleteAsset', { profileId, assetId: uploaded.asset.id }),
    ).rejects.toThrow('正被某个状态槽位选中')

    // Cover & Reference
    const covered = (await dispatchAction(ctx, 'setCover', { profileId, assetId: uploaded.asset.id })) as {
      profile: { coverAssetId: string | null }
    }
    expect(covered.profile.coverAssetId).toBe(uploaded.asset.id)

    const refRes = (await dispatchAction(ctx, 'setReference', {
      profileId,
      assetId: uploaded.asset.id,
      kind: 'appearance',
    })) as { reference: { id: string } }
    expect(refRes.reference.id).toBeTruthy()
    await dispatchAction(ctx, 'removeReference', { id: refRes.reference.id })

    // Duplicate profile shares base asset and can activate too
    const dup = (await dispatchAction(ctx, 'duplicateProfile', { id: profileId })) as { profile: { id: string } }
    const dupAct = (await dispatchAction(ctx, 'activateProfile', {
      profileId: dup.profile.id,
      note: '复制卡激活测试',
    })) as { activeProfileId: string; activation: { providerStatus: string; snapshotJson: string } }
    expect(dupAct.activeProfileId).toBe(dup.profile.id)
    expect(dupAct.activation.providerStatus).toBe('local_record')
    expect(JSON.parse(dupAct.activation.snapshotJson).baseAssetId).toBe(uploaded.asset.id)

    // Active profile cannot be archived or deleted
    await expect(dispatchAction(ctx, 'archiveProfile', { id: dup.profile.id })).rejects.toThrow('当前已激活')
    await expect(dispatchAction(ctx, 'deleteProfile', { id: dup.profile.id })).rejects.toThrow('当前已激活')

    // Deactivate succeeds
    const deact = (await dispatchAction(ctx, 'deactivateProfile', {})) as { activeProfileId: null }
    expect(deact.activeProfileId).toBeNull()

    // Tamper file on disk -> verifyAssetIntegrity catches it
    writeFileSync(join(ctx.assetsDir, profileId, `${uploaded.asset.id}.png`), Buffer.from('corrupted'))
    const integrityBad = (await dispatchAction(ctx, 'verifyAssetIntegrity', { profileId })) as {
      checked: number
      mismatched: string[]
    }
    expect(integrityBad.mismatched).toEqual([uploaded.asset.id])
  })

  test('state definitions allow custom CRUD while protecting base and built-in definitions', async () => {
    const ctx = makeTestContext()
    await dispatchAction(ctx, 'seedStudio', {})

    const added = (await dispatchAction(ctx, 'addStateDefinition', {
      stateKey: 'combat_mode',
      name: '战斗姿态',
      description: '自定义战斗状态',
    })) as { definition: { id: string; stateKey: string } }

    const updated = (await dispatchAction(ctx, 'updateStateDefinition', {
      id: added.definition.id,
      name: '战斗形态',
      description: '更新描述',
      required: false,
      sortOrder: 20,
    })) as { definition: { name: string; sortOrder: number } }
    expect(updated.definition.name).toBe('战斗形态')
    expect(updated.definition.sortOrder).toBe(20)

    const delCustom = (await dispatchAction(ctx, 'deleteStateDefinition', { id: added.definition.id })) as {
      deleted: boolean
    }
    expect(delCustom.deleted).toBe(true)

    // Built-in base cannot be deleted
    await expect(
      dispatchAction(ctx, 'deleteStateDefinition', { id: '01a21748-28df-7000-848c-34573b07eaf2' }),
    ).rejects.toThrow('不可删除')
  })

  test('exportProfile and importProfile round-trip (v1 + legacy shape)', async () => {
    const ctx = makeTestContext()
    const seeded = (await dispatchAction(ctx, 'seedStudio', {})) as { profileIds: string[] }
    const exported = (await dispatchAction(ctx, 'exportProfile', { profileId: seeded.profileIds[0]! })) as {
      json: string
    }
    const parsed = JSON.parse(exported.json) as { format: string; profile: { id: string } }
    expect(parsed.format).toBe(PROFILE_EXPORT_FORMAT)

    // Importing same ID allocates a fresh UUIDv7
    const imported = (await dispatchAction(ctx, 'importProfile', { json: exported.json })) as {
      profile: { id: string; name: string }
    }
    expect(imported.profile.id).not.toBe(parsed.profile.id)
    expect(imported.profile.name).toBe('黑岩射手')

    // Legacy shape { profileJson, settingsJson } still accepted
    const legacy = (await dispatchAction(ctx, 'importProfile', {
      profileJson: JSON.stringify({ name: '旧格式导入', subtitle: '兼容测试' }),
      settingsJson: JSON.stringify({ characterName: '旧格式导入', hair: '银发' }),
    })) as { profile: { id: string; name: string } }
    expect(legacy.profile.name).toBe('旧格式导入')
  })

  test('MuseRuntimeProvider isolation: local provider throws [MUSE_DEPENDENT], injected mock provider completes candidate lifecycle', async () => {
    // 1. Local provider explicitly fails without fabricating fake images
    const localCtx = makeTestContext()
    const localSeed = (await dispatchAction(localCtx, 'seedStudio', {})) as { profileIds: string[] }
    await expect(
      dispatchAction(localCtx, 'generateAsset', {
        profileId: localSeed.profileIds[0]!,
        stateKey: 'base',
        stateBrief: 'test',
        extra: '',
      }),
    ).rejects.toThrow('[MUSE_DEPENDENT]')

    const jobs = (await dispatchAction(localCtx, 'listGenerationJobs', {
      profileId: localSeed.profileIds[0]!,
    })) as { jobs: Array<{ status: string }> }
    expect(jobs.jobs[0]?.status).toBe('error')

    // 2. Mock OnlineMuseProvider injected cleanly via Ports & Adapters
    const mockOnlineMuse: MuseRuntimeProvider = {
      kind: 'online',
      getCapabilities: () => LOCAL_AUDITED_CAPABILITIES,
      async generateAsset(input) {
        return {
          bytes: ONE_PX_PNG_BYTES,
          mimeType: 'image/png',
          prompt: `mock:${input.stateKey}:${input.stateBrief}`,
        }
      },
      async getRuntimeAssets() {
        return { baseImageUrl: null, baseSha256: null, stateFrames: {}, items: [] }
      },
      async activateCandidate() {
        return { synced: true, providerStatus: 'synced' }
      },
      async clearAvatar() {
        throw new MuseDependentError('not needed in test')
      },
      async readRuntimeBase() {
        return { path: 'mock.webp', bytes: ONE_PX_PNG_BYTES }
      },
      getHealthWarning: () => 'mock online',
    }

    const onlineCtx = makeTestContext(mockOnlineMuse)
    const onlineSeed = (await dispatchAction(onlineCtx, 'seedStudio', {})) as { profileIds: string[] }
    const pid = onlineSeed.profileIds[0]!

    const gen1 = (await dispatchAction(onlineCtx, 'generateAsset', {
      profileId: pid,
      stateKey: 'base',
      stateBrief: '站姿',
      extra: '',
    })) as { candidate: { id: string; status: string } }
    expect(gen1.candidate.status).toBe('candidate')

    // Candidate cannot be selected before adoption
    await expect(
      dispatchAction(onlineCtx, 'selectStateAsset', { profileId: pid, stateKey: 'base', assetId: gen1.candidate.id }),
    ).rejects.toThrow('须先采纳')

    // Adopt candidate promotes it to formal asset & selects it
    const adopted = (await dispatchAction(onlineCtx, 'adoptCandidate', {
      profileId: pid,
      candidateId: gen1.candidate.id,
      stateKey: 'base',
    })) as { asset: { id: string; source: string }; slot: { selectedAssetId: string } }
    expect(adopted.asset.source).toBe('generated')
    expect(adopted.slot.selectedAssetId).toBe(gen1.candidate.id)

    // Second candidate can be discarded via alias deleteCandidate
    const gen2 = (await dispatchAction(onlineCtx, 'generateAsset', {
      profileId: pid,
      stateKey: 'base',
      stateBrief: '备选',
      extra: '',
    })) as { candidate: { id: string } }
    const discarded = (await dispatchAction(onlineCtx, 'deleteCandidate', {
      candidateId: gen2.candidate.id,
    })) as { discarded: boolean }
    expect(discarded.discarded).toBe(true)
  })

  test('MediaInspector strategy parses PNG and GIF headers safely', () => {
    const inspector = createDefaultMediaInspector()
    expect(inspector.inspect(ONE_PX_PNG_BYTES, 'png')).toEqual({ width: 1, height: 1 })
    const gifHeader = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x40, 0x01, 0xf0, 0x00])
    expect(inspector.inspect(gifHeader, 'gif')).toEqual({ width: 320, height: 240 })
    expect(inspector.inspect(new Uint8Array([1, 2, 3]), 'unknown')).toEqual({ width: null, height: null })
    expect(SETTINGS_FIELDS.length).toBe(33)
  })
})

describe('Dynamic Capabilities Projection, Media Reconciliation & Runtime Base Lookup', () => {
  test('readLocalRuntimeBase follows override -> repo asset -> runtime-media priority and formats accurate hint', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mcs-base-'))
    tempDirs.push(dir)

    // Missing all candidates throws [MUSE_DEPENDENT] with up-to-date hint (no stale copy)
    expect(RUNTIME_BASE_HINT).not.toContain('只有说明、没有大图')
    expect(RUNTIME_BASE_HINT).not.toContain('v1-exact.webp')
    await expect(readLocalRuntimeBase(dir)).rejects.toThrow('server/data/runtime-base.webp')
    await expect(readLocalRuntimeBase(dir)).rejects.toThrow('server/data/runtime-media/base.webp')

    // Fallback 3: server/data/runtime-media/base.webp
    mkdirSync(join(dir, 'server/data/runtime-media'), { recursive: true })
    writeFileSync(join(dir, 'server/data/runtime-media/base.webp'), Buffer.from('media-base'))
    const fromMedia = await readLocalRuntimeBase(dir)
    expect(Buffer.from(fromMedia.bytes).toString()).toBe('media-base')

    // Fallback 2: client/src/assets/runtime/base.webp beats runtime-media
    mkdirSync(join(dir, 'client/src/assets/runtime'), { recursive: true })
    writeFileSync(join(dir, 'client/src/assets/runtime/base.webp'), Buffer.from('repo-base'))
    const fromRepo = await readLocalRuntimeBase(dir)
    expect(Buffer.from(fromRepo.bytes).toString()).toBe('repo-base')

    // Fallback 1: server/data/runtime-base.webp manual override beats all
    writeFileSync(join(dir, 'server/data/runtime-base.webp'), Buffer.from('override-base'))
    const fromOverride = await readLocalRuntimeBase(dir)
    expect(Buffer.from(fromOverride.bytes).toString()).toBe('override-base')
  })

  test('reconciles repo runtime-media against 5 declared states without mixing base or undeclared aliases', () => {
    const repoRoot = resolve(import.meta.dir, '../..')
    const media = readRuntimeMedia(repoRoot, LOCAL_AUDITED_CAPABILITIES)
    expect(media.baseItem?.stateKey).toBe('base')
    expect(media.stateItems?.length).toBe(5)
    expect(media.matchedStates).toEqual(LOCAL_AUDITED_CAPABILITIES.availableStates)
    expect(media.missingStates).toEqual([])
    expect(media.unmatchedItems?.map((i) => i.stateKey).sort()).toEqual(['connecting', 'waiting_for_subagents'])
    // items stays backward-compatible: base + 5 declared states = 6 (no undeclared leakage)
    expect(media.items.map((i) => i.stateKey)).toEqual(['base', ...LOCAL_AUDITED_CAPABILITIES.availableStates])
  })

  test('capability shrink (10 -> 5 -> 10), expansion, and mode switch preserve data losslessly', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mcs-caps-'))
    tempDirs.push(dir)
    mkdirSync(join(dir, 'server/data/runtime-media'), { recursive: true })
    for (const file of [
      'base.webp',
      'idle.mp4',
      'waking.mp4',
      'working.mp4',
      'making_something.mp4',
      'milestone_level_up.mp4',
      'sleeping.mp4',
      'connecting.mp4',
    ]) {
      writeFileSync(join(dir, 'server/data/runtime-media', file), Buffer.from(file))
    }

    let currentCaps: MuseCapabilities = buildCapabilities<MuseCapabilities>({
      ...LOCAL_AUDITED_CAPABILITIES,
      mode: 'independent_state',
      independentStateAssets: true,
      runtimeStates: [
        ...LOCAL_AUDITED_CAPABILITIES.runtimeStates,
        { stateKey: 'sleeping', name: '休眠', kind: '视频变体（系统生成）' },
      ],
    })

    const dynamicMuse: MuseRuntimeProvider = {
      kind: 'local',
      getCapabilities: () => currentCaps,
      async generateAsset() {
        throw new MuseDependentError('unused')
      },
      async getRuntimeAssets() {
        return readRuntimeMedia(dir, currentCaps)
      },
      async activateCandidate() {
        throw new MuseDependentError('unused')
      },
      async clearAvatar() {
        throw new MuseDependentError('unused')
      },
      async readRuntimeBase() {
        return readLocalRuntimeBase(dir)
      },
      getHealthWarning: () => 'dynamic test provider',
    }

    const db = openDb(':memory:')
    initDb(db)
    const ctx: ActionContext = { db, projectRoot: dir, assetsDir: join(dir, 'assets'), muse: dynamicMuse }
    const seeded = (await dispatchAction(ctx, 'seedStudio', {})) as { profileIds: string[] }
    const profileId = seeded.profileIds[0]!

    // 1. Expanded (6 states, independent_state): synthesized `sleeping` appears & accepts uploads
    const expandedDetail = (await dispatchAction(ctx, 'getProfileDetail', { id: profileId })) as ProfileDetail
    const sleepingDef = expandedDetail.stateDefs.find((d) => d.stateKey === 'sleeping')
    expect(sleepingDef?.effectiveKind).toBe('runtime_active')
    expect(sleepingDef?.effectiveConfigurable).toBe(true)
    expect(sleepingDef?.capabilityBacked).toBe(true)
    // progress.total = 1 base + 6 runtime_active = 7
    expect(expandedDetail.profile.progress?.total).toBe(7)

    // Upload asset into `working` and into newly declared `sleeping`
    const upWorking = (await dispatchAction(ctx, 'uploadAsset', {
      profileId,
      stateKey: 'working',
      dataBase64: ONE_PX_PNG_BASE64,
      mimeType: 'image/png',
      select: true,
    })) as { asset: { id: string } }
    const upSleeping = (await dispatchAction(ctx, 'uploadAsset', {
      profileId,
      stateKey: 'sleeping',
      dataBase64: ONE_PX_PNG_BASE64,
      mimeType: 'image/png',
      select: true,
    })) as { asset: { id: string } }

    // 2. Shrink capabilities down to only 2 states (`idle`, `waking`) and switch back to shared_base
    currentCaps = buildCapabilities<MuseCapabilities>({
      ...LOCAL_AUDITED_CAPABILITIES,
      mode: 'shared_base',
      independentStateAssets: false,
      runtimeStates: LOCAL_AUDITED_CAPABILITIES.runtimeStates.slice(0, 2),
    })

    const shrunkDetail = (await dispatchAction(ctx, 'getProfileDetail', { id: profileId })) as ProfileDetail
    expect(shrunkDetail.profile.progress?.total).toBe(1) // base only in shared_base

    const retiredWorking = shrunkDetail.stateDefs.find((d) => d.stateKey === 'working')
    const retiredSleeping = shrunkDetail.stateDefs.find((d) => d.stateKey === 'sleeping')
    expect(retiredWorking?.effectiveKind).toBe('runtime_retired')
    expect(retiredWorking?.effectiveConfigurable).toBe(false)
    expect(retiredSleeping?.effectiveKind).toBe('runtime_retired')

    // Saved local assets in retired slots remain 100% intact!
    expect(shrunkDetail.slots.find((s) => s.stateKey === 'working')?.selectedAssetId).toBe(upWorking.asset.id)
    expect(shrunkDetail.slots.find((s) => s.stateKey === 'sleeping')?.selectedAssetId).toBe(upSleeping.asset.id)

    // Disk media for removed states moves cleanly into unmatchedItems without leaking into stateItems
    const shrunkMedia = (await dispatchAction(ctx, 'getRuntimeAssets', {})) as RuntimeAssetsResult
    expect(shrunkMedia.matchedStates).toEqual(['idle', 'waking'])
    expect(shrunkMedia.stateItems?.length).toBe(2)
    expect(shrunkMedia.unmatchedItems?.map((i) => i.stateKey)).toContain('working')
    expect(shrunkMedia.unmatchedItems?.map((i) => i.stateKey)).toContain('sleeping')
    expect(shrunkMedia.unmatchedItems?.map((i) => i.stateKey)).toContain('connecting')

    // 3. Re-expand capabilities back -> retired states seamlessly reactivate with saved assets
    currentCaps = buildCapabilities<MuseCapabilities>({
      ...LOCAL_AUDITED_CAPABILITIES,
      runtimeStates: [
        ...LOCAL_AUDITED_CAPABILITIES.runtimeStates,
        { stateKey: 'sleeping', name: '休眠', kind: '视频变体（系统生成）' },
      ],
    })
    const restoredDetail = (await dispatchAction(ctx, 'getProfileDetail', { id: profileId })) as ProfileDetail
    expect(restoredDetail.stateDefs.find((d) => d.stateKey === 'working')?.effectiveKind).toBe('runtime_active')
    expect(restoredDetail.stateDefs.find((d) => d.stateKey === 'sleeping')?.effectiveKind).toBe('runtime_active')
    expect(restoredDetail.slots.find((s) => s.stateKey === 'sleeping')?.selectedAssetId).toBe(upSleeping.asset.id)
  })
})
