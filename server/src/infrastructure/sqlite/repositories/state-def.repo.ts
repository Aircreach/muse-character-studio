import type { Database } from 'bun:sqlite'
import type { StateDefinition } from '../../../../../shared'
import type { StateDefRepository } from '../../../domain/ports/repositories'
import { stateDefRowToDomain, type DbStateDefRow } from '../rows'

export class SqliteStateDefRepository implements StateDefRepository {
  constructor(private readonly db: Database) {}

  listAll(): StateDefinition[] {
    const rows = this.db
      .query('SELECT * FROM state_definitions ORDER BY sort_order ASC')
      .all() as DbStateDefRow[]
    return rows.map(stateDefRowToDomain)
  }

  findById(id: string): StateDefinition | null {
    const row = this.db
      .query('SELECT * FROM state_definitions WHERE id = ?')
      .get(id) as DbStateDefRow | null
    return row ? stateDefRowToDomain(row) : null
  }

  findByKey(stateKey: string): StateDefinition | null {
    const row = this.db
      .query('SELECT * FROM state_definitions WHERE state_key = ?')
      .get(stateKey) as DbStateDefRow | null
    return row ? stateDefRowToDomain(row) : null
  }

  maxSortOrder(): number {
    const row = this.db
      .query('SELECT MAX(sort_order) AS m FROM state_definitions')
      .get() as { m: number | null }
    return row.m ?? -1
  }

  create(def: StateDefinition): void {
    this.db.run(
      'INSERT INTO state_definitions (id, state_key, name, description, required, configurable, runtime_state_key, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        def.id,
        def.stateKey,
        def.name,
        def.description,
        def.required ? 1 : 0,
        def.configurable ? 1 : 0,
        def.runtimeStateKey,
        def.sortOrder,
      ],
    )
  }

  createIgnoreDuplicate(def: StateDefinition): void {
    this.db.run(
      'INSERT OR IGNORE INTO state_definitions (id, state_key, name, description, required, configurable, runtime_state_key, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        def.id,
        def.stateKey,
        def.name,
        def.description,
        def.required ? 1 : 0,
        def.configurable ? 1 : 0,
        def.runtimeStateKey,
        def.sortOrder,
      ],
    )
  }

  update(id: string, patch: { name: string; description: string; required: boolean; sortOrder: number }): void {
    this.db.run(
      'UPDATE state_definitions SET name = ?, description = ?, required = ?, sort_order = ? WHERE id = ?',
      [patch.name, patch.description, patch.required ? 1 : 0, patch.sortOrder, id],
    )
  }

  deleteById(id: string): void {
    this.db.run('DELETE FROM state_definitions WHERE id = ?', [id])
  }
}
