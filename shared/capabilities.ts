// shared/capabilities.ts — Pure domain projection & reconciliation utilities driven by Capabilities.
//
// Core invariant:
// - Runtime Capabilities describe what the connected Muse runtime supports RIGHT NOW (mutable across
//   versions/providers, e.g. shrinking 10 states -> 5, expanding 5 -> 10, or switching mode).
// - Studio SQLite records (state_definitions, state_links, assets, activations) are durable user data
//   and must NEVER be destructively deleted when Capabilities change.
// - Projection & reconciliation bridge the two losslessly for both server services and client UI.

import type {
  Capabilities,
  EffectiveStateKind,
  RuntimeAssetsResult,
  RuntimeMediaItem,
  RuntimeStateInfo,
  StateDefinition,
} from './types'

export type CapabilitySeedInput<T extends Capabilities = Capabilities> = Omit<
  T,
  'availableStates' | 'runtimeStates'
> & {
  runtimeStates: RuntimeStateInfo[]
}

/**
 * Builds a Capabilities object with `availableStates` strictly derived from `runtimeStates`
 * so editing or spreading a Capabilities object can never let the two arrays drift out of sync.
 */
export function buildCapabilities<T extends Capabilities>(input: CapabilitySeedInput<T>): T {
  const seen = new Set<string>()
  const normalizedStates: RuntimeStateInfo[] = []
  for (const state of input.runtimeStates) {
    if (!state.stateKey || seen.has(state.stateKey)) continue
    seen.add(state.stateKey)
    normalizedStates.push(state)
  }

  return {
    ...input,
    runtimeStates: normalizedStates,
    availableStates: normalizedStates.map((s) => s.stateKey),
  } as T
}

/** Returns the deduplicated ordered list of active runtime state keys declared by Capabilities. */
export function getDeclaredStateKeys(capabilities: Capabilities | null | undefined): string[] {
  if (!capabilities) return []
  if (Array.isArray(capabilities.availableStates)) {
    return Array.from(new Set(capabilities.availableStates.filter(Boolean)))
  }
  return Array.from(new Set((capabilities.runtimeStates ?? []).map((s) => s.stateKey).filter(Boolean)))
}

/**
 * Returns structured RuntimeStateInfo descriptors for every active runtime state declared
 * in `capabilities.availableStates`, preserving declared order and enriching from `runtimeStates`.
 */
export function getDeclaredRuntimeStates(capabilities: Capabilities | null | undefined): RuntimeStateInfo[] {
  if (!capabilities) return []
  const metaByKey = new Map<string, RuntimeStateInfo>()
  for (const state of capabilities.runtimeStates ?? []) {
    if (state.stateKey && !metaByKey.has(state.stateKey)) {
      metaByKey.set(state.stateKey, state)
    }
  }
  return getDeclaredStateKeys(capabilities).map((stateKey) => {
    const meta = metaByKey.get(stateKey)
    return (
      meta ?? {
        stateKey,
        name: stateKey,
        kind: '运行时状态',
      }
    )
  })
}

export function isStateEffectiveConfigurable(def: StateDefinition): boolean {
  if (typeof def.effectiveConfigurable === 'boolean') return def.effectiveConfigurable
  return def.stateKey === 'base' || Boolean(def.configurable)
}

export function getEffectiveStateKind(def: StateDefinition): EffectiveStateKind {
  if (def.effectiveKind) return def.effectiveKind
  if (def.stateKey === 'base') return 'base'
  if (def.runtimeStateKey) return 'runtime_active'
  return 'studio_concept'
}

/**
 * Projects persisted SQLite `state_definitions` against live `Capabilities`:
 * - `base`: always `effectiveKind='base'`, `effectiveConfigurable=true`
 * - `runtime_active`: matches `capabilities.availableStates`; `effectiveConfigurable=capabilities.independentStateAssets`
 * - `runtime_retired`: previously bound to a `runtimeStateKey` that is no longer in `capabilities.availableStates`
 *   (e.g. capability shrunk 10 -> 5); data is preserved losslessly and marked retired.
 * - `studio_concept`: studio-only / custom states (`runtimeStateKey === null`).
 * - Any newly declared capability state without a DB row is synthesized as a `capabilityBacked` `runtime_active` entry.
 */
export function projectStateDefinitions(
  dbDefs: readonly StateDefinition[],
  capabilities: Capabilities | null | undefined,
): StateDefinition[] {
  if (!capabilities) {
    return dbDefs.map((def) => {
      const isBase = def.stateKey === 'base'
      const effectiveKind: EffectiveStateKind = isBase
        ? 'base'
        : def.runtimeStateKey
          ? 'runtime_active'
          : 'studio_concept'
      return {
        ...def,
        effectiveKind,
        effectiveConfigurable: isBase || Boolean(def.configurable),
        capabilityBacked: false,
      }
    })
  }

  const declaredStates = getDeclaredRuntimeStates(capabilities)
  const declaredKeySet = new Set(declaredStates.map((s) => s.stateKey))
  const allowIndependent = Boolean(capabilities.independentStateAssets)
  const coveredRuntimeKeys = new Set<string>()

  const projected: StateDefinition[] = dbDefs.map((def) => {
    if (def.stateKey === 'base') {
      return {
        ...def,
        effectiveKind: 'base',
        effectiveConfigurable: true,
        capabilityBacked: false,
      }
    }

    if (def.runtimeStateKey && declaredKeySet.has(def.runtimeStateKey)) {
      coveredRuntimeKeys.add(def.runtimeStateKey)
      return {
        ...def,
        effectiveKind: 'runtime_active',
        effectiveConfigurable: allowIndependent,
        capabilityBacked: false,
      }
    }

    // If a previously studio-only stateKey is now declared by the runtime capability matrix, promote it cleanly.
    if (!def.runtimeStateKey && declaredKeySet.has(def.stateKey)) {
      coveredRuntimeKeys.add(def.stateKey)
      return {
        ...def,
        runtimeStateKey: def.stateKey,
        effectiveKind: 'runtime_active',
        effectiveConfigurable: allowIndependent,
        capabilityBacked: false,
      }
    }

    if (def.runtimeStateKey) {
      return {
        ...def,
        effectiveKind: 'runtime_retired',
        effectiveConfigurable: false,
        capabilityBacked: false,
      }
    }

    return {
      ...def,
      effectiveKind: 'studio_concept',
      effectiveConfigurable: false,
      capabilityBacked: false,
    }
  })

  // Synthesize active runtime states declared in Capabilities that do not yet have a DB row.
  let nextSortOrder = dbDefs.reduce((max, d) => Math.max(max, d.sortOrder), -1)
  for (const rs of declaredStates) {
    if (rs.stateKey === 'base' || coveredRuntimeKeys.has(rs.stateKey)) continue
    nextSortOrder += 1
    projected.push({
      id: `capability:${rs.stateKey}`,
      stateKey: rs.stateKey,
      name: rs.name || rs.stateKey,
      description: `${rs.kind || 'Muse 运行时状态'}（由当前能力矩阵动态声明）。`,
      required: false,
      configurable: allowIndependent,
      runtimeStateKey: rs.stateKey,
      sortOrder: nextSortOrder,
      effectiveKind: 'runtime_active',
      effectiveConfigurable: allowIndependent,
      capabilityBacked: true,
    })
  }

  return projected
}

export interface GroupedStateDefs {
  base: StateDefinition[]
  runtime: StateDefinition[]
  retired: StateDefinition[]
  concept: StateDefinition[]
  extension: StateDefinition[]
  all: StateDefinition[]
}

export function groupStateDefinitions(defs: readonly StateDefinition[]): GroupedStateDefs {
  const base: StateDefinition[] = []
  const runtime: StateDefinition[] = []
  const retired: StateDefinition[] = []
  const concept: StateDefinition[] = []

  for (const def of defs) {
    const kind = getEffectiveStateKind(def)
    if (kind === 'base') base.push(def)
    else if (kind === 'runtime_active') runtime.push(def)
    else if (kind === 'runtime_retired') retired.push(def)
    else concept.push(def)
  }

  const extension = [...retired, ...concept]
  return {
    base,
    runtime,
    retired,
    concept,
    extension,
    all: [...base, ...runtime, ...extension],
  }
}

export interface ReconciledRuntimeMedia {
  baseItem: RuntimeMediaItem | null
  stateItems: RuntimeMediaItem[]
  unmatchedItems: RuntimeMediaItem[]
  matchedStates: string[]
  missingStates: string[]
  /** Backward-compatible list containing base (if present) followed by capability-matched state items. */
  items: RuntimeMediaItem[]
}

/**
 * Reconciles raw discovered runtime media items against current `Capabilities`:
 * - Separates `base` from dynamic runtime state items.
 * - Matches and orders `stateItems` strictly according to `capabilities.availableStates`.
 * - Flags `missingStates` (declared but absent on disk) and `unmatchedItems` (on disk but undeclared).
 */
export function reconcileRuntimeMedia(
  rawItems: readonly RuntimeMediaItem[],
  capabilities: Capabilities | null | undefined,
): ReconciledRuntimeMedia {
  const baseItem = rawItems.find((item) => item.stateKey === 'base') ?? null
  const nonBaseItems = rawItems.filter((item) => item.stateKey !== 'base')

  if (!capabilities) {
    const stateItems = [...nonBaseItems]
    return {
      baseItem,
      stateItems,
      unmatchedItems: [],
      matchedStates: stateItems.map((i) => i.stateKey),
      missingStates: [],
      items: [...(baseItem ? [baseItem] : []), ...stateItems],
    }
  }

  const declaredKeys = getDeclaredStateKeys(capabilities)
  const declaredSet = new Set(declaredKeys)
  const byKey = new Map<string, RuntimeMediaItem>()
  for (const item of nonBaseItems) {
    if (!byKey.has(item.stateKey)) byKey.set(item.stateKey, item)
  }

  const stateItems: RuntimeMediaItem[] = []
  const matchedStates: string[] = []
  const missingStates: string[] = []

  for (const key of declaredKeys) {
    const hit = byKey.get(key)
    if (hit) {
      stateItems.push(hit)
      matchedStates.push(key)
    } else {
      missingStates.push(key)
    }
  }

  const unmatchedItems = nonBaseItems.filter((item) => !declaredSet.has(item.stateKey))

  return {
    baseItem,
    stateItems,
    unmatchedItems,
    matchedStates,
    missingStates,
    items: [...(baseItem ? [baseItem] : []), ...stateItems],
  }
}

/**
 * Reconciles an API `RuntimeAssetsResult` (supporting both new structured responses and legacy payloads
 * that only include `items`) against current `Capabilities`.
 */
export function reconcileRuntimeAssetsResult(
  result: RuntimeAssetsResult | null | undefined,
  capabilities: Capabilities | null | undefined,
): ReconciledRuntimeMedia {
  if (!result) {
    return reconcileRuntimeMedia([], capabilities)
  }

  const seen = new Set<string>()
  const combined: RuntimeMediaItem[] = []
  const pushUnique = (item: RuntimeMediaItem | null | undefined) => {
    if (!item || seen.has(item.stateKey)) return
    seen.add(item.stateKey)
    combined.push(item)
  }

  pushUnique(result.baseItem)
  for (const item of result.stateItems ?? []) pushUnique(item)
  for (const item of result.unmatchedItems ?? []) pushUnique(item)
  for (const item of result.items ?? []) pushUnique(item)

  return reconcileRuntimeMedia(combined, capabilities)
}
