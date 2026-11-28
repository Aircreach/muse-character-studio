// client/src/core/api/query-keys.ts — Centralized TanStack Query key factory.

export const studioKeys = {
  all: ['studio'] as const,
  profile: (id: string) => ['profile', id] as const,
  profileNone: ['profile', 'none'] as const,
  runtimeAssets: ['runtime-assets'] as const,
  capabilities: ['capabilities'] as const,
}

export const STUDIO_KEY = studioKeys.all
export const profileKey = studioKeys.profile
