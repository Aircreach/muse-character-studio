// server/src/http.ts — Local development backend entrypoint (Bun).

import type { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { ActionContext } from './actions'
import { createLocalMuseProvider } from './adapters/muse'
import { createStudioContainer } from './core/container'
import { initDb, openDb } from './infrastructure/sqlite/database'
import { createBunServer } from './transport/server'

export const PROJECT_ROOT = resolve(import.meta.dir, '../..')
export const DATA_DIR = join(PROJECT_ROOT, 'server/data')
export const DB_PATH = join(DATA_DIR, 'studio.db')
export const ASSETS_DIR = join(DATA_DIR, 'assets')
export const RUNTIME_MEDIA_DIR = join(DATA_DIR, 'runtime-media')
export const PORT = Number(process.env.MCS_PORT ?? 8787)

export function createContext(): ActionContext {
  mkdirSync(ASSETS_DIR, { recursive: true })
  const db: Database = openDb(DB_PATH)
  initDb(db)
  const muse = createLocalMuseProvider(PROJECT_ROOT)
  const container = createStudioContainer({
    db,
    projectRoot: PROJECT_ROOT,
    assetsDir: ASSETS_DIR,
    muse,
  })
  return { db, projectRoot: PROJECT_ROOT, assetsDir: ASSETS_DIR, muse, container }
}

export function createServer(ctx: ActionContext) {
  return createBunServer(ctx, {
    port: PORT,
    dbPath: DB_PATH,
    runtimeMediaDir: RUNTIME_MEDIA_DIR,
  })
}

if (import.meta.main) {
  const ctx = createContext()
  const server = createServer(ctx)
  console.log(`[muse-character-studio] 本地后端已启动 http://localhost:${server.port}`)
  console.log(`[muse-character-studio] 数据库 ${DB_PATH}`)
  console.log(`[muse-character-studio] 素材目录 ${ASSETS_DIR}`)
  console.log('[muse-character-studio] 健康检查 GET /health；动作 POST /actions { action, input }')
}
