// client/src/core/api/client.ts — [Strategy / Adapter Pattern]
// Pluggable ActionTransport (default HTTP fetch with File/Blob -> base64 encoding)
// wrapped by a strongly-typed Proxy ActionClient.

import type { ActionFn, Actions } from '../../../../shared'

export interface ActionTransport {
  invoke(action: string, input: unknown): Promise<unknown>
}

/** Encodes File/Blob entries into `{ dataBase64, mimeType }` before JSON serialization. */
export async function encodeFilesForTransport(value: unknown): Promise<unknown> {
  if (value instanceof Blob) {
    const bytes = new Uint8Array(await value.arrayBuffer())
    let binary = ''
    const CHUNK = 0x8000
    for (let i = 0; i < bytes.length; i += CHUNK) {
      binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
    }
    return { dataBase64: btoa(binary), mimeType: value.type }
  }
  if (Array.isArray(value)) return Promise.all(value.map((v) => encodeFilesForTransport(v)))
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
      if (key === 'file' && v instanceof Blob) {
        const encoded = (await encodeFilesForTransport(v)) as { dataBase64: string; mimeType: string }
        out.dataBase64 = encoded.dataBase64
        out.mimeType = encoded.mimeType
      } else {
        out[key] = await encodeFilesForTransport(v)
      }
    }
    return out
  }
  return value
}

export class HttpActionTransport implements ActionTransport {
  constructor(private readonly endpoint = './actions') {}

  async invoke(action: string, input: unknown): Promise<unknown> {
    const encoded = await encodeFilesForTransport(input ?? {})
    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, input: encoded }),
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`Action ${action} failed (${res.status}): ${text.slice(0, 400)}`)
    }
    const data = (await res.json()) as { result?: unknown; error?: string }
    if (data.error) throw new Error(data.error)
    return data.result
  }
}

export function createActionClient<T extends Record<string, ActionFn<never, unknown>>>(
  transport: ActionTransport = new HttpActionTransport(),
): { [K in keyof T]: T[K] } {
  const handler = {
    get(_target: unknown, action: string) {
      return (input: unknown) => transport.invoke(action, input)
    },
  }
  return new Proxy({}, handler) as { [K in keyof T]: T[K] }
}

export const api = createActionClient<Actions>()
