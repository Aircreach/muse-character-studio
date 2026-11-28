// server/src/seed.ts — Compatibility barrel forwarding to infrastructure/sqlite/seed.ts.

export {
  SEED_CREATED_AT,
  SEED_PROFILES,
  SEED_STATE_DEFS,
  insertSeedData,
  type SeedProfile,
  type SeedStateDef,
} from './infrastructure/sqlite/seed'
