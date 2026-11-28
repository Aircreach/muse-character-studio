import type { Database } from 'bun:sqlite'
import type { ProfileRecord, ProfileRepository } from '../../../domain/ports/repositories'
import { profileRowToRecord, type DbProfileRow } from '../rows'

export class SqliteProfileRepository implements ProfileRepository {
  constructor(private readonly db: Database) {}

  count(): number {
    return (this.db.query('SELECT COUNT(*) AS n FROM character_profiles').get() as { n: number }).n
  }

  listAll(): ProfileRecord[] {
    const rows = this.db
      .query('SELECT * FROM character_profiles ORDER BY created_at ASC')
      .all() as DbProfileRow[]
    return rows.map(profileRowToRecord)
  }

  listIds(): string[] {
    const rows = this.db
      .query('SELECT id FROM character_profiles ORDER BY created_at ASC')
      .all() as Array<{ id: string }>
    return rows.map((r) => r.id)
  }

  findById(id: string): ProfileRecord | null {
    const row = this.db
      .query('SELECT * FROM character_profiles WHERE id = ?')
      .get(id) as DbProfileRow | null
    return row ? profileRowToRecord(row) : null
  }

  exists(id: string): boolean {
    return Boolean(this.db.query('SELECT 1 AS x FROM character_profiles WHERE id = ?').get(id))
  }

  create(record: ProfileRecord): void {
    this.db.run(
      'INSERT INTO character_profiles (id, name, subtitle, description, tags, favorite, cover_asset_id, settings_id, archived_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        record.id,
        record.name,
        record.subtitle,
        record.description,
        JSON.stringify(record.tags),
        record.favorite ? 1 : 0,
        record.coverAssetId,
        record.settingsId,
        record.archivedAt,
        record.createdAt,
        record.updatedAt,
      ],
    )
  }

  updateMeta(
    id: string,
    patch: { name: string; subtitle: string; description: string; tags: string[]; updatedAt: string },
  ): void {
    this.db.run(
      'UPDATE character_profiles SET name = ?, subtitle = ?, description = ?, tags = ?, updated_at = ? WHERE id = ?',
      [patch.name, patch.subtitle, patch.description, JSON.stringify(patch.tags), patch.updatedAt, id],
    )
  }

  setFavorite(id: string, favorite: boolean, updatedAt: string): void {
    this.db.run('UPDATE character_profiles SET favorite = ?, updated_at = ? WHERE id = ?', [
      favorite ? 1 : 0,
      updatedAt,
      id,
    ])
  }

  setArchivedAt(id: string, archivedAt: string | null, updatedAt: string): void {
    this.db.run('UPDATE character_profiles SET archived_at = ?, updated_at = ? WHERE id = ?', [
      archivedAt,
      updatedAt,
      id,
    ])
  }

  setCoverAssetId(id: string, assetId: string | null, updatedAt: string): void {
    this.db.run('UPDATE character_profiles SET cover_asset_id = ?, updated_at = ? WHERE id = ?', [
      assetId,
      updatedAt,
      id,
    ])
  }

  deleteById(id: string): void {
    this.db.run('DELETE FROM character_profiles WHERE id = ?', [id])
  }
}
