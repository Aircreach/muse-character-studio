// client/src/features/shell/Shell.tsx — Decoupled Editorial App Shell with isolated leaf hosts.
// Toast ticks, notice popovers, command palette, and prefs drawer never re-render the main stage.

import { memo, useCallback, useEffect, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import type { CharacterProfile, View } from '../../../../shared'
import { useNoticeList, useToast } from '../../core/store/notices.store'
import {
  getViewKey,
  studioUiActions,
  useStudioTransitionSeq,
  useStudioUiSelector,
} from '../../core/store/studio-ui.store'
import { THEME_OPTIONS_TOPBAR, useTheme, type BrandTheme } from '../../core/store/theme.store'
import { useUiPrefs } from '../../core/store/ui-prefs.store'
import { BrandCardHeaderIcon, Icon } from '../../ui'
import { CommandPalette } from './CommandPalette'
import { NoticePopover, type ConnectionState } from './NoticePopover'
import { StudioContextMenu } from './StudioContextMenu'
import { StudioCursor } from './StudioCursor'
import { UiPrefsDrawer } from './UiPrefsDrawer'

const NAV_ITEMS: ReadonlyArray<{
  kind: 'home' | 'library' | 'system'
  label: string
  mobileIcon: 'expand' | 'library' | 'settings'
}> = [
  { kind: 'home', label: '展厅', mobileIcon: 'expand' },
  { kind: 'library', label: '档案', mobileIcon: 'library' },
  { kind: 'system', label: '系统', mobileIcon: 'settings' },
]

const ToastHost = memo(function ToastHost() {
  const toast = useToast()
  if (!toast) return null
  return (
    <div key={toast.id} role="status" className="notice-float">
      <span className="exhibit-kicker-dot" style={{ width: 6, height: 6 }} aria-hidden />
      <span>{toast.text}</span>
      <span className="toast-bar" aria-hidden />
    </div>
  )
})

const NoticePopoverHost = memo(function NoticePopoverHost({ connection }: { connection: ConnectionState }) {
  const open = useStudioUiSelector((s) => s.noticesOpen)
  const notices = useNoticeList()
  return (
    <NoticePopover
      open={open}
      onToggle={studioUiActions.toggleNotices}
      onClose={() => studioUiActions.setNoticesOpen(false)}
      notices={notices}
      connection={connection}
    />
  )
})

const PrefsTriggerButton = memo(function PrefsTriggerButton() {
  const prefsOpen = useStudioUiSelector((s) => s.prefsOpen)
  return (
    <button
      type="button"
      className="hud-action-text hud-action-pill"
      aria-label="界面外观设置"
      aria-expanded={prefsOpen}
      title="界面外观设置（主题 / 尺寸 / 圆角 / 阴影 / 字体）"
      onClick={studioUiActions.togglePrefs}
    >
      <Icon name="sliders" size={14} />
      <span className="hud-tool-label">外观</span>
    </button>
  )
})

const UiPrefsHost = memo(function UiPrefsHost() {
  const open = useStudioUiSelector((s) => s.prefsOpen)
  const onClose = useCallback(() => studioUiActions.setPrefsOpen(false), [])
  return <UiPrefsDrawer open={open} onClose={onClose} />
})

const CommandPaletteHost = memo(function CommandPaletteHost({
  profiles,
  activeProfileId,
}: {
  profiles: CharacterProfile[]
  activeProfileId: string | null
}) {
  const open = useStudioUiSelector((s) => s.commandOpen)
  const { theme, setTheme } = useTheme()

  const onClose = useCallback(() => studioUiActions.setCommandOpen(false), [])
  const onOpenPrefs = useCallback(() => studioUiActions.setPrefsOpen(true), [])
  const onTheme = useCallback(
    (next: BrandTheme) => {
      setTheme(next, { x: window.innerWidth / 2, y: window.innerHeight * 0.2 })
      studioUiActions.setCommandOpen(false)
    },
    [setTheme],
  )

  if (!open) return null
  return (
    <CommandPalette
      profiles={profiles}
      activeProfileId={activeProfileId}
      currentTheme={theme}
      onClose={onClose}
      onRun={studioUiActions.navigate}
      onOpenPrefs={onOpenPrefs}
      onTheme={onTheme}
    />
  )
})

const StudioCursorHost = memo(function StudioCursorHost() {
  const { prefs } = useUiPrefs()
  return <StudioCursor active={prefs.ambientFx} />
})

const ViewTransitionVeil = memo(function ViewTransitionVeil() {
  const transitionSeq = useStudioTransitionSeq()
  if (transitionSeq <= 0) return null
  return (
    <div key={`veil-${transitionSeq}`} className="view-transition-veil" aria-hidden>
      <span className="view-transition-beam" />
    </div>
  )
})

export function Shell({
  view,
  profiles,
  activeProfileId,
  connection,
  busy,
  onNavigate,
  onOpenCreate,
  onToggleFavorite,
  onPrefetchView,
  children,
}: {
  view: View
  profiles: CharacterProfile[]
  activeProfileId: string | null
  connection: ConnectionState
  busy?: boolean
  onNavigate: (view: View) => void
  onOpenCreate?: () => void
  onToggleFavorite?: (id: string) => void
  onPrefetchView?: (kind: 'home' | 'library' | 'system') => void
  children: ReactNode
}) {
  const { theme, descriptor, setTheme } = useTheme()
  const transitionSeq = useStudioTransitionSeq()
  const viewKey = getViewKey(view)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        studioUiActions.toggleCommand()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const handleThemeClick = (next: BrandTheme, event: ReactMouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    setTheme(next, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  }

  const openCommand = useCallback(() => studioUiActions.setCommandOpen(true), [])
  const openPrefs = useCallback(() => studioUiActions.setPrefsOpen(true), [])

  const isNavActive = (kind: 'home' | 'library' | 'system') =>
    kind === 'library' ? view.kind === 'library' || view.kind === 'workspace' : view.kind === kind

  return (
    <div className="muse-shell" data-view={view.kind}>
      {busy || connection === 'loading' ? (
        <div className="hud-progress" aria-hidden>
          <div className="hud-progress-bar" />
        </div>
      ) : null}

      <a className="skip-link" href="#main">
        跳到主内容
      </a>

      <header className="hud-topbar">
        <button
          type="button"
          className="hud-brand"
          aria-label="Muse 展厅主页"
          onClick={() => onNavigate({ kind: 'home' })}
        >
          <BrandCardHeaderIcon theme={theme} />
          <span className="type-engraved-brand">MUSE</span>
          <span className="hud-brand-tag">{descriptor.brandSubtitle}</span>
        </button>

        <nav className="hud-nav" aria-label="主导航">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.kind}
              type="button"
              className="hud-link"
              aria-current={isNavActive(item.kind) ? 'page' : undefined}
              onPointerEnter={() => onPrefetchView?.(item.kind)}
              onClick={() => onNavigate({ kind: item.kind })}
            >
              <span className="hud-slash" aria-hidden>
                //
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hud-tools">
          <div className="theme-switch" role="group" aria-label="切换视觉主题">
            {THEME_OPTIONS_TOPBAR.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="theme-opt"
                data-theme-opt={opt.value}
                title={opt.title}
                aria-pressed={theme === opt.value}
                onClick={(e) => handleThemeClick(opt.value, e)}
              >
                {opt.value === 'blackrock' ? <Icon name="brsStar" size={10} /> : null}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <PrefsTriggerButton />

          <button
            type="button"
            className="hud-action-text"
            aria-label="快速搜索 (Ctrl K)"
            title="快速搜索 (Ctrl K)"
            onClick={openCommand}
          >
            <Icon name="search" size={14} />
            <span className="hud-tool-label">⌘K</span>
          </button>

          <NoticePopoverHost connection={connection} />
        </div>
      </header>

      <main id="main" className="muse-main">
        <div key={viewKey} className="view-stage-transition" data-transitioned={transitionSeq > 0 ? 'true' : 'false'}>
          {children}
        </div>
        <ViewTransitionVeil />
      </main>

      <nav className="mobile-tabbar" aria-label="主导航">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.kind}
            type="button"
            className="mobile-tab"
            aria-current={isNavActive(item.kind) ? 'page' : undefined}
            onClick={() => onNavigate({ kind: item.kind })}
          >
            <Icon name={item.mobileIcon} size={16} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <ToastHost />
      <UiPrefsHost />
      <StudioCursorHost />
      <StudioContextMenu
        view={view}
        profiles={profiles}
        onNavigate={onNavigate}
        onOpenCommand={openCommand}
        onOpenPrefs={openPrefs}
        onOpenCreate={onOpenCreate}
        onToggleFavorite={onToggleFavorite}
      />
      <CommandPaletteHost profiles={profiles} activeProfileId={activeProfileId} />
    </div>
  )
}
