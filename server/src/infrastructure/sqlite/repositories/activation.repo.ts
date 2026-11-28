import type { Database } from 'bun:sqlite'
import type { ActivationRecord } from '../../../../../shared'
import type { ActivationRepository } from '../../../domain/ports/repositories'
import type { DbActivationRow } from '../rows'

export class SqliteActivationRepository implements ActivationRepository {
  constructor(private readonly db: Database) {}

  getActiveProfileId(): string | null {
    const row = this.db
      .query("SELECT profile_id FROM active_profile WHERE scope = 'global'")
      .get() as { profile_id: string | null } | null
    return row?.profile_id ?? null
  }

  setActiveProfileId(profileId: string): void {
    this.db.run(
      "INSERT INTO active_profile (scope, profile_id) VALUES ('global', ?) ON CONFLICT(scope) DO UPDATE SET profile_id = excluded.profile_id",
      [profileId],
    )
  }

  clearActiveProfile(): void {
    this.db.run("DELETE FROM active_profile WHERE scope = 'global'")
  }

  listByProfile(profileId: string): ActivationRecord[] {
    const rows = this.db
      .query('SELECT * FROM activations WHERE profile_id = ? ORDER BY activated_at DESC')
      .all(profileId) as DbActivationRow[]
    return rows.map((a) => ({
      id: a.id,
      profileId: a.profile_id,
      activatedAt: a.activated_at,
      providerStatus: 'local_record',
      snapshotJson: a.snapshot_json,
    }))
  }

  create(record: ActivationRecord): void {
    this.db.run(
      'INSERT INTO activations (id, profile_id, activated_at, provider_status, snapshot_json) VALUES (?, ?, ?, ?, ?)',
      [record.id, record.profileId, record.activatedAt, record.providerStatus, record.snapshotJson],
    )
  }

  deleteByProfileId(profileId: string): void {
    this.db.run('DELETE FROM activations WHERE profile_id = ?', [profileId])
  }
}
