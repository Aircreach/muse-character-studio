import { afterEach, describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ActionContext } from '../src/actions'
import { initDb, openDb } from '../src/infrastructure/sqlite/database'
import { createHttpRouter } from '../src/transport/server'

const ONE_PX_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

const tempDirs: string[] = []

function makeRouter() {
  const dir = mkdtempSync(join(tmpdir(), 'mcs-http-'))
  tempDirs.push(dir)
  const db = openDb(':memory:')
  initDb(db)
  const ctx: ActionContext = {
    db,
    projectRoot: dir,
    assetsDir: join(dir, 'assets'),
  }
  const router = createHttpRouter(ctx, { port: 8787, dbPath: ':memory:' })
  return { ctx, router }
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true })
  }
})

describe('HTTP Transport Layer', () => {
  test('GET /health returns service status and profile count', async () => {
    const { router } = makeRouter()
    const res = await router.handle(new Request('http://localhost:8787/health'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; museProvider: string; profiles: number }
    expect(body.ok).toBe(true)
    expect(body.museProvider).toBe('local')
    expect(body.profiles).toBe(0)
  })

  test('POST /actions handles valid calls, invalid JSON, missing action, and static asset retrieval', async () => {
    const { router } = makeRouter()

    const badJson = await router.handle(
      new Request('http://localhost:8787/actions', { method: 'POST', body: '{bad' }),
    )
    expect(badJson.status).toBe(400)

    const missingAction = await router.handle(
      new Request('http://localhost:8787/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: {} }),
      }),
    )
    expect(missingAction.status).toBe(400)

    const seedRes = await router.handle(
      new Request('http://localhost:8787/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'seedStudio', input: {} }),
      }),
    )
    const seeded = (await seedRes.json()) as { result: { profileIds: string[] } }
    const profileId = seeded.result.profileIds[0]!

    const uploadRes = await router.handle(
      new Request('http://localhost:8787/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'uploadAsset',
          input: { profileId, dataBase64: ONE_PX_PNG_BASE64, mimeType: 'image/png' },
        }),
      }),
    )
    const uploaded = (await uploadRes.json()) as { result: { asset: { url: string } } }

    const assetGet = await router.handle(new Request(`http://localhost:8787${uploaded.result.asset.url}`))
    expect(assetGet.status).toBe(200)
    expect(assetGet.headers.get('Content-Type')).toBe('image/png')

    // Path traversal blocked
    const traversal = await router.handle(new Request('http://localhost:8787/assets/../../package.json'))
    expect(traversal.status).toBe(404)

    // Unknown route returns 404
    const notFound = await router.handle(new Request('http://localhost:8787/unknown'))
    expect(notFound.status).toBe(404)
  })
})
