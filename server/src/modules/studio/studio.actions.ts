import type { ActionRegistry } from '../../core/action-bus'
import type { StudioServices } from '../../core/container'

export function registerStudioActions(registry: ActionRegistry<StudioServices>): void {
  registry.register('getStudio', 'real', (s) => s.studio.getStudio())
  registry.register('getCapabilities', 'real', (s) => s.studio.getCapabilities())
  registry.register('seedStudio', 'real', (s) => s.studio.seedStudio())

  // Local compatibility aliases
  registry.register('getRuntimeAssets', 'local_alias', (s) => s.studio.getRuntimeAssets())
  registry.register('clearAvatar', 'local_alias', (s) => s.studio.clearAvatar())
}
