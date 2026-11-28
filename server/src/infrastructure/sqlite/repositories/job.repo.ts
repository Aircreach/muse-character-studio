import type { Database } from 'bun:sqlite'
import type { GenerationJobSummary } from '../../../../../shared'
import type { JobRepository } from '../../../domain/ports/repositories'
import type { DbJobRow } from '../rows'

export class SqliteJobRepository implements JobRepository {
  constructor(private readonly db: Database) {}

  listByProfile(profileId: string, limit = 30): GenerationJobSummary[] {
    const rows = this.db
      .query('SELECT * FROM generation_jobs WHERE profile_id = ? ORDER BY created_at DESC LIMIT ?')
      .all(profileId, limit) as DbJobRow[]
    return rows.map((j) => ({
      id: j.id,
      stateKey: j.state_key,
      status: j.status,
      createdAt: j.created_at,
    }))
  }

  create(job: {
    id: string
    profileId: string
    stateKey: string
    status: string
    error: string | null
    createdAt: string
  }): void {
    this.db.run(
      'INSERT INTO generation_jobs (id, profile_id, state_key, status, error, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [job.id, job.profileId, job.stateKey, job.status, job.error, job.createdAt],
    )
  }

  deleteByProfileId(profileId: string): void {
    this.db.run('DELETE FROM generation_jobs WHERE profile_id = ?', [profileId])
  }
}
