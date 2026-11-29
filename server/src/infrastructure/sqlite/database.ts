// server/src/infrastructure/sqlite/database.ts — SQLite connection, DDL, and UnitOfWork.

import { Database } from 'bun:sqlite'
import type { UnitOfWork } from '../../domain/ports/repositories'

export function openDb(dbPath: string): Database {
  const db = new Database(dbPath, { create: true })
  db.exec('PRAGMA journal_mode = WAL;')
  db.exec('PRAGMA synchronous = NORMAL;')
  db.exec('PRAGMA temp_store = MEMORY;')
  db.exec('PRAGMA cache_size = -16000;')
  db.exec('PRAGMA foreign_keys = ON;')
  return db
}

export function initDb(db: Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS character_profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '[]',
      favorite INTEGER NOT NULL DEFAULT 0,
      cover_asset_id TEXT,
      settings_id TEXT,
      archived_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS character_settings (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL UNIQUE,
      character_name TEXT NOT NULL DEFAULT '',
      identity TEXT NOT NULL DEFAULT '',
      origin TEXT NOT NULL DEFAULT '',
      background TEXT NOT NULL DEFAULT '',
      world_setting TEXT NOT NULL DEFAULT '',
      relationship TEXT NOT NULL DEFAULT '',
      personality TEXT NOT NULL DEFAULT '',
      temperament TEXT NOT NULL DEFAULT '',
      values_text TEXT NOT NULL DEFAULT '',
      strengths TEXT NOT NULL DEFAULT '',
      weaknesses TEXT NOT NULL DEFAULT '',
      emotional_traits TEXT NOT NULL DEFAULT '',
      quirks TEXT NOT NULL DEFAULT '',
      speaking_style TEXT NOT NULL DEFAULT '',
      tone TEXT NOT NULL DEFAULT '',
      vocabulary TEXT NOT NULL DEFAULT '',
      address_style TEXT NOT NULL DEFAULT '',
      response_style TEXT NOT NULL DEFAULT '',
      catchphrases TEXT NOT NULL DEFAULT '',
      forbidden_behaviors TEXT NOT NULL DEFAULT '',
      appearance TEXT NOT NULL DEFAULT '',
      hair TEXT NOT NULL DEFAULT '',
      eyes TEXT NOT NULL DEFAULT '',
      outfit TEXT NOT NULL DEFAULT '',
      accessories TEXT NOT NULL DEFAULT '',
      body_features TEXT NOT NULL DEFAULT '',
      color_palette TEXT NOT NULL DEFAULT '',
      visual_style TEXT NOT NULL DEFAULT '',
      consistency_rules TEXT NOT NULL DEFAULT '',
      generation_prompt TEXT NOT NULL DEFAULT '',
      negative_prompt TEXT NOT NULL DEFAULT '',
      composition_preferences TEXT NOT NULL DEFAULT '',
      image_constraints TEXT NOT NULL DEFAULT '',
      custom_fields TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS state_definitions (
      id TEXT PRIMARY KEY,
      state_key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      required INTEGER NOT NULL DEFAULT 0,
      configurable INTEGER NOT NULL DEFAULT 0,
      runtime_state_key TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS state_links (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      state_key TEXT NOT NULL,
      asset_id TEXT NOT NULL,
      is_selected INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      UNIQUE(profile_id, state_key, asset_id)
    );
    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      media_type TEXT NOT NULL,
      format TEXT NOT NULL,
      file_path TEXT NOT NULL,
      thumbnail_path TEXT,
      width INTEGER,
      height INTEGER,
      file_size INTEGER,
      sha256 TEXT,
      source TEXT NOT NULL DEFAULT 'upload',
      prompt TEXT,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'asset',
      state_key TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS generation_jobs (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      state_key TEXT NOT NULL,
      status TEXT NOT NULL,
      error TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS activations (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      activated_at TEXT NOT NULL,
      provider_status TEXT NOT NULL DEFAULT 'local_record',
      snapshot_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS active_profile (
      scope TEXT PRIMARY KEY,
      profile_id TEXT
    );
    CREATE TABLE IF NOT EXISTS asset_references (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL,
      asset_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(profile_id, asset_id, kind)
    );
    CREATE INDEX IF NOT EXISTS idx_assets_profile ON assets(profile_id);
    CREATE INDEX IF NOT EXISTS idx_assets_profile_status ON assets(profile_id, status);
    CREATE INDEX IF NOT EXISTS idx_links_profile ON state_links(profile_id, state_key);
    CREATE INDEX IF NOT EXISTS idx_links_profile_selected ON state_links(profile_id, is_selected, state_key);
    CREATE INDEX IF NOT EXISTS idx_activations_profile ON activations(profile_id, activated_at);
  `)
}

export class SqliteUnitOfWork implements UnitOfWork {
  constructor(private readonly db: Database) {}

  transaction<T>(fn: () => T): T {
    return this.db.transaction(fn)()
  }
}
