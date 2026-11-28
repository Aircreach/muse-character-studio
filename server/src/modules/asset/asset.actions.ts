import { z } from 'zod'
import { LIMITS } from '../../../../shared'
import type { ActionRegistry } from '../../core/action-bus'
import type { StudioServices } from '../../core/container'
import { idSchema, parseInput } from '../../core/validation'

const selectStateAssetSchema = z.object({
  profileId: idSchema,
  stateKey: z.string().min(1).max(LIMITS.STATE_KEY_MAX),
  assetId: idSchema,
})

export function registerAssetActions(registry: ActionRegistry<StudioServices>): void {
  registry.register('uploadAsset', 'real', (s, input) => {
    const v = parseInput(
      z.object({
        profileId: idSchema,
        dataBase64: z.string().min(1).max(LIMITS.UPLOAD_BASE64_MAX),
        mimeType: z.string().min(1).max(80),
        note: z.string().max(LIMITS.NOTE_MAX).optional().default(''),
        select: z.boolean().optional().default(false),
        source: z.enum(['upload', 'imported']).optional().default('upload'),
        stateKey: z.string().max(LIMITS.STATE_KEY_MAX).nullable().optional().default(null),
      }),
      input,
      'uploadAsset',
    )
    return s.assets.upload(v)
  })

  const handleSelectStateAsset = (s: StudioServices, input: unknown) => {
    const v = parseInput(selectStateAssetSchema, input, 'selectStateAsset')
    return s.assets.selectStateAsset(v)
  }

  registry.register('selectStateAsset', 'real', handleSelectStateAsset)
  registry.register('selectAsset', 'local_alias', handleSelectStateAsset)

  registry.register('linkAssetToState', 'real', (s, input) => {
    const v = parseInput(selectStateAssetSchema, input, 'linkAssetToState')
    return s.assets.linkAssetToState(v)
  })

  registry.register('unlinkStateAsset', 'real', (s, input) => {
    const { linkId } = parseInput(z.object({ linkId: idSchema }), input, 'unlinkStateAsset')
    return s.assets.unlinkStateAsset(linkId)
  })

  registry.register('deleteAsset', 'real', (s, input) => {
    const v = parseInput(
      z.object({ assetId: idSchema, profileId: z.string().min(1).optional() }),
      input,
      'deleteAsset',
    )
    return s.assets.deleteAsset(v)
  })

  registry.register('setCover', 'real', (s, input) => {
    const v = parseInput(
      z.object({ profileId: idSchema, assetId: z.string().min(1).nullable() }),
      input,
      'setCover',
    )
    return s.assets.setCover(v)
  })

  registry.register('setReference', 'real', (s, input) => {
    const v = parseInput(
      z.object({ profileId: idSchema, assetId: idSchema, kind: z.enum(['appearance', 'style']) }),
      input,
      'setReference',
    )
    return s.assets.setReference(v)
  })

  registry.register('removeReference', 'real', (s, input) => {
    const { id } = parseInput(z.object({ id: idSchema }), input, 'removeReference')
    return s.assets.removeReference(id)
  })

  // Local compatibility aliases
  registry.register('importRuntimeBase', 'local_alias', (s, input) => {
    const { profileId } = parseInput(z.object({ profileId: idSchema }), input, 'importRuntimeBase')
    return s.assets.importRuntimeBase(profileId)
  })

  registry.register('verifyAssetIntegrity', 'local_alias', (s, input) => {
    const { profileId } = parseInput(z.object({ profileId: idSchema }), input, 'verifyAssetIntegrity')
    return s.assets.verifyIntegrity(profileId)
  })
}
