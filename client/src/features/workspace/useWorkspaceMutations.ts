// client/src/features/workspace/useWorkspaceMutations.ts — Encapsulated mutation hooks for Workspace.

import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CharacterProfile, ProfileDetail, SettingsPatch } from '../../../../shared'
import { api, studioKeys } from '../../core/api'
import { useInvalidateStudio } from '../../core/hooks/useStudioQueries'
import { downloadJsonFile } from '../../core/utils/download'
import { getErrorMessage } from '../../core/utils/format'

export function useWorkspaceMutations({
  profileId,
  onToast,
  onActivated,
  onDeactivated,
  onProfileUpdated,
  onDuplicated,
  onArchivedOrDeleted,
}: {
  profileId: string
  onToast: (msg: string) => void
  onActivated: (note: string) => void
  onDeactivated: () => void
  onProfileUpdated: () => void
  onDuplicated: (newId: string) => void
  onArchivedOrDeleted: () => void
}) {
  const qc = useQueryClient()
  const invalidate = useInvalidateStudio(profileId)

  const saveSettings = useMutation({
    mutationFn: (patch: SettingsPatch) => api.saveSettings({ profileId, patch }),
    onSuccess: () => {
      invalidate()
      onToast('设定已保存')
    },
    onError: (e) => onToast(`保存失败：${getErrorMessage(e)}`),
  })

  const updateProfile = useMutation({
    mutationFn: (input: { name: string; subtitle: string; description: string; tags: string[] }) =>
      api.updateProfile({ id: profileId, ...input }),
    onSuccess: () => {
      invalidate()
      onProfileUpdated()
      onToast('角色资料已更新')
    },
    onError: (e) => onToast(`更新失败：${getErrorMessage(e)}`),
  })

  const activate = useMutation({
    mutationFn: () => api.activateProfile({ profileId }),
    onSuccess: (res) => {
      invalidate()
      onActivated(
        `已激活（本地记录 ${res.activation.id.slice(0, 8)}…）。运行时头像同步仍走独立候选流程，本次未改 Muse 头像。`,
      )
      onToast('角色已激活')
    },
    onError: (e) => onToast(`激活失败：${getErrorMessage(e)}`),
  })

  const deactivate = useMutation({
    mutationFn: () => api.deactivateProfile({}),
    onSuccess: () => {
      invalidate()
      onDeactivated()
      onToast('已解除当前激活')
    },
    onError: (e) => onToast(`解除激活失败：${getErrorMessage(e)}`),
  })

  const importBase = useMutation({
    mutationFn: () => api.importRuntimeBase({ profileId }),
    onSuccess: (res) => {
      invalidate()
      onToast(res.alreadyPresent ? '已选定既有运行时原图作为基础形象' : '已导入内置运行时原图作为基础形象')
    },
    onError: (e) => onToast(`导入失败：${getErrorMessage(e)}`),
  })

  const duplicate = useMutation({
    mutationFn: () => api.duplicateProfile({ id: profileId }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: studioKeys.all })
      onToast('已复制角色卡（共享素材不复制文件）')
      onDuplicated(res.profile.id)
    },
    onError: (e) => onToast(`复制失败：${getErrorMessage(e)}`),
  })

  const generate = useMutation({
    mutationFn: (v: { stateKey: string; stateBrief: string; extra: string }) =>
      api.generateAsset({ profileId, ...v }),
    onSuccess: () => {
      invalidate()
      onToast('已生成候选，请在影像工坊审核采纳')
    },
    onError: (e) => onToast(`生成失败：${getErrorMessage(e)}`),
  })

  const adopt = useMutation({
    mutationFn: (v: { candidateId: string; stateKey: string }) => api.adoptCandidate({ profileId, ...v }),
    onSuccess: () => {
      invalidate()
      onToast('候选已加入画廊')
    },
    onError: (e) => onToast(`采纳失败：${getErrorMessage(e)}`),
  })

  const uploadFile = async (stateKey: string, file: File, replace: boolean) => {
    try {
      await api.uploadAsset({ profileId, stateKey, file, select: replace })
      invalidate()
      onToast(replace ? '已替换当前槽位形象' : '素材已上传')
    } catch (e) {
      onToast(`上传失败：${getErrorMessage(e)}`)
    }
  }

  const selectAsset = async (stateKey: string, assetId: string) => {
    const key = studioKeys.profile(profileId)
    const previous = qc.getQueryData<ProfileDetail>(key)
    // Optimistic slot selection update for 0ms instant thumbnail switching
    if (previous) {
      qc.setQueryData<ProfileDetail>(key, {
        ...previous,
        slots: previous.slots.map((slot) =>
          slot.stateKey !== stateKey
            ? slot
            : {
                ...slot,
                selectedAssetId: assetId,
                assets: slot.assets.map((a) => ({ ...a, isSelected: a.id === assetId })),
              },
        ),
      })
    }
    try {
      await api.selectAsset({ profileId, stateKey, assetId })
      invalidate()
    } catch (e) {
      if (previous) qc.setQueryData(key, previous)
      onToast(`选择失败：${getErrorMessage(e)}`)
    }
  }

  const discardCandidate = async (candidateId: string) => {
    try {
      await api.discardCandidate({ candidateId })
      invalidate()
      onToast('已丢弃候选')
    } catch (e) {
      onToast(`丢弃失败：${getErrorMessage(e)}`)
    }
  }

  const deleteAsset = async (assetId: string) => {
    try {
      await api.deleteAsset({ profileId, assetId })
      invalidate()
      onToast('素材已删除')
    } catch (e) {
      onToast(`删除失败：${getErrorMessage(e)}`)
    }
  }

  const exportProfileJson = async (profile: CharacterProfile) => {
    try {
      const res = await api.exportProfile({ profileId })
      const name = `${profile.name}-${profile.subtitle || profile.id.slice(-6)}.muse-profile.json`
      downloadJsonFile(name, res.json)
      onToast('已导出角色档案 JSON（不含素材字节）')
    } catch (e) {
      onToast(`导出失败：${getErrorMessage(e)}`)
    }
  }

  const archiveProfile = async () => {
    try {
      await api.archiveProfile({ id: profileId })
      invalidate()
      onToast('已归档角色卡')
      onArchivedOrDeleted()
    } catch (e) {
      onToast(`归档失败：${getErrorMessage(e)}`)
    }
  }

  const deleteProfile = async () => {
    try {
      await api.deleteProfile({ id: profileId })
      invalidate()
      onToast('已删除角色卡')
      onArchivedOrDeleted()
    } catch (e) {
      onToast(`删除失败：${getErrorMessage(e)}`)
    }
  }

  return {
    saveSettings,
    updateProfile,
    activate,
    deactivate,
    importBase,
    duplicate,
    generate,
    adopt,
    uploadFile,
    selectAsset,
    discardCandidate,
    deleteAsset,
    exportProfileJson,
    archiveProfile,
    deleteProfile,
  }
}
