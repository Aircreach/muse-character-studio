// client/src/features/shell/StudioContextMenu.tsx — Lazy-mounted context menu.
// Outer host attaches only a single `contextmenu` listener when closed (zero store subscriptions).
// Inner panel mounts and binds dismiss/keyboard listeners strictly while open.

import { useQueryClient } from '@tanstack/react-query'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CharacterProfile, View } from '../../../../shared'
import { studioKeys } from '../../core/api'
import { pushNotice } from '../../core/store/notices.store'
import { THEME_OPTIONS_TOPBAR, useTheme, type BrandTheme } from '../../core/store/theme.store'
import { useUiPrefs } from '../../core/store/ui-prefs.store'
import { Icon, type IconName } from '../../ui'

interface ContextSnapshot {
  x: number
  y: number
  selectedText: string
  profileId: string | null
  editableEl: HTMLInputElement | HTMLTextAreaElement | null
}

interface MenuEntry {
  id: string
  label: string
  hint?: string
  icon: IconName
  current?: boolean
  run: () => void
}

interface SharedMenuProps {
  view: View
  profiles: CharacterProfile[]
  onNavigate: (view: View) => void
  onOpenCommand: () => void
  onOpenPrefs: () => void
  onOpenCreate?: () => void
  onToggleFavorite?: (id: string) => void
}

function StudioContextMenuPanel({
  ctx,
  onClose,
  view,
  profiles,
  onNavigate,
  onOpenCommand,
  onOpenPrefs,
  onOpenCreate,
  onToggleFavorite,
}: SharedMenuProps & { ctx: ContextSnapshot; onClose: () => void }) {
  const qc = useQueryClient()
  const { theme, setTheme } = useTheme()
  const { prefs, updatePrefs } = useUiPrefs()
  const [pos, setPos] = useState<{ left: number; top: number; origin: string }>({
    left: ctx.x,
    top: ctx.y,
    origin: 'top left',
  })
  const [activeIdx, setActiveIdx] = useState(-1)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return
      onClose()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('resize', onClose)
    window.addEventListener('blur', onClose)
    window.addEventListener('scroll', onClose, true)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('blur', onClose)
      window.removeEventListener('scroll', onClose, true)
    }
  }, [onClose])

  useLayoutEffect(() => {
    if (!menuRef.current) return
    const width = menuRef.current.offsetWidth || 248
    const height = menuRef.current.offsetHeight || 360
    const pad = 12
    const flipX = ctx.x + width + pad > window.innerWidth
    const flipY = ctx.y + height + pad > window.innerHeight
    const left = Math.max(pad, Math.min(flipX ? ctx.x - width : ctx.x, window.innerWidth - width - pad))
    const top = Math.max(pad, Math.min(flipY ? ctx.y - height : ctx.y, window.innerHeight - height - pad))
    setPos({
      left,
      top,
      origin: `${flipY ? 'bottom' : 'top'} ${flipX ? 'right' : 'left'}`,
    })
  }, [ctx])

  const targetProfile = useMemo(
    () => (ctx.profileId ? profiles.find((p) => p.id === ctx.profileId) ?? null : null),
    [ctx.profileId, profiles],
  )

  const copyText = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text)
        pushNotice(`已复制${label}`)
      } catch {
        pushNotice('剪贴板不可用')
      }
      onClose()
    },
    [onClose],
  )

  const { contextEntries, navEntries, utilityEntries, allEntries } = useMemo(() => {
    const cEntries: MenuEntry[] = []
    if (ctx.selectedText) {
      cEntries.push({
        id: 'copy-selection',
        label: '复制选中文本',
        hint: '⌘C',
        icon: 'copy',
        run: () => void copyText(ctx.selectedText, '选中文本'),
      })
    }
    if (ctx.editableEl) {
      const inputEl = ctx.editableEl
      cEntries.push({
        id: 'select-all-input',
        label: '全选当前输入',
        hint: '⌘A',
        icon: 'edit',
        run: () => {
          inputEl.focus()
          inputEl.select()
          onClose()
        },
      })
    }
    if (targetProfile) {
      cEntries.push({
        id: 'open-profile',
        label: `进入「${targetProfile.name}」`,
        hint: 'DETAIL',
        icon: 'arrowRight',
        run: () => {
          onNavigate({ kind: 'workspace', id: targetProfile.id })
          onClose()
        },
      })
      if (onToggleFavorite) {
        cEntries.push({
          id: 'toggle-fav',
          label: targetProfile.favorite ? '取消收藏角色' : '收藏此角色',
          hint: targetProfile.favorite ? '★' : '☆',
          icon: targetProfile.favorite ? 'starFill' : 'star',
          run: () => {
            onToggleFavorite(targetProfile.id)
            onClose()
          },
        })
      }
      cEntries.push({
        id: 'copy-profile-id',
        label: '复制角色 ID',
        hint: targetProfile.id.slice(0, 6).toUpperCase(),
        icon: 'copy',
        run: () => void copyText(targetProfile.id, '角色 ID'),
      })
    }

    const nEntries: MenuEntry[] = [
      {
        id: 'nav-home',
        label: '前往展厅',
        hint: view.kind === 'home' ? 'CURRENT' : '01',
        icon: 'expand',
        current: view.kind === 'home',
        run: () => {
          onNavigate({ kind: 'home' })
          onClose()
        },
      },
      {
        id: 'nav-library',
        label: '角色档案',
        hint: view.kind === 'library' || view.kind === 'workspace' ? 'CURRENT' : '02',
        icon: 'library',
        current: view.kind === 'library' || view.kind === 'workspace',
        run: () => {
          onNavigate({ kind: 'library' })
          onClose()
        },
      },
      {
        id: 'nav-system',
        label: '系统设置',
        hint: view.kind === 'system' ? 'CURRENT' : '03',
        icon: 'settings',
        current: view.kind === 'system',
        run: () => {
          onNavigate({ kind: 'system' })
          onClose()
        },
      },
    ]

    const uEntries: MenuEntry[] = [
      {
        id: 'open-command',
        label: '快速索引面板',
        hint: '⌘K',
        icon: 'search',
        run: () => {
          onClose()
          onOpenCommand()
        },
      },
      {
        id: 'open-prefs',
        label: '界面外观设置',
        hint: 'UI',
        icon: 'sliders',
        run: () => {
          onClose()
          onOpenPrefs()
        },
      },
      ...(onOpenCreate
        ? [
            {
              id: 'create-profile',
              label: '新建角色卡',
              hint: '+NEW',
              icon: 'plus' as IconName,
              run: () => {
                onClose()
                onOpenCreate()
              },
            },
          ]
        : []),
      {
        id: 'toggle-fx',
        label: prefs.ambientFx ? '关闭背景动效' : '开启背景动效',
        hint: prefs.ambientFx ? 'ON' : 'OFF',
        icon: 'spark',
        run: () => {
          updatePrefs({ ambientFx: !prefs.ambientFx })
          pushNotice(prefs.ambientFx ? '已切换至静谧性能模式' : '已开启氛围动效')
          onClose()
        },
      },
      {
        id: 'refresh-studio',
        label: '刷新工作室数据',
        hint: 'SYNC',
        icon: 'restore',
        run: () => {
          void qc.invalidateQueries({ queryKey: studioKeys.all })
          pushNotice('正在同步服务端档案数据…')
          onClose()
        },
      },
    ]

    return {
      contextEntries: cEntries,
      navEntries: nEntries,
      utilityEntries: uEntries,
      allEntries: [...cEntries, ...nEntries, ...uEntries],
    }
  }, [copyText, ctx, onClose, onNavigate, onOpenCommand, onOpenCreate, onOpenPrefs, onToggleFavorite, prefs.ambientFx, qc, targetProfile, updatePrefs, view.kind])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIdx((i) => (allEntries.length ? (i + 1) % allEntries.length : -1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIdx((i) => (allEntries.length ? (i - 1 + allEntries.length) % allEntries.length : -1))
      } else if (e.key === 'Enter' && activeIdx >= 0 && allEntries[activeIdx]) {
        e.preventDefault()
        allEntries[activeIdx].run()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIdx, allEntries, onClose])

  const handleThemePick = (next: BrandTheme, e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setTheme(next, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
    onClose()
  }

  let runningIndex = 0
  const renderEntry = (entry: MenuEntry) => {
    const idx = runningIndex++
    return (
      <button
        key={entry.id}
        type="button"
        role="menuitem"
        className="ctx-item"
        data-active={activeIdx === idx ? 'true' : 'false'}
        data-current={entry.current ? 'true' : 'false'}
        onMouseEnter={() => setActiveIdx(idx)}
        onClick={entry.run}
      >
        <span className="ctx-item-left">
          <Icon name={entry.icon} size={13} className="ctx-item-icon" />
          <span className="ctx-item-label">{entry.label}</span>
        </span>
        {entry.hint ? <span className="ctx-item-hint">{entry.hint}</span> : null}
      </button>
    )
  }

  const headerTitle =
    theme === 'blackrock' ? 'AIRCREACH // MENU' : theme === 'nocturne' ? 'NOCTURNE // STUDIO' : 'MUSE // GALLERY'

  return (
    <div
      ref={menuRef}
      className="ctx-menu"
      role="menu"
      aria-label="工作室快捷菜单"
      style={{ left: pos.left, top: pos.top, transformOrigin: pos.origin }}
    >
      <div className="ctx-head">
        <span className="ctx-head-left">
          {theme === 'blackrock' ? (
            <Icon name="brsStar" size={10} className="brs-inline-star" />
          ) : (
            <Icon name="mark" size={10} />
          )}
          <span>{headerTitle}</span>
        </span>
        <span className="ctx-head-badge">{theme.toUpperCase()}</span>
      </div>

      {contextEntries.length > 0 ? (
        <>
          <div className="ctx-section-label">{targetProfile ? '当前角色' : '上下文'}</div>
          {contextEntries.map(renderEntry)}
          <div className="ctx-sep" role="separator" />
        </>
      ) : null}

      <div className="ctx-section-label">导航</div>
      {navEntries.map(renderEntry)}

      <div className="ctx-sep" role="separator" />

      <div className="ctx-section-label">视觉主题</div>
      <div className="ctx-theme-row" role="group" aria-label="快捷切换主题">
        {THEME_OPTIONS_TOPBAR.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className="ctx-theme-pill"
            aria-pressed={theme === opt.value}
            onClick={(e) => handleThemePick(opt.value, e)}
          >
            {opt.value === 'blackrock' ? <Icon name="brsStar" size={9} /> : null}
            <span>{opt.label}</span>
          </button>
        ))}
      </div>

      <div className="ctx-sep" role="separator" />

      <div className="ctx-section-label">工作室</div>
      {utilityEntries.map(renderEntry)}

      <div className="ctx-foot" aria-hidden>
        <span>SHIFT + 右键：原生菜单</span>
        <span>ESC</span>
      </div>
    </div>
  )
}

export const StudioContextMenu = memo(function StudioContextMenu(props: SharedMenuProps) {
  const [ctx, setCtx] = useState<ContextSnapshot | null>(null)

  const close = useCallback(() => setCtx(null), [])

  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      if (e.shiftKey) return
      e.preventDefault()

      const target = e.target instanceof Element ? e.target : null
      const profileHost = target?.closest<HTMLElement>('[data-context-profile-id]')
      const profileId = profileHost?.dataset.contextProfileId ?? null
      const editableEl =
        target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ? target : null
      const selectedText = window.getSelection()?.toString().trim() ?? ''

      setCtx({
        x: e.clientX,
        y: e.clientY,
        selectedText,
        profileId,
        editableEl,
      })
    }

    window.addEventListener('contextmenu', onContextMenu)
    return () => window.removeEventListener('contextmenu', onContextMenu)
  }, [])

  if (!ctx) return null
  return <StudioContextMenuPanel {...props} ctx={ctx} onClose={close} />
})
