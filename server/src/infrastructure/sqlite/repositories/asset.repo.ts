import type { Database } from 'bun:sqlite'
import type { Asset, GenerationCandidate } from '../../../../../shared'
import type { AssetRecord, AssetRepository } from '../../../domain/ports/repositories'
import { assetRecordToDomain, assetRowToRecord, type DbAssetRow } from '../rows'

export class SqliteAssetRepository implements AssetRepository {
  constructor(private readonly db: Database) {}

  findById(id: string): AssetRecord | null {
    const row = this.db.query('SELECT * FROM assets WHERE id = ?').get(id) as DbAssetRow | null
    return row ? assetRowToRecord(row) : null
  }

  findByIds(ids: string[]): Map<string, AssetRecord> {
    const map = new Map<string, AssetRecord>()
    if (ids.length === 0) return map
    const unique = [...new Set(ids)]
    const placeholders = unique.map(() => '?').join(',')
    const rows = this.db
      .query(`SELECT * FROM assets WHERE id IN (${placeholders})`)
      .all(...unique) as DbAssetRow[]
    for (const row of rows) {
      map.set(row.id, assetRowToRecord(row))
    }
    return map
  }

  findBySha256(profileId: string, sha256: string, status: 'asset' | 'candidate'): AssetRecord | null {
    const row = this.db
      .query('SELECT * FROM assets WHERE profile_id = ? AND sha256 = ? AND status = ?')
      .get(profileId, sha256, status) as DbAssetRow | null
    return row ? assetRowToRecord(row) : null
  }

  listOwnedByProfile(profileId: string): AssetRecord[] {
    const rows = this.db
      .query('SELECT * FROM assets WHERE profile_id = ?')
      .all(profileId) as DbAssetRow[]
    return rows.map(assetRowToRecord)
  }

  listUsableAssetsByProfile(profileId: string): AssetRecord[] {
    const rows = this.db
      .query(
        `SELECT * FROM assets WHERE id IN (
          SELECT id FROM assets WHERE profile_id = ? AND status = 'asset'
          UNION SELECT asset_id FROM state_links WHERE profile_id = ?
        ) ORDER BY created_at ASC`,
      )
      .all(profileId, profileId) as DbAssetRow[]
    return rows.map(assetRowToRecord)
  }

  listAllLinkedOrOwnedByProfile(profileId: string): AssetRecord[] {
    const rows = this.db
      .query(
        `SELECT * FROM assets WHERE id IN (
          SELECT id FROM assets WHERE profile_id = ?
          UNION SELECT asset_id FROM state_links WHERE profile_id = ?
        )`,
      )
      .all(profileId, profileId) as DbAssetRow[]
    return rows.map(assetRowToRecord)
  }

  countUsableAssets(profileId: string): number {
    return (
      this.db
        .query(
          `SELECT COUNT(DISTINCT id) AS n FROM assets WHERE id IN (
            SELECT id FROM assets WHERE profile_id = ? AND status = 'asset'
            UNION SELECT asset_id FROM state_links WHERE profile_id = ?
          )`,
        )
        .get(profileId, profileId) as { n: number }
    ).n
  }

  countUsableAssetsByProfiles(profileIds: string[]): Map<string, number> {
    const map = new Map<string, number>()
    if (profileIds.length === 0) return map
    const unique = [...new Set(profileIds)]
    const placeholders = unique.map(() => '?').join(',')
    const rows = this.db
      .query(
        `SELECT pid AS profile_id, COUNT(DISTINCT aid) AS n FROM (
          SELECT profile_id AS pid, id AS aid FROM assets WHERE profile_id IN (${placeholders}) AND status = 'asset'
          UNION
          SELECT sl.profile_id AS pid, sl.asset_id AS aid
            FROM state_links sl
            INNER JOIN assets a ON a.id = sl.asset_id
           WHERE sl.profile_id IN (${placeholders})
        ) GROUP BY pid`,
      )
      .all(...unique, ...unique) as Array<{ profile_id: string; n: number }>
    for (const row of rows) {
      map.set(row.profile_id, row.n)
    }
    return map
  }

  listCandidatesByProfile(profileId: string): GenerationCandidate[] {
    const rows = this.db
      .query("SELECT * FROM assets WHERE profile_id = ? AND status = 'candidate' ORDER BY created_at ASC")
      .all(profileId) as DbAssetRow[]
    return rows.map((a) => ({
      id: a.id,
      profileId: a.profile_id,
      stateKey: a.state_key ?? 'base',
      assetId: a.id,
      url: `/assets/${a.profile_id}/${a.id}.${a.format}`,
      prompt: a.prompt ?? '',
      status: 'candidate',
      createdAt: a.created_at,
    }))
  }

  create(record: AssetRecord): AssetRecord {
    this.db.run(
      'INSERT INTO assets (id, profile_id, media_type, format, file_path, thumbnail_path, width, height, file_size, sha256, source, prompt, note, status, state_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        record.id,
        record.profileId,
        record.mediaType,
        record.format,
        record.filePath,
        record.thumbnailPath,
        record.width,
        record.height,
        record.fileSize,
        record.sha256,
        record.source,
        record.prompt,
        record.note,
        record.status,
        record.stateKey,
        record.createdAt,
      ],
    )
    return record
  }

  promoteCandidateToAsset(id: string): void {
    this.db.run("UPDATE assets SET status = 'asset' WHERE id = ?", [id])
  }

  deleteById(id: string): void {
    this.db.run('DELETE FROM assets WHERE id = ?', [id])
  }

  deleteByProfileId(profileId: string): void {
    this.db.run('DELETE FROM assets WHERE profile_id = ?', [profileId])
  }

  toDomain(record: AssetRecord, baseUrl = ''): Asset {
    return assetRecordToDomain(record, baseUrl)
  }
}
