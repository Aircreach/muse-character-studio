import type { Database } from 'bun:sqlite'
import type { StudioRepositories } from '../../../domain/ports/repositories'
import { SqliteUnitOfWork } from '../database'
import { SqliteActivationRepository } from './activation.repo'
import { SqliteAssetRepository } from './asset.repo'
import { SqliteJobRepository } from './job.repo'
import { SqliteProfileRepository } from './profile.repo'
import { SqliteReferenceRepository } from './reference.repo'
import { SqliteSettingsRepository } from './settings.repo'
import { SqliteSlotRepository } from './slot.repo'
import { SqliteStateDefRepository } from './state-def.repo'

export function createSqliteRepositories(db: Database): StudioRepositories {
  return {
    uow: new SqliteUnitOfWork(db),
    profiles: new SqliteProfileRepository(db),
    settings: new SqliteSettingsRepository(db),
    stateDefs: new SqliteStateDefRepository(db),
    assets: new SqliteAssetRepository(db),
    slots: new SqliteSlotRepository(db),
    references: new SqliteReferenceRepository(db),
    activations: new SqliteActivationRepository(db),
    jobs: new SqliteJobRepository(db),
  }
}
