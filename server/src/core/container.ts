// server/src/core/container.ts — [Composition Root / Dependency Injection Container]
// Wires repositories, storage, media inspector, codecs, Muse provider, domain services, and ActionBus.

import type { Database } from 'bun:sqlite'
import { defaultMuseProviderFactory, type MuseRuntimeProvider } from '../adapters/muse'
import type { AssetStoragePort } from '../domain/ports/asset-storage'
import type { MediaInspectorPort } from '../domain/ports/media-inspector'
import type { StudioRepositories } from '../domain/ports/repositories'
import { ProfileCodecRegistry } from '../domain/profile-serializer'
import { createDefaultMediaInspector } from '../infrastructure/media/dimension-parsers'
import { createSqliteRepositories } from '../infrastructure/sqlite/repositories'
import { LocalAssetStorage } from '../infrastructure/storage/local-asset-storage'
import { registerActivationActions } from '../modules/activation/activation.actions'
import { ActivationService } from '../modules/activation/activation.service'
import { registerAssetActions } from '../modules/asset/asset.actions'
import { AssetService } from '../modules/asset/asset.service'
import { registerGenerationActions } from '../modules/generation/generation.actions'
import { GenerationService } from '../modules/generation/generation.service'
import { registerProfileActions } from '../modules/profile/profile.actions'
import { ProfileService } from '../modules/profile/profile.service'
import { registerSettingsActions } from '../modules/settings/settings.actions'
import { SettingsService } from '../modules/settings/settings.service'
import { registerStateDefActions } from '../modules/state-def/state-def.actions'
import { StateDefService } from '../modules/state-def/state-def.service'
import { registerStudioActions } from '../modules/studio/studio.actions'
import { StudioService } from '../modules/studio/studio.service'
import { ActionBus, ActionRegistry, type ActionMiddleware } from './action-bus'

export interface StudioServices {
  readonly studio: StudioService
  readonly profiles: ProfileService
  readonly settings: SettingsService
  readonly stateDefs: StateDefService
  readonly assets: AssetService
  readonly generation: GenerationService
  readonly activations: ActivationService
}

export interface StudioContainerOptions {
  db: Database
  projectRoot: string
  assetsDir: string
  muse?: MuseRuntimeProvider
  museMode?: string
  storage?: AssetStoragePort
  inspector?: MediaInspectorPort
  codecs?: ProfileCodecRegistry
  middlewares?: ActionMiddleware<StudioServices>[]
}

export interface StudioContainer {
  readonly db: Database
  readonly projectRoot: string
  readonly assetsDir: string
  readonly muse: MuseRuntimeProvider
  readonly repos: StudioRepositories
  readonly storage: AssetStoragePort
  readonly inspector: MediaInspectorPort
  readonly services: StudioServices
  readonly registry: ActionRegistry<StudioServices>
  readonly bus: ActionBus<StudioServices>
}

export function buildActionRegistry(): ActionRegistry<StudioServices> {
  const registry = new ActionRegistry<StudioServices>()
  registerStudioActions(registry)
  registerProfileActions(registry)
  registerSettingsActions(registry)
  registerStateDefActions(registry)
  registerAssetActions(registry)
  registerGenerationActions(registry)
  registerActivationActions(registry)
  return registry
}

export function createStudioContainer(options: StudioContainerOptions): StudioContainer {
  const muse =
    options.muse ??
    defaultMuseProviderFactory.create(options.museMode ?? 'local', {
      projectRoot: options.projectRoot,
    })
  const getMuse = () => muse
  const repos = createSqliteRepositories(options.db)
  const storage = options.storage ?? new LocalAssetStorage(options.assetsDir)
  const inspector = options.inspector ?? createDefaultMediaInspector()
  const codecs = options.codecs ?? new ProfileCodecRegistry()

  const profiles = new ProfileService(repos, storage, codecs, getMuse)
  const studio = new StudioService(options.db, repos, profiles, getMuse)
  const settings = new SettingsService(repos, profiles)
  const stateDefs = new StateDefService(repos, getMuse)
  const assets = new AssetService(repos, storage, inspector, profiles, stateDefs, getMuse)
  const generation = new GenerationService(repos, storage, inspector, profiles, stateDefs, assets, getMuse)
  const activations = new ActivationService(repos, profiles, assets, getMuse)

  const services: StudioServices = {
    studio,
    profiles,
    settings,
    stateDefs,
    assets,
    generation,
    activations,
  }

  const registry = buildActionRegistry()
  const bus = new ActionBus(registry)
  for (const mw of options.middlewares ?? []) {
    bus.use(mw)
  }

  return {
    db: options.db,
    projectRoot: options.projectRoot,
    assetsDir: options.assetsDir,
    muse,
    repos,
    storage,
    inspector,
    services,
    registry,
    bus,
  }
}
