// server/src/modules/state-def/state-def.service.ts — Built-in & custom state definitions management.

import type { StateDefinition } from '../../../../shared'
import { uuidv7 } from '../../core/crypto'
import { ConflictError, NotFoundError } from '../../core/errors'
import type { StudioRepositories } from '../../domain/ports/repositories'
import { SEED_STATE_DEFS } from '../../infrastructure/sqlite/seed'

export class StateDefService {
  constructor(private readonly repos: StudioRepositories) {}

  requireByKey(stateKey: string): StateDefinition {
    const def = this.repos.stateDefs.findByKey(stateKey)
    if (!def) throw new NotFoundError(`状态定义不存在：${stateKey}`)
    return def
  }

  add(input: { stateKey: string; name: string; description: string }): StateDefinition {
    if (this.repos.stateDefs.findByKey(input.stateKey)) {
      throw new ConflictError(`addStateDefinition：stateKey 已存在：${input.stateKey}`)
    }
    const id = uuidv7()
    const def: StateDefinition = {
      id,
      stateKey: input.stateKey,
      name: input.name,
      description: input.description,
      required: false,
      configurable: false,
      runtimeStateKey: null,
      sortOrder: this.repos.stateDefs.maxSortOrder() + 1,
    }
    this.repos.stateDefs.create(def)
    return this.repos.stateDefs.findById(id)!
  }

  update(input: { id: string; name: string; description: string; required: boolean; sortOrder: number }): StateDefinition {
    const existing = this.repos.stateDefs.findById(input.id)
    if (!existing) throw new NotFoundError(`状态定义不存在：${input.id}`)
    this.repos.stateDefs.update(input.id, {
      name: input.name,
      description: input.description,
      required: input.required,
      sortOrder: input.sortOrder,
    })
    return this.repos.stateDefs.findById(input.id)!
  }

  delete(id: string): { deleted: boolean } {
    const existing = this.repos.stateDefs.findById(id)
    if (!existing) throw new NotFoundError(`状态定义不存在：${id}`)
    if (existing.stateKey === 'base') {
      throw new ConflictError('deleteStateDefinition：基础形象（base）不可删除')
    }
    if (SEED_STATE_DEFS.some((d) => d.stateKey === existing.stateKey)) {
      throw new ConflictError(
        `deleteStateDefinition：${existing.stateKey} 是内置状态定义，只能删除后加的自定义状态定义`,
      )
    }
    this.repos.uow.transaction(() => {
      this.repos.slots.deleteLinksByStateKey(existing.stateKey)
      this.repos.stateDefs.deleteById(id)
    })
    return { deleted: true }
  }
}
