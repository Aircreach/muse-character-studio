import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import type { View } from '../../shared'
import { api, studioKeys } from './core/api'
import { useRuntimeMediaMap, useStudioOverview } from './core/hooks/useStudioQueries'
import { useNotices } from './core/store/notices.store'
import { getErrorMessage } from './core/utils/format'
import { ExhibitionHome } from './features/exhibition'
import { LibraryView, ProfileFormModal, type ProfileFormValues } from './features/library'
import { Shell } from './features/shell'
import { SystemView } from './features/system'
import { Workspace } from './features/workspace'

export default function App() {
  const qc = useQueryClient()
  const { push } = useNotices()
  const [view, setView] = useState<View>({ kind: 'home' })
  const [query, setQuery] = useState('')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [prefsOpen, setPrefsOpen] = useState(false)

  const studio = useStudioOverview()
  const studioCapabilities = studio.data?.capabilities ?? null
  const { query: runtimeAssets, runtimeMap, runtimeBase } = useRuntimeMediaMap(studioCapabilities)

  const seed = useMutation({
    mutationFn: () => api.seedStudio({}),
    onSuccess: () => qc.invalidateQueries({ queryKey: studioKeys.all }),
  })

  useEffect(() => {
    if (studio.data && studio.data.profiles.length === 0) seed.mutate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studio.data?.profiles.length])

  const allProfiles = studio.data?.profiles ?? []
  const filteredProfiles = useMemo(() => {
    return allProfiles.filter((profile) => {
      if (onlyFavorites && !profile.favorite) return false
      if (!query.trim()) return true
      const q = query.trim().toLowerCase()
      return (
        profile.name.toLowerCase().includes(q) ||
        (profile.subtitle ?? '').toLowerCase().includes(q) ||
        (profile.description ?? '').toLowerCase().includes(q)
      )
    })
  }, [allProfiles, onlyFavorites, query])

  const createProfile = useMutation({
    mutationFn: (input: ProfileFormValues) => api.createProfile(input),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: studioKeys.all })
      setCreateOpen(false)
      push('已创建新角色卡')
      setView({ kind: 'workspace', id: created.profile.id })
    },
    onError: (error) => push(`创建失败：${getErrorMessage(error)}`),
  })

  const connection = studio.isError ? 'error' : studio.data ? 'ready' : 'loading'
  const busy = studio.isFetching || runtimeAssets.isFetching

  return (
    <Shell
      view={view}
      profiles={allProfiles}
      activeProfileId={studio.data?.activeProfileId ?? null}
      connection={connection}
      busy={busy}
      prefsOpen={prefsOpen}
      setPrefsOpen={setPrefsOpen}
      onNavigate={setView}
    >
      {view.kind === 'home' ? (
        <ExhibitionHome
          profiles={allProfiles}
          activeProfileId={studio.data?.activeProfileId ?? null}
          capabilities={studioCapabilities}
          runtimeMap={runtimeMap}
          loading={studio.isLoading}
          error={studio.isError}
          onOpenWorkspace={(id) => setView({ kind: 'workspace', id })}
          onOpenLibrary={() => setView({ kind: 'library' })}
          onOpenCreate={() => setCreateOpen(true)}
        />
      ) : view.kind === 'workspace' ? (
        <Workspace
          profileId={view.id}
          capabilities={studioCapabilities}
          onBack={() => setView({ kind: 'library' })}
          onOpenProfile={(id) => setView({ kind: 'workspace', id })}
          onToast={push}
        />
      ) : view.kind === 'system' ? (
        <SystemView
          studioCapabilities={studioCapabilities}
          runtimeAssets={runtimeAssets.data ?? null}
          runtimeBase={runtimeBase}
          onOpenPrefs={() => setPrefsOpen(true)}
        />
      ) : (
        <LibraryView
          allProfiles={allProfiles}
          profiles={filteredProfiles}
          activeProfileId={studio.data?.activeProfileId ?? null}
          runtimeMap={runtimeMap}
          loading={studio.isLoading}
          error={studio.isError}
          filtered={query.trim().length > 0 || onlyFavorites}
          query={query}
          onlyFavorites={onlyFavorites}
          setQuery={setQuery}
          setOnlyFavorites={setOnlyFavorites}
          onOpen={(id) => setView({ kind: 'workspace', id })}
          onToggleFavorite={async (id) => {
            try {
              await api.toggleFavorite({ id })
              qc.invalidateQueries({ queryKey: studioKeys.all })
            } catch (error) {
              push(`收藏失败：${getErrorMessage(error)}`)
            }
          }}
          onRestore={async (id) => {
            try {
              await api.restoreProfile({ id })
              qc.invalidateQueries({ queryKey: studioKeys.all })
              push('已恢复角色卡')
            } catch (error) {
              push(`恢复失败：${getErrorMessage(error)}`)
            }
          }}
          onOpenCreate={() => setCreateOpen(true)}
        />
      )}

      {createOpen ? (
        <ProfileFormModal
          mode="create"
          busy={createProfile.isPending}
          onClose={() => setCreateOpen(false)}
          onSubmit={(values) => createProfile.mutate(values)}
        />
      ) : null}
    </Shell>
  )
}
