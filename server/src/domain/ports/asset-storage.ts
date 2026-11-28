// server/src/domain/ports/asset-storage.ts — [Adapter / Port Pattern]
// Abstracts binary asset persistence (local filesystem today; S3/R2/in-memory tomorrow).

export interface AssetStoragePort {
  put(profileId: string, assetId: string, format: string, bytes: Uint8Array): string
  read(profileId: string, assetId: string, format: string): Uint8Array | null
  exists(profileId: string, assetId: string, format: string): boolean
  delete(profileId: string, assetId: string, format: string): void
}
