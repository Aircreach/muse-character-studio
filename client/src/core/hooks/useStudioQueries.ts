// client/src/core/hooks/useStudioQueries.ts — Centralized TanStack Query hooks (eliminates duplicate query/map transforms).

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import type { RuntimeMediaSource } from '../../ui/media/media-source'
import { api, studioKeys } from '../api'

export function useStudioOverview() {
  return useQuery({
    queryKey: studioKeys.all,
    queryFn: () => api.getStudio({}),
  })
}

export function useRuntimeMediaMap() {
  const query = useQuery({
    queryKey: studioKeys.runtimeAssets,
    queryFn: () => api.getRuntimeAssets({}),
    retry: false,
    staleTime: 5 * 60 * 1000,
  })

  const map = useMemo(() => {
    const out = new Map<string, RuntimeMediaSource>()
    for (const item of query.data?.items ?? []) {
      out.set(item.stateKey, {
        kind: item.kind,
        url: item.url,
        posterUrl: item.posterUrl,
        darkUrl: item.darkUrl,
        label: item.label,
        alt: item.stateKey,
      })
    }
    return out
  }, [query.data])

  return {
    query,
    runtimeMap: map,
    runtimeCount: query.data?.items.length ?? 0,
    runtimeBase: map.get('base') ?? null,
    liveIdle: map.get('idle') ?? null,
  }
}

export function useProfileDetail(profileId: string | null) {
  return useQuery({
    queryKey: profileId ? studioKeys.profile(profileId) : studioKeys.profileNone,
    queryFn: () => api.getProfileDetail({ id: profileId! }),
    enabled: Boolean(profileId),
  })
}

export function useCapabilitiesQuery() {
  return useQuery({
    queryKey: studioKeys.capabilities,
    queryFn: () => api.getCapabilities({}),
    retry: false,
    staleTime: 5 * 60 * 1000,
  })
}

export function useInvalidateStudio(profileId?: string) {
  const qc = useQueryClient()
  return useCallback(() => {
    if (profileId) {
      qc.invalidateQueries({ queryKey: studioKeys.profile(profileId) })
    }
    qc.invalidateQueries({ queryKey: studioKeys.all })
  }, [profileId, qc])
}
