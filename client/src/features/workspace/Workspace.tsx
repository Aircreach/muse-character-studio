import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  MEDIA_ACCEPT_ATTR,
  SETTINGS_FIELDS,
  groupStateDefinitions,
  projectStateDefinitions,
  type Asset,
  type Capabilities,
  type CharacterProfile,
  type GroupedStateDefs,
} from '../../../../shared'
import { useScrollProgress } from '../../core/hooks/useScrollProgress'
import { useProfileDetail, useRuntimeMediaMap } from '../../core/hooks/useStudioQueries'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Notice,
  PreviewDialog,
  WorkspaceCanvasSkeleton,
  WorkspaceSkeleton,
  sourceFromAsset,
  sourceFromCoverUrl,
  type RuntimeMediaSource,
} from '../../ui'
import { ProfileFormModal } from '../library'
import { GalleryChapter, type GalleryMode } from './gallery'
import { GeneratePanel } from './generate'
import { MonographSpine, type WorkspaceTab } from './MonographSpine'
import { ProfileManageDrawer } from './ProfileManageDrawer'
import { ReferencesTab } from './references'
import { SettingsForm } from './settings'
import { useWorkspaceMutations } from './useWorkspaceMutations'

export const Workspace = memo(function Workspace({
  profileId,
  previewProfile = null,
  previewIsActive = false,
  capabilities,
  onBack,
  onOpenProfile,
  onToast,
}: {
  profileId: string
  previewProfile?: CharacterProfile | null
  previewIsActive?: boolean
  capabilities: Capabilities | null
  onBack: () => void
  onOpenProfile: (id: string) => void
  onToast: (msg: string) => void
}) {
  const [tab, setTab] = useState<WorkspaceTab>('gallery')
  const [tabSwitchSeq, setTabSwitchSeq] = useState(0)
  const [galleryMode, setGalleryMode] = useState<GalleryMode>('loupe')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [preview, setPreview] = useState<{ source: RuntimeMediaSource; label: string } | null>(null)
  const [confirm, setConfirm] = useState<{
    title: string
    body: string
    confirmLabel?: string
    onConfirm: () => void
  } | null>(null)
  const [activationNote, setActivationNote] = useState<string | null>(null)

  const fileRef = useRef<HTMLInputElement>(null)
  const fileMode = useRef<'add' | 'replace'>('add')
  const uploadTargetKey = useRef<string>('base')
  const canvasRef = useRef<HTMLDivElement>(null)
  const ringCircleRef = useRef<SVGCircleElement>(null)
  const ringTextRef = useRef<HTMLSpanElement>(null)

  const detail = useProfileDetail(profileId)
  const { runtimeMap, runtimeBase } = useRuntimeMediaMap(capabilities)

  const onDeactivated = useCallback(() => setActivationNote(null), [])
  const onProfileUpdated = useCallback(() => setEditOpen(false), [])
  const onDuplicated = useCallback(
    (newId: string) => {
      setDrawerOpen(false)
      onOpenProfile(newId)
    },
    [onOpenProfile],
  )

  const mutations = useWorkspaceMutations({
    profileId,
    onToast,
    onActivated: setActivationNote,
    onDeactivated,
    onProfileUpdated,
    onDuplicated,
    onArchivedOrDeleted: onBack,
  })

  useScrollProgress({
    canvasRef,
    circleRef: ringCircleRef,
    textRef: ringTextRef,
    deps: [tab, galleryMode, profileId],
  })

  useEffect(() => {
    canvasRef.current?.scrollTo({ top: 0, behavior: 'auto' })
  }, [tab, profileId])

  useEffect(() => {
    setTab('gallery')
    setTabSwitchSeq(0)
    setActivationNote(null)
    setEditOpen(false)
    setDrawerOpen(false)
  }, [profileId])

  const handleSelectTab = useCallback((nextTab: WorkspaceTab) => {
    setTab((prev) => {
      if (prev !== nextTab) setTabSwitchSeq((n) => n + 1)
      return nextTab
    })
  }, [])

  const d = detail.data

  const projectedDefs = useMemo(
    () => (d ? projectStateDefinitions(d.stateDefs, capabilities) : []),
    [capabilities, d],
  )

  const orderedDefs = useMemo<GroupedStateDefs>(
    () => groupStateDefinitions(projectedDefs),
    [projectedDefs],
  )

  const settingsFilledCount = useMemo(() => {
    if (!d?.settings) return 0
    return SETTINGS_FIELDS.filter((k) => String(d.settings?.[k] ?? '').trim().length > 0).length
  }, [d?.settings])

  const spinePortraitSource = useMemo<RuntimeMediaSource | null>(() => {
    if (d) {
      const baseSlot = d.slots.find((s) => s.stateKey === 'base')
      const baseSelectedAsset = baseSlot?.assets.find((a) => a.isSelected) ?? baseSlot?.assets[0]
      return baseSelectedAsset?.url
        ? sourceFromAsset(baseSelectedAsset)
        : sourceFromCoverUrl(d.profile.coverUrl ?? '/assets/runtime/base.webp', `${d.profile.name} 肖像`, runtimeBase)
    }
    if (previewProfile) {
      return sourceFromCoverUrl(
        previewProfile.coverUrl ?? '/assets/runtime/base.webp',
        `${previewProfile.name} 肖像`,
        runtimeBase,
      )
    }
    return null
  }, [d, previewProfile, runtimeBase])

  const tabMeta = useMemo<Record<WorkspaceTab, string>>(
    () => ({
      gallery: `${orderedDefs.all.length} 状态`,
      settings: `${settingsFilledCount}/${SETTINGS_FIELDS.length}`,
      generate: `${d?.candidates.length ?? 0} 候选`,
      references: `${d?.references.length ?? 0} 参考`,
    }),
    [d?.candidates.length, d?.references.length, orderedDefs.all.length, settingsFilledCount],
  )

  const triggerUpload = useCallback((stateKey: string, mode: 'add' | 'replace') => {
    uploadTargetKey.current = stateKey
    fileMode.current = mode
    fileRef.current?.click()
  }, [])

  const handleOpenEdit = useCallback(() => setEditOpen(true), [])
  const handleOpenDrawer = useCallback(() => setDrawerOpen(true), [])
  const handlePreview = useCallback((source: RuntimeMediaSource, label: string) => setPreview({ source, label }), [])
  const handleUploadAdd = useCallback((stateKey: string) => triggerUpload(stateKey, 'add'), [triggerUpload])
  const handleUploadReplace = useCallback((stateKey: string) => triggerUpload(stateKey, 'replace'), [triggerUpload])
  const handleGoGenerate = useCallback(() => setTab('generate'), [])
  const handleSelectAsset = useCallback(
    (stateKey: string, assetId: string) => {
      void mutations.selectAsset(stateKey, assetId)
    },
    [mutations],
  )
  const handleImportBase = useCallback(() => mutations.importBase.mutate(), [mutations.importBase])
  const handleActivate = useCallback(() => mutations.activate.mutate(), [mutations.activate])
  const handleDeactivate = useCallback(() => mutations.deactivate.mutate(), [mutations.deactivate])

  const handlePreviewPortrait = useCallback(() => {
    if (!spinePortraitSource || !d) return
    setPreview({
      source: spinePortraitSource,
      label: `${d.profile.name}${d.profile.subtitle ? ` · ${d.profile.subtitle}` : ''}`,
    })
  }, [d, spinePortraitSource])

  if (detail.isLoading) {
    // Progressive shell hydration: if StudioOverview already gave us profile summary,
    // render the real MonographSpine immediately and only skeletonize the right canvas.
    if (previewProfile) {
      return (
        <div className="monograph-shell">
          <MonographSpine
            profile={previewProfile}
            isActive={previewIsActive}
            portraitSource={spinePortraitSource}
            tab="gallery"
            tabMeta={{
              gallery: '…',
              settings: `…/${SETTINGS_FIELDS.length}`,
              generate: '…',
              references: '…',
            }}
            activating={false}
            deactivating={false}
            ringCircleRef={ringCircleRef}
            ringTextRef={ringTextRef}
            onBack={onBack}
            onOpenEdit={() => undefined}
            onOpenDrawer={() => undefined}
            onPreviewPortrait={() => undefined}
            onActivate={() => undefined}
            onDeactivate={() => undefined}
            onSelectTab={() => undefined}
          />
          <div ref={canvasRef} className="monograph-canvas">
            <WorkspaceCanvasSkeleton />
          </div>
        </div>
      )
    }
    return <WorkspaceSkeleton />
  }
  if (detail.isError || !d) {
    return (
      <div className="archive-canvas">
        <EmptyState
          title="角色加载失败"
          body="无法读取该角色卡详情，请返回档案库重试。"
          action={
            <Button variant="outline" onClick={onBack}>
              返回档案
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="monograph-shell">
      <MonographSpine
        profile={d.profile}
        isActive={d.isActive}
        portraitSource={spinePortraitSource}
        tab={tab}
        tabMeta={tabMeta}
        activating={mutations.activate.isPending}
        deactivating={mutations.deactivate.isPending}
        ringCircleRef={ringCircleRef}
        ringTextRef={ringTextRef}
        onBack={onBack}
        onOpenEdit={handleOpenEdit}
        onOpenDrawer={handleOpenDrawer}
        onPreviewPortrait={handlePreviewPortrait}
        onActivate={handleActivate}
        onDeactivate={handleDeactivate}
        onSelectTab={handleSelectTab}
      />

      <div ref={canvasRef} className="monograph-canvas">
        {activationNote ? <Notice tone="good">{activationNote}</Notice> : null}

        <div key={tab} className="chapter-stage" data-animated={tabSwitchSeq > 0 ? 'true' : 'false'}>
          {tab === 'gallery' ? (
            <GalleryChapter
              profileId={profileId}
              orderedDefs={orderedDefs}
              slots={d.slots}
              runtimeMedia={runtimeMap}
              capabilities={capabilities}
              galleryMode={galleryMode}
              onGalleryModeChange={setGalleryMode}
              navSuspended={drawerOpen || editOpen || preview != null || confirm != null}
              importingBase={mutations.importBase.isPending}
              onPreview={handlePreview}
              onSelectAsset={handleSelectAsset}
              onUpload={handleUploadAdd}
              onReplace={handleUploadReplace}
              onImportBase={handleImportBase}
              onGoGenerate={handleGoGenerate}
            />
          ) : null}

          {tab === 'settings' ? (
            d.settings ? (
              <SettingsForm
                profileId={profileId}
                initial={d.settings}
                settingsText={d.settingsText}
                saving={mutations.saveSettings.isPending}
                scrollRootRef={canvasRef}
                onSave={(patch) => mutations.saveSettings.mutateAsync(patch)}
              />
            ) : (
              <EmptyState title="暂无设定" body="此角色卡还没有设定记录，请先保存一次设定。" />
            )
          ) : null}

          {tab === 'generate' ? (
            <GeneratePanel
              profileId={profileId}
              stateDefs={projectedDefs}
              candidates={d.candidates}
              generating={mutations.generate.isPending}
              onGenerate={(stateKey, stateBrief, extra) =>
                mutations.generate.mutateAsync({ stateKey, stateBrief, extra })
              }
              onAdopt={(candidateId, stateKey) => mutations.adopt.mutate({ candidateId, stateKey })}
              onDiscard={(candidateId) => void mutations.discardCandidate(candidateId)}
              onPreview={handlePreview}
            />
          ) : null}

          {tab === 'references' ? (
            <ReferencesTab
              assets={d.references}
              onUpload={() => triggerUpload('base', 'add')}
              onPreview={handlePreview}
              onDelete={(a: Asset) =>
                setConfirm({
                  title: '删除参考素材？',
                  body: `将删除「${a.filePath}」。删除是永久操作：文件、全部槽位链接与参考标记都会被移除，无法恢复。`,
                  onConfirm: () => void mutations.deleteAsset(a.id),
                })
              }
            />
          ) : null}
        </div>
      </div>

      <ProfileManageDrawer
        open={drawerOpen}
        detail={d}
        duplicating={mutations.duplicate.isPending}
        onClose={() => setDrawerOpen(false)}
        onEdit={() => {
          setDrawerOpen(false)
          setEditOpen(true)
        }}
        onExport={() => void mutations.exportProfileJson(d.profile)}
        onDuplicate={() => mutations.duplicate.mutate()}
        onRequestArchive={() => {
          setDrawerOpen(false)
          setConfirm({
            title: '归档此角色卡？',
            body: '归档后角色卡会标记为已归档并可随时恢复；已激活的角色须先解除激活。',
            confirmLabel: '确认归档',
            onConfirm: () => void mutations.archiveProfile(),
          })
        }}
        onRequestDelete={() => {
          setDrawerOpen(false)
          setConfirm({
            title: '永久删除此角色卡？',
            body: '删除将移除该角色卡的设定、画廊链接与专属素材文件，无法恢复。删除前须先解除激活。',
            confirmLabel: '永久删除',
            onConfirm: () => void mutations.deleteProfile(),
          })
        }}
      />

      <input
        ref={fileRef}
        type="file"
        accept={MEDIA_ACCEPT_ATTR}
        className="file-input"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) {
            const replace = fileMode.current === 'replace'
            fileMode.current = 'add'
            void mutations.uploadFile(uploadTargetKey.current, f, replace)
          }
          e.target.value = ''
        }}
      />

      <PreviewDialog
        open={preview != null}
        onOpenChange={(o) => !o && setPreview(null)}
        source={preview?.source ?? null}
        label={preview?.label ?? ''}
      />

      {editOpen ? (
        <ProfileFormModal
          mode="edit"
          initialProfile={d.profile}
          busy={mutations.updateProfile.isPending}
          onClose={() => setEditOpen(false)}
          onSubmit={(values) => mutations.updateProfile.mutate(values)}
        />
      ) : null}

      {confirm ? (
        <ConfirmDialog
          open
          onOpenChange={() => setConfirm(null)}
          title={confirm.title}
          body={confirm.body}
          confirmLabel={confirm.confirmLabel ?? '确认'}
          onConfirm={confirm.onConfirm}
        />
      ) : null}
    </div>
  )
})
