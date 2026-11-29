import { useMutation, useQueryClient } from '@tanstack/react-query'
import { lazy, memo, Suspense, useCallback, useEffect } from 'react'
import type { StudioOverview } from '../../shared'
import { api, studioKeys } from './core/api'
import { useRuntimeMediaMap, useStudioOverview } from './core/hooks/useStudioQueries'
import { pushNotice } from './core/store/notices.store'
import { studioUiActions, useStudioUiSelector, useStudioView } from './core/store/studio-ui.store'
import { getErrorMessage } from './core/utils/format'
import { ExhibitionHome } from './features/exhibition'
import type { ProfileFormValues } from './features/library'
import { Shell } from './features/shell'
import { ArchiveSkeleton, SystemPageSkeleton, WorkspaceSkeleton } from './ui'

const loadLibraryModule = () => import('./features/library/LibraryView')
const loadWorkspaceModule = () => import('./features/workspace/Workspace')
const loadSystemModule = () => import('./features/system/SystemView')
const loadProfileFormModule = () => import('./features/library/ProfileFormModal')

const LazyLibraryView = lazy(() => loadLibraryModule().then((m) => ({ default: m.LibraryView })))
const LazyWorkspace = lazy(() => loadWorkspaceModule().then((m) => ({ default: m.Workspace })))
const LazySystemView = lazy(() => loadSystemModule().then((m) => ({ default: m.SystemView })))
const LazyProfileFormModal = lazy(() => loadProfileFormModule().then((m) => ({ default: m.ProfileFormModal })))

const EMPTY_PROFILES: never[] = []

const CreateProfileModalHost = memo(function CreateProfileModalHost() {
  const qc = useQueryClient()
  const open = useStudioUiSelector((s) => s.createOpen)

  const createProfile = useMutation({
    mutationFn: (input: ProfileFormValues) => api.createProfile(input),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: studioKeys.all })
      studioUiActions.setCreateOpen(false)
      pushNotice('已创建新角色卡')
      studioUiActions.navigate({ kind: 'workspace', id: created.profile.id })
    },
    onError: (error) => pushNotice(`创建失败：${getErrorMessage(error)}`),
  })

  if (!open) return null

  return (
    <Suspense fallback={null}>
      <LazyProfileFormModal
        mode="create"
        busy={createProfile.isPending}
        onClose={() => studioUiActions.setCreateOpen(false)}
        onSubmit={(values) => createProfile.mutate(values)}
      />
    </Suspense>
  )
})

export default function App() {
  const qc = useQueryClient()
  const view = useStudioView()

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

  // Idle prefetch secondary view bundles after first paint so route transitions are instant
  useEffect(() => {
    const prefetchAll = () => {
      void loadLibraryModule()
      void loadWorkspaceModule()
      void loadSystemModule()
    }
    if (typeof window === 'undefined') return
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(prefetchAll, { timeout: 1800 })
      return () => win.cancelIdleCallback?.(id)
    }
    const t = window.setTimeout(prefetchAll, 1200)
    return () => window.clearTimeout(t)
  }, [])

  const allProfiles = studio.data?.profiles ?? EMPTY_PROFILES
  const activeProfileId = studio.data?.activeProfileId ?? null
  const connection = studio.isError ? 'error' : studio.data ? 'ready' : 'loading'
  const busy = studio.isFetching || runtimeAssets.isFetching

  const handleOpenWorkspace = useCallback((id: string) => {
    studioUiActions.navigate({ kind: 'workspace', id })
  }, [])

  const handleOpenLibrary = useCallback(() => {
    studioUiActions.navigate({ kind: 'library' })
  }, [])

  const handleOpenCreate = useCallback(() => {
    void loadProfileFormModule()
    studioUiActions.setCreateOpen(true)
  }, [])

  const handleOpenPrefs = useCallback(() => {
    studioUiActions.setPrefsOpen(true)
  }, [])

  const handlePrefetchView = useCallback((kind: 'home' | 'library' | 'system') => {
    if (kind === 'library') void loadLibraryModule()
    else if (kind === 'system') void loadSystemModule()
  }, [])

  const handleToggleFavorite = useCallback(
    async (id: string) => {
      const previous = qc.getQueryData<StudioOverview>(studioKeys.all)
      // Optimistic toggle for 0ms perceived latency
      if (previous) {
        qc.setQueryData<StudioOverview>(studioKeys.all, {
          ...previous,
          profiles: previous.profiles.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)),
        })
      }
      try {
        await api.toggleFavorite({ id })
        void qc.invalidateQueries({ queryKey: studioKeys.all })
      } catch (error) {
        if (previous) qc.setQueryData(studioKeys.all, previous)
        pushNotice(`收藏失败：${getErrorMessage(error)}`)
      }
    },
    [qc],
  )

  const handleRestore = useCallback(
    async (id: string) => {
      try {
        await api.restoreProfile({ id })
        qc.invalidateQueries({ queryKey: studioKeys.all })
        pushNotice('已恢复角色卡')
      } catch (error) {
        pushNotice(`恢复失败：${getErrorMessage(error)}`)
      }
    },
    [qc],
  )

  return (
    <Shell
      view={view}
      profiles={allProfiles}
      activeProfileId={activeProfileId}
      connection={connection}
      busy={busy}
      onNavigate={studioUiActions.navigate}
      onOpenCreate={handleOpenCreate}
      onToggleFavorite={handleToggleFavorite}
      onPrefetchView={handlePrefetchView}
    >
      {view.kind === 'home' ? (
        <ExhibitionHome
          profiles={allProfiles}
          activeProfileId={activeProfileId}
          capabilities={studioCapabilities}
          runtimeMap={runtimeMap}
          loading={studio.isLoading}
          error={studio.isError}
          onOpenWorkspace={handleOpenWorkspace}
          onOpenLibrary={handleOpenLibrary}
          onOpenCreate={handleOpenCreate}
        />
      ) : view.kind === 'workspace' ? (
        <Suspense fallback={<WorkspaceSkeleton />}>
          <LazyWorkspace
            profileId={view.id}
            previewProfile={allProfiles.find((p) => p.id === view.id) ?? null}
            previewIsActive={view.id === activeProfileId}
            capabilities={studioCapabilities}
            onBack={handleOpenLibrary}
            onOpenProfile={handleOpenWorkspace}
            onToast={pushNotice}
          />
        </Suspense>
      ) : view.kind === 'system' ? (
        <Suspense fallback={<SystemPageSkeleton />}>
          <LazySystemView
            studioCapabilities={studioCapabilities}
            runtimeAssets={runtimeAssets.data ?? null}
            runtimeBase={runtimeBase}
            onOpenPrefs={handleOpenPrefs}
          />
        </Suspense>
      ) : (
        <Suspense fallback={<ArchiveSkeleton />}>
          <LazyLibraryView
            allProfiles={allProfiles}
            activeProfileId={activeProfileId}
            runtimeMap={runtimeMap}
            loading={studio.isLoading}
            error={studio.isError}
            onOpen={handleOpenWorkspace}
            onToggleFavorite={handleToggleFavorite}
            onRestore={handleRestore}
            onOpenCreate={handleOpenCreate}
          />
        </Suspense>
      )}

      <CreateProfileModalHost />
    </Shell>
  )
}
