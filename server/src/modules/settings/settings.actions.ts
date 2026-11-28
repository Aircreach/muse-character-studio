import { z } from 'zod'
import type { ActionRegistry } from '../../core/action-bus'
import type { StudioServices } from '../../core/container'
import { idSchema, parseInput } from '../../core/validation'

export function registerSettingsActions(registry: ActionRegistry<StudioServices>): void {
  registry.register('saveSettings', 'real', (s, input) => {
    return s.settings.save((input ?? {}) as Record<string, unknown>)
  })

  registry.register('getSettingsText', 'local_alias', (s, input) => {
    const { profileId } = parseInput(z.object({ profileId: idSchema }), input, 'getSettingsText')
    return s.settings.getSettingsText(profileId)
  })
}
