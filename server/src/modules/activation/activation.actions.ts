import { z } from 'zod'
import { LIMITS } from '../../../../shared'
import type { ActionRegistry } from '../../core/action-bus'
import type { StudioServices } from '../../core/container'
import { idSchema, parseInput } from '../../core/validation'

export function registerActivationActions(registry: ActionRegistry<StudioServices>): void {
  registry.register('activateProfile', 'real', (s, input) => {
    const v = parseInput(
      z.object({ profileId: idSchema, note: z.string().max(LIMITS.NOTE_MAX).optional().default('') }),
      input,
      'activateProfile',
    )
    return s.activations.activate(v)
  })

  registry.register('deactivateProfile', 'real', (s) => s.activations.deactivate())

  registry.register('listActivations', 'local_alias', (s, input) => {
    const { profileId } = parseInput(z.object({ profileId: idSchema }), input, 'listActivations')
    return s.activations.listActivations(profileId)
  })
}
