import type { Database } from 'bun:sqlite'
import type { Asset, ReferenceKind } from '../../../../../shared'
import type { AssetReferenceRecord, ReferenceRepository } from '../../../domain/ports/repositories'
import { assetRowToDomain, referenceRowToRecord, type DbAssetRow, type DbReferenceRow } from '../rows'

export class SqliteReferenceRepository implements ReferenceRepository {
  constructor(private readonly db: Database) {}

  listByProfile(profileId: string): AssetReferenceRecord[] {
    const rows = this.db
      .query('SELECT * FROM asset_references WHERE profile_id = ? ORDER BY created_at ASC')
      .all(profileId) as DbReferenceRow[]
    return rows.map(referenceRowToRecord)
  }

  listReferenceAssets(profileId: string): Asset[] {
    const refs = this.db
      .query('SELECT * FROM asset_references WHERE profile_id = ? ORDER BY created_at ASC')
      .all(profileId) as DbReferenceRow[]
    const out: Asset[] = []
    for (const r of refs) {
      const asset = this.db
        .query("SELECT * FROM assets WHERE id = ? AND status = 'asset'")
        .get(r.asset_id) as DbAssetRow | null
      if (asset) out.push(assetRowToDomain(asset, ''))
    }
    return out
  }

  findById(id: string): AssetReferenceRecord | null {
    const row = this.db
      .query('SELECT * FROM asset_references WHERE id = ?')
      .get(id) as DbReferenceRow | null
    return row ? referenceRowToRecord(row) : null
  }

  findByTriple(profileId: string, assetId: string, kind: ReferenceKind): AssetReferenceRecord | null {
    const row = this.db
      .query('SELECT * FROM asset_references WHERE profile_id = ? AND asset_id = ? AND kind = ?')
      .get(profileId, assetId, kind) as DbReferenceRow | null
    return row ? referenceRowToRecord(row) : null
  }

  create(record: AssetReferenceRecord): void {
    this.db.run(
      'INSERT INTO asset_references (id, profile_id, asset_id, kind, created_at) VALUES (?, ?, ?, ?, ?)',
      [record.id, record.profileId, record.assetId, record.kind, record.createdAt],
    )
  }

  createIgnoreDuplicate(record: AssetReferenceRecord): void {
    this.db.run(
      'INSERT OR IGNORE INTO asset_references (id, profile_id, asset_id, kind, created_at) VALUES (?, ?, ?, ?, ?)',
      [record.id, record.profileId, record.assetId, record.kind, record.createdAt],
    )
  }

  deleteById(id: string): void {
    this.db.run('DELETE FROM asset_references WHERE id = ?', [id])
  }

  deleteByAssetId(assetId: string): void {
    this.db.run('DELETE FROM asset_references WHERE asset_id = ?', [assetId])
  }

  deleteByProfileId(profileId: string): void {
    this.db.run('DELETE FROM asset_references WHERE profile_id = ?', [profileId])
  }
}
