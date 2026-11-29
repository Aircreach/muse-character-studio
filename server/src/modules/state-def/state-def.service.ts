// server/src/modules/state-def/state-def.service.ts — Built-in, capability-backed & custom state definitions management.

import {
  getDeclaredRuntimeStates,
  getDeclaredStateKeys,
  type StateDefinition,
} from '../../../../shared'
import type { MuseRuntimeProvider } from '../../adapters/muse'
import { uuidv7 } from '../../core/crypto'
import { ConflictError, NotFoundError } from '../../core/errors'
import type { StudioRepositories } from '../../domain/ports/repositories'
import { SEED_STATE_DEFS } from '../../infrastructure/sqlite/seed'

export class StateDefService {
  constructor(
    private readonly repos: StudioRepositories,
    private readonly getMuse: () => MuseRuntimeProvider,
  ) {}

  requireByKey(stateKey: string): StateDefinition {
    const def = this.repos.stateDefs.findByKey(stateKey)
    if (!def) throw new NotFoundError(`状态定义不存在：${stateKey}`)
    return def
  }

  /**
   * Resolves a state definition by key, idempotently materializing a DB row if the stateKey is
   * declared in current Capabilities.runtimeStates (e.g. after capability matrix expansion 5 -> 10).
   */
  ensureUsableByKey(stateKey: string): StateDefinition {
    const existing = this.repos.stateDefs.findByKey(stateKey)
    if (existing) return existing

    const caps = this.getMuse().getCapabilities()
    const declared = getDeclaredRuntimeStates(caps).find((s) => s.stateKey === stateKey)
    if (!declared) {
      throw new NotFoundError(`状态定义不存在：${stateKey}`)
    }

    this.repos.stateDefs.createIgnoreDuplicate({
      id: uuidv7(),
      stateKey: declared.stateKey,
      name: declared.name || declared.stateKey,
      description: `${declared.kind || 'Muse 运行时状态'}（由能力矩阵动态声明）。`,
      required: false,
      configurable: Boolean(caps.independentStateAssets),
      runtimeStateKey: declared.stateKey,
      sortOrder: this.repos.stateDefs.maxSortOrder() + 1,
    })

    return this.requireByKey(stateKey)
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
    const activeKeys = new Set(getDeclaredStateKeys(this.getMuse().getCapabilities()))
    if (
      activeKeys.has(existing.stateKey) ||
      (existing.runtimeStateKey != null && activeKeys.has(existing.runtimeStateKey))
    ) {
      throw new ConflictError(
        `deleteStateDefinition：${existing.stateKey} 是当前能力矩阵声明的活跃运行时状态，不可删除`,
      )
    }
    this.repos.uow.transaction(() => {
      this.repos.slots.deleteLinksByStateKey(existing.stateKey)
      this.repos.stateDefs.deleteById(id)
    })
    return { deleted: true }
  }
}
