// client/src/core/hooks/useStudioQueries.ts — Centralized TanStack Query hooks (eliminates duplicate query/map transforms).

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { reconcileRuntimeAssetsResult, type Capabilities } from '../../../../shared'
import type { RuntimeMediaSource } from '../../ui/media/media-source'
import { api, studioKeys } from '../api'

export function useStudioOverview() {
  return useQuery({
    queryKey: studioKeys.all,
    queryFn: () => api.getStudio({}),
  })
}

export function useRuntimeMediaMap(capabilities?: Capabilities | null) {
  const query = useQuery({
    queryKey: studioKeys.runtimeAssets,
    queryFn: () => api.getRuntimeAssets({}),
    retry: false,
    staleTime: 5 * 60 * 1000,
  })

  const reconciled = useMemo(
    () => reconcileRuntimeAssetsResult(query.data, capabilities),
    [capabilities, query.data],
  )

  const map = useMemo(() => {
    const out = new Map<string, RuntimeMediaSource>()
    for (const item of reconciled.items) {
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
  }, [reconciled])

  return {
    query,
    reconciled,
    runtimeMap: map,
    runtimeCount: reconciled.stateItems.length,
    runtimeBase: map.get('base') ?? null,
    liveIdle: map.get('idle') ?? null,
  }
}

export function useProfileDetail(profileId: string | null) {
  return useQuery({
    queryKey: profileId ? studioKeys.profile(profileId) : studioKeys.profileNone,
    queryFn: () => api.getProfileDetail({ id: profileId! }),
    enabled: Boolean(profileId),
    staleTime: 30_000,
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

export function usePrefetchProfileDetail() {
  const qc = useQueryClient()
  return useCallback(
    (profileId: string | null | undefined) => {
      if (!profileId) return
      void qc.prefetchQuery({
        queryKey: studioKeys.profile(profileId),
        queryFn: () => api.getProfileDetail({ id: profileId }),
        staleTime: 30_000,
      })
    },
    [qc],
  )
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
