// server/src/infrastructure/storage/local-asset-storage.ts — Atomic filesystem storage adapter.

import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { uuidv7 } from '../../core/crypto'
import type { AssetStoragePort } from '../../domain/ports/asset-storage'

export class LocalAssetStorage implements AssetStoragePort {
  constructor(private readonly assetsDir: string) {}

  private resolveFile(profileId: string, assetId: string, format: string): string {
    return join(this.assetsDir, profileId, `${assetId}.${format}`)
  }

  put(profileId: string, assetId: string, format: string, bytes: Uint8Array): string {
    const dir = join(this.assetsDir, profileId)
    mkdirSync(dir, { recursive: true })
    const filePath = join(dir, `${assetId}.${format}`)
    const tmpPath = `${filePath}.tmp-${uuidv7()}`
    writeFileSync(tmpPath, bytes)
    renameSync(tmpPath, filePath)
    return `assets/${profileId}/${assetId}.${format}`
  }

  read(profileId: string, assetId: string, format: string): Uint8Array | null {
    const file = this.resolveFile(profileId, assetId, format)
    if (!existsSync(file)) return null
    return new Uint8Array(readFileSync(file))
  }

  exists(profileId: string, assetId: string, format: string): boolean {
    return existsSync(this.resolveFile(profileId, assetId, format))
  }

  delete(profileId: string, assetId: string, format: string): void {
    const file = this.resolveFile(profileId, assetId, format)
    try {
      if (existsSync(file)) rmSync(file)
    } catch {
      // Non-fatal: missing/locked file never blocks DB record cleanup (see BACKEND.md).
    }
  }
}
