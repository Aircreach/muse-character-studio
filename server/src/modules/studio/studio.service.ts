// server/src/modules/studio/studio.service.ts — Studio overview, capabilities, seeding, and runtime queries.

import type { Database } from 'bun:sqlite'
import type { RuntimeAssetsResult, StudioOverview } from '../../../../shared'
import type { MuseCapabilities, MuseRuntimeProvider } from '../../adapters/muse'
import type { StudioRepositories } from '../../domain/ports/repositories'
import { insertSeedData } from '../../infrastructure/sqlite/seed'
import type { ProfileService } from '../profile/profile.service'

export class StudioService {
  constructor(
    private readonly db: Database,
    private readonly repos: StudioRepositories,
    private readonly profiles: ProfileService,
    private readonly getMuse: () => MuseRuntimeProvider,
  ) {}

  getStudio(): StudioOverview {
    const records = this.repos.profiles.listAll()
    const activeProfileId = this.repos.activations.getActiveProfileId()
    const capabilities = this.getMuse().getCapabilities()
    return {
      profiles: this.profiles.toDomainBatch(records, { activeProfileId, capabilities }),
      activeProfileId,
      capabilities,
    }
  }

  getCapabilities(): { capabilities: MuseCapabilities } {
    return { capabilities: this.getMuse().getCapabilities() }
  }

  seedStudio(): { seeded: boolean; profileIds: string[] } {
    const before = this.repos.profiles.count()
    insertSeedData(this.db)
    return {
      seeded: before === 0,
      profileIds: this.repos.profiles.listIds(),
    }
  }

  getRuntimeAssets(): Promise<RuntimeAssetsResult> {
    return this.getMuse().getRuntimeAssets()
  }

  clearAvatar(): Promise<{ cleared: boolean }> {
    return this.getMuse().clearAvatar()
  }
}
