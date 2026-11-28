import type { Database } from 'bun:sqlite'
import {
  SETTINGS_FIELD_SPECS,
  type CharacterSettings,
  type CustomField,
  type SettingsField,
} from '../../../../../shared'
import type { SettingsRepository } from '../../../domain/ports/repositories'
import { settingsDomainToColumns, settingsRowToDomain, type DbSettingsRow } from '../rows'

const ALL_SETTINGS_COLS = SETTINGS_FIELD_SPECS.map((s) => s.column).join(', ')
const ALL_SETTINGS_PLACEHOLDERS = SETTINGS_FIELD_SPECS.map(() => '?').join(', ')

export class SqliteSettingsRepository implements SettingsRepository {
  constructor(private readonly db: Database) {}

  findByProfileId(profileId: string): CharacterSettings | null {
    const row = this.db
      .query('SELECT * FROM character_settings WHERE profile_id = ?')
      .get(profileId) as DbSettingsRow | null
    return row ? settingsRowToDomain(row) : null
  }

  create(
    id: string,
    profileId: string,
    fields: Record<SettingsField, string>,
    customFields: CustomField[],
    updatedAt: string,
  ): void {
    const values = SETTINGS_FIELD_SPECS.map((spec) => fields[spec.key] ?? '')
    this.db.run(
      `INSERT INTO character_settings (id, profile_id, ${ALL_SETTINGS_COLS}, custom_fields, updated_at) VALUES (?, ?, ${ALL_SETTINGS_PLACEHOLDERS}, ?, ?)`,
      [id, profileId, ...values, JSON.stringify(customFields), updatedAt],
    )
  }

  update(
    profileId: string,
    fields: Partial<Record<SettingsField, string>>,
    customFields: CustomField[],
    updatedAt: string,
  ): void {
    const cols = settingsDomainToColumns(fields)
    const entries = Object.entries(cols)
    const assignments = entries.map(([col]) => `${col} = ?`).join(', ')
    const sql = assignments
      ? `UPDATE character_settings SET ${assignments}, custom_fields = ?, updated_at = ? WHERE profile_id = ?`
      : 'UPDATE character_settings SET custom_fields = ?, updated_at = ? WHERE profile_id = ?'
    this.db.run(sql, [...entries.map(([, val]) => val as string), JSON.stringify(customFields), updatedAt, profileId])
  }

  deleteByProfileId(profileId: string): void {
    this.db.run('DELETE FROM character_settings WHERE profile_id = ?', [profileId])
  }
}
