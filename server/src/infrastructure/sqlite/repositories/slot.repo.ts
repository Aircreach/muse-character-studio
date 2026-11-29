import type { Database } from 'bun:sqlite'
import type { StateSlot } from '../../../../../shared'
import type { SlotRepository, StateLinkRecord } from '../../../domain/ports/repositories'
import { assetRowToDomain, linkRowToRecord, type DbAssetRow, type DbLinkRow } from '../rows'

export class SqliteSlotRepository implements SlotRepository {
  constructor(private readonly db: Database) {}

  listLinksByProfile(profileId: string): StateLinkRecord[] {
    const rows = this.db
      .query('SELECT * FROM state_links WHERE profile_id = ?')
      .all(profileId) as DbLinkRow[]
    return rows.map(linkRowToRecord)
  }

  listLinksBySlot(profileId: string, stateKey: string): StateLinkRecord[] {
    const rows = this.db
      .query('SELECT * FROM state_links WHERE profile_id = ? AND state_key = ? ORDER BY created_at ASC')
      .all(profileId, stateKey) as DbLinkRow[]
    return rows.map(linkRowToRecord)
  }

  findLinkById(linkId: string): StateLinkRecord | null {
    const row = this.db
      .query('SELECT * FROM state_links WHERE id = ?')
      .get(linkId) as DbLinkRow | null
    return row ? linkRowToRecord(row) : null
  }

  findLink(profileId: string, stateKey: string, assetId: string): StateLinkRecord | null {
    const row = this.db
      .query('SELECT * FROM state_links WHERE profile_id = ? AND state_key = ? AND asset_id = ?')
      .get(profileId, stateKey, assetId) as DbLinkRow | null
    return row ? linkRowToRecord(row) : null
  }

  isAssetLinkedToProfile(profileId: string, assetId: string): boolean {
    return Boolean(
      this.db
        .query('SELECT 1 AS x FROM state_links WHERE profile_id = ? AND asset_id = ? LIMIT 1')
        .get(profileId, assetId),
    )
  }

  isAssetSelectedAnywhere(assetId: string): boolean {
    return Boolean(
      this.db
        .query('SELECT 1 AS x FROM state_links WHERE asset_id = ? AND is_selected = 1 LIMIT 1')
        .get(assetId),
    )
  }

  countConfiguredSlots(profileId: string, configurableStateKeys: string[]): number {
    if (configurableStateKeys.length === 0) return 0
    const placeholders = configurableStateKeys.map(() => '?').join(',')
    const row = this.db
      .query(
        `SELECT COUNT(DISTINCT state_key) AS n FROM state_links
          WHERE profile_id = ? AND is_selected = 1 AND state_key IN (${placeholders})`,
      )
      .get(profileId, ...configurableStateKeys) as { n: number }
    return row.n
  }

  countConfiguredSlotsByProfiles(profileIds: string[], configurableStateKeys: string[]): Map<string, number> {
    const map = new Map<string, number>()
    if (profileIds.length === 0 || configurableStateKeys.length === 0) return map
    const pHolders = profileIds.map(() => '?').join(',')
    const kHolders = configurableStateKeys.map(() => '?').join(',')
    const rows = this.db
      .query(
        `SELECT profile_id, COUNT(DISTINCT state_key) AS n FROM state_links
          WHERE profile_id IN (${pHolders}) AND is_selected = 1 AND state_key IN (${kHolders})
          GROUP BY profile_id`,
      )
      .all(...profileIds, ...configurableStateKeys) as Array<{ profile_id: string; n: number }>
    for (const row of rows) {
      map.set(row.profile_id, row.n)
    }
    return map
  }

  upsertLink(
    profileId: string,
    stateKey: string,
    assetId: string,
    select: boolean,
    id: string,
    createdAt: string,
  ): void {
    const existing = this.findLink(profileId, stateKey, assetId)
    if (!existing) {
      this.db.run(
        'INSERT INTO state_links (id, profile_id, state_key, asset_id, is_selected, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [id, profileId, stateKey, assetId, select ? 1 : 0, createdAt],
      )
    } else if (select) {
      this.db.run('UPDATE state_links SET is_selected = 1 WHERE id = ?', [existing.id])
    }
    if (select) {
      this.db.run(
        'UPDATE state_links SET is_selected = 0 WHERE profile_id = ? AND state_key = ? AND asset_id != ?',
        [profileId, stateKey, assetId],
      )
    }
  }

  insertLink(link: StateLinkRecord): void {
    this.db.run(
      'INSERT INTO state_links (id, profile_id, state_key, asset_id, is_selected, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [link.id, link.profileId, link.stateKey, link.assetId, link.isSelected ? 1 : 0, link.createdAt],
    )
  }

  deleteLinkById(linkId: string): void {
    this.db.run('DELETE FROM state_links WHERE id = ?', [linkId])
  }

  deleteLinksByAssetId(assetId: string): void {
    this.db.run('DELETE FROM state_links WHERE asset_id = ?', [assetId])
  }

  deleteLinksByStateKey(stateKey: string): void {
    this.db.run('DELETE FROM state_links WHERE state_key = ?', [stateKey])
  }

  deleteLinksByProfileId(profileId: string): void {
    this.db.run('DELETE FROM state_links WHERE profile_id = ?', [profileId])
  }

  buildSlot(profileId: string, stateKey: string): StateSlot {
    const rows = this.db
      .query(
        `SELECT a.*, sl.id AS link_id, sl.is_selected AS link_is_selected
           FROM state_links sl
           INNER JOIN assets a ON a.id = sl.asset_id AND a.status = 'asset'
          WHERE sl.profile_id = ? AND sl.state_key = ?
          ORDER BY sl.created_at ASC`,
      )
      .all(profileId, stateKey) as Array<DbAssetRow & { link_id: string; link_is_selected: number }>
    const assets: StateSlot['assets'] = []
    let selectedAssetId: string | null = null
    for (const row of rows) {
      if (row.link_is_selected === 1) selectedAssetId = row.id
      assets.push({ ...assetRowToDomain(row, ''), linkId: row.link_id, isSelected: row.link_is_selected === 1 })
    }
    return { stateKey, selectedAssetId, assets }
  }

  buildSlotsByProfile(profileId: string, stateKeys: string[]): StateSlot[] {
    const rows = this.db
      .query(
        `SELECT a.*, sl.id AS link_id, sl.state_key AS link_state_key, sl.is_selected AS link_is_selected
           FROM state_links sl
           INNER JOIN assets a ON a.id = sl.asset_id AND a.status = 'asset'
          WHERE sl.profile_id = ?
          ORDER BY sl.created_at ASC`,
      )
      .all(profileId) as Array<DbAssetRow & { link_id: string; link_state_key: string; link_is_selected: number }>

    const grouped = new Map<string, { selectedAssetId: string | null; assets: StateSlot['assets'] }>()
    for (const row of rows) {
      let bucket = grouped.get(row.link_state_key)
      if (!bucket) {
        bucket = { selectedAssetId: null, assets: [] }
        grouped.set(row.link_state_key, bucket)
      }
      if (row.link_is_selected === 1) bucket.selectedAssetId = row.id
      bucket.assets.push({ ...assetRowToDomain(row, ''), linkId: row.link_id, isSelected: row.link_is_selected === 1 })
    }

    return stateKeys.map((stateKey) => {
      const bucket = grouped.get(stateKey)
      return {
        stateKey,
        selectedAssetId: bucket?.selectedAssetId ?? null,
        assets: bucket?.assets ?? [],
      }
    })
  }
}
