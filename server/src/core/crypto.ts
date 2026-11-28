// server/src/core/crypto.ts — ID, timestamp, and cryptographic hashing utilities.

export function uuidv7(): string {
  return Bun.randomUUIDv7()
}

export function nowIso(): string {
  return new Date().toISOString()
}

export function sha256Hex(bytes: Uint8Array): string {
  return new Bun.CryptoHasher('sha256').update(bytes).digest('hex')
}

export function md5Hex(bytes: Uint8Array): string {
  return new Bun.CryptoHasher('md5').update(bytes).digest('hex')
}
