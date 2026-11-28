import { z } from 'zod'
import { LIMITS } from '../../../../shared'
import type { ActionRegistry } from '../../core/action-bus'
import type { StudioServices } from '../../core/container'
import { idSchema, parseInput } from '../../core/validation'

export function registerStateDefActions(registry: ActionRegistry<StudioServices>): void {
  registry.register('addStateDefinition', 'real', (s, input) => {
    const v = parseInput(
      z.object({
        stateKey: z.string().max(LIMITS.STATE_KEY_MAX).regex(/^[a-z0-9_]+$/),
        name: z.string().min(1).max(LIMITS.STATE_NAME_MAX),
        description: z.string().max(LIMITS.STATE_DESC_MAX).optional().default(''),
      }),
      input,
      'addStateDefinition',
    )
    return { definition: s.stateDefs.add(v) }
  })

  registry.register('updateStateDefinition', 'real', (s, input) => {
    const v = parseInput(
      z.object({
        id: idSchema,
        name: z.string().min(1).max(LIMITS.STATE_NAME_MAX),
        description: z.string().max(LIMITS.STATE_DESC_MAX),
        required: z.boolean(),
        sortOrder: z.number().int().min(0).max(LIMITS.SORT_ORDER_MAX),
      }),
      input,
      'updateStateDefinition',
    )
    return { definition: s.stateDefs.update(v) }
  })

  registry.register('deleteStateDefinition', 'real', (s, input) => {
    const { id } = parseInput(z.object({ id: idSchema }), input, 'deleteStateDefinition')
    return s.stateDefs.delete(id)
  })
}
