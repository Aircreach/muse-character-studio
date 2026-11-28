import { z } from 'zod'
import { LIMITS } from '../../../../shared'
import type { ActionRegistry } from '../../core/action-bus'
import type { StudioServices } from '../../core/container'
import { idSchema, parseInput } from '../../core/validation'
import { GenerationService } from './generation.service'

export function registerGenerationActions(registry: ActionRegistry<StudioServices>): void {
  registry.register('generateAsset', 'real', (s, input) => {
    const v = parseInput(
      z.object({
        profileId: idSchema,
        stateKey: z.string().min(1).max(LIMITS.STATE_KEY_MAX),
        stateBrief: z.string().max(LIMITS.GENERATE_BRIEF_MAX).optional().default(''),
        extra: z.string().max(LIMITS.GENERATE_BRIEF_MAX).optional().default(''),
      }),
      input,
      'generateAsset',
    )
    return s.generation.generate(v)
  })

  registry.register('adoptCandidate', 'real', (s, input) => {
    const raw = (input ?? {}) as Record<string, unknown>
    const v = parseInput(
      z.object({
        profileId: idSchema,
        stateKey: z.string().min(1).max(LIMITS.STATE_KEY_MAX),
        select: z.boolean().optional().default(true),
      }),
      raw,
      'adoptCandidate',
    )
    const assetId = GenerationService.extractCandidateId(raw)
    return s.generation.adopt({ ...v, assetId })
  })

  const handleDiscard = (s: StudioServices, input: unknown) => {
    const assetId = GenerationService.extractCandidateId((input ?? {}) as Record<string, unknown>)
    return s.generation.discard(assetId)
  }

  registry.register('discardCandidate', 'real', handleDiscard)
  registry.register('deleteCandidate', 'local_alias', handleDiscard)

  registry.register('listGenerationJobs', 'local_alias', (s, input) => {
    const { profileId } = parseInput(z.object({ profileId: idSchema }), input, 'listGenerationJobs')
    return s.generation.listJobs(profileId)
  })
}
