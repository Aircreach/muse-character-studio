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
    let configured = 0
    for (const key of configurableStateKeys) {
      const sel = this.db
        .query('SELECT 1 AS x FROM state_links WHERE profile_id = ? AND state_key = ? AND is_selected = 1 LIMIT 1')
        .get(profileId, key)
      if (sel) configured += 1
    }
    return configured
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
    const links = this.db
      .query('SELECT * FROM state_links WHERE profile_id = ? AND state_key = ? ORDER BY created_at ASC')
      .all(profileId, stateKey) as DbLinkRow[]
    const assets: StateSlot['assets'] = []
    let selectedAssetId: string | null = null
    for (const link of links) {
      const asset = this.db
        .query("SELECT * FROM assets WHERE id = ? AND status = 'asset'")
        .get(link.asset_id) as DbAssetRow | null
      if (!asset) continue
      if (link.is_selected === 1) selectedAssetId = asset.id
      assets.push({ ...assetRowToDomain(asset, ''), linkId: link.id, isSelected: link.is_selected === 1 })
    }
    return { stateKey, selectedAssetId, assets }
  }
}
