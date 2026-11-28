// server/src/schema.ts — Compatibility barrel forwarding to modular SQLite & domain layers.

export { EMPTY_SETTINGS, SETTINGS_FIELDS, type SettingsField } from '../../shared'
export { nowIso, sha256Hex, uuidv7 } from './core/crypto'
export { buildSettingsText } from './domain/settings-formatter'
export { initDb, openDb } from './infrastructure/sqlite/database'
export {
  assetRowToDomain,
  profileRowToDomain,
  settingsDomainToColumns,
  settingsRowToDomain,
  stateDefRowToDomain,
  type DbActivationRow,
  type DbAssetRow,
  type DbJobRow,
  type DbLinkRow,
  type DbProfileRow,
  type DbReferenceRow,
  type DbSettingsRow,
  type DbStateDefRow,
} from './infrastructure/sqlite/rows'
