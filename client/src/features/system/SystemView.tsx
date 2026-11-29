import { memo } from 'react'
import {
  RUNTIME_BASE_BYTES,
  RUNTIME_BASE_MD5,
  RUNTIME_BASE_SIZE,
  getDeclaredRuntimeStates,
  reconcileRuntimeAssetsResult,
  type Capabilities,
  type RuntimeAssetsResult,
} from '../../../../shared'
import { useCapabilitiesQuery } from '../../core/hooks/useStudioQueries'
import { useTheme } from '../../core/store/theme.store'
import { UI_PREF_LABELS, useUiPrefs } from '../../core/store/ui-prefs.store'
import { formatIndex } from '../../core/utils/format'
import {
  Badge,
  BlackRockAtmosphere,
  BrandCardFace,
  Button,
  EmptyState,
  Icon,
  Panel,
  RuntimeMedia,
  SystemSkeleton,
  sourceFromCoverUrl,
  type RuntimeMediaSource,
} from '../../ui'

const ARCH_PILLARS = [
  { code: 'HEXAGONAL', title: 'Ports & Adapters 分层' },
  { code: 'SQLITE DB', title: '单一权威元数据存储' },
  { code: 'SHA-256', title: 'UUID 原子校验落盘' },
  { code: 'ISOLATED', title: '本地快照无侵入激活' },
] as const

export const SystemView = memo(function SystemView({
  studioCapabilities,
  runtimeAssets,
  runtimeBase,
  onOpenPrefs,
}: {
  studioCapabilities?: Capabilities | null
  runtimeAssets?: RuntimeAssetsResult | null
  runtimeBase: RuntimeMediaSource | null
  onOpenPrefs: () => void
}) {
  const { theme, descriptor } = useTheme()
  const { prefs } = useUiPrefs()
  const capsQuery = useCapabilitiesQuery()
  const liveCaps = capsQuery.data?.capabilities ?? null
  const caps = liveCaps ?? studioCapabilities ?? null
  const capsSource = liveCaps
    ? '实时能力矩阵取自服务端 MuseRuntimeProvider.getCapabilities()。'
    : studioCapabilities
      ? 'getCapabilities 暂不可达，当前回退展示 getStudio 附带的能力矩阵。'
      : '尚未连接到后端能力接口。'

  const declaredStates = getDeclaredRuntimeStates(caps)
  const media = reconcileRuntimeAssetsResult(runtimeAssets, caps)
  const matchedSet = new Set(media.matchedStates)

  const prefCards = [
    { idx: '01', label: '卡片尺寸', value: UI_PREF_LABELS.cardScale[prefs.cardScale], sub: prefs.cardScale.toUpperCase() },
    { idx: '02', label: '圆角风格', value: UI_PREF_LABELS.radius[prefs.radius], sub: prefs.radius.toUpperCase() },
    { idx: '03', label: '阴影质感', value: UI_PREF_LABELS.depth[prefs.depth], sub: prefs.depth.toUpperCase() },
    {
      idx: '04',
      label: '字体与字号',
      value: `${UI_PREF_LABELS.fontFamily[prefs.fontFamily]} · ${UI_PREF_LABELS.fontSize[prefs.fontSize]}`,
      sub: prefs.ambientFx ? 'FX ON' : 'FX OFF',
    },
  ]

  const capabilityItems = caps
    ? [
        { label: '形象架构模式', value: caps.mode, tone: 'accent' as const, code: 'MODE' },
        { label: '静态图片', value: caps.staticImage ? '支持' : '不支持', tone: caps.staticImage ? ('good' as const) : ('neutral' as const), code: 'STATIC' },
        {
          label: '视频变体',
          value: caps.videoVariants ? (caps.darkModeVariants ? '支持（深浅双主题）' : '支持') : '不支持',
          tone: caps.videoVariants ? ('good' as const) : ('neutral' as const),
          code: 'VIDEO',
        },
        {
          label: '独立状态素材',
          value: caps.independentStateAssets ? '支持' : '未启用（自动派生）',
          tone: caps.independentStateAssets ? ('good' as const) : ('neutral' as const),
          code: 'SLOTS',
        },
        {
          label: '候选 ID 可复用',
          value: caps.candidateIdReusable ? '是' : '否（一次性凭证）',
          tone: caps.candidateIdReusable ? ('good' as const) : ('warn' as const),
          code: 'TOKEN',
        },
        {
          label: '候选激活流程',
          value: caps.candidateActivation ? '支持' : '不支持',
          tone: caps.candidateActivation ? ('good' as const) : ('neutral' as const),
          code: 'ACTIVATE',
        },
        {
          label: '运行时状态覆盖',
          value: `${media.matchedStates.length} / ${declaredStates.length} 已挂载`,
          tone: media.matchedStates.length === declaredStates.length && declaredStates.length > 0 ? ('good' as const) : ('accent' as const),
          code: 'STATES',
        },
        {
          label: '运行时基准原图',
          value: media.baseItem ? '已挂载' : '未挂载',
          tone: media.baseItem ? ('good' as const) : ('warn' as const),
          code: 'BASE',
        },
      ]
    : []

  const runtimeAvatar = caps?.runtimeAvatar
  const basePortraitSource = sourceFromCoverUrl('/assets/runtime/base.webp', 'Muse 当前运行时基准头像', runtimeBase)
  const md5Short = (runtimeAvatar?.md5 ?? RUNTIME_BASE_MD5).slice(0, 12)
  const sizeLabel = runtimeAvatar ? `${runtimeAvatar.width}×${runtimeAvatar.height}` : RUNTIME_BASE_SIZE

  return (
    <div className="system-canvas">
      <div className="system-backdrop" aria-hidden>
        <div className="system-skylight" />
        <div className="system-grid-mesh" />
        <BlackRockAtmosphere variant="system" />
        <div className="system-watermark">
          <Icon name={theme === 'blackrock' ? 'brsStar' : 'mark'} size={400} />
        </div>
      </div>

      <header className="archive-header">
        <div className="archive-masthead">
          <div className="archive-eyebrow">
            {theme === 'blackrock' ? (
              <Icon name="brsStar" size={10} className="brs-inline-star" />
            ) : (
              <span className="exhibit-kicker-dot" style={{ width: 5, height: 5 }} aria-hidden />
            )}
            <span>
              {theme === 'blackrock'
                ? 'AIRCREACH // SYSTEM KERNEL & DIAGNOSTICS'
                : 'MUSE // RUNTIME ENGINE & DIAGNOSTICS'}
            </span>
          </div>
          <div className="archive-title-row">
            <h1 className="archive-title">
              <span className="archive-title-cn type-sculpted-title" data-text="系统设置">
                系统设置
              </span>
              <span className="archive-title-serif type-sculpted-serif">Diagnostics</span>
            </h1>
            <span className="archive-title-divider" aria-hidden />
            <div className="archive-stats">
              <Badge tone={caps ? 'good' : 'warn'}>{caps ? 'ONLINE // 8787' : 'OFFLINE'}</Badge>
              <span className="mono">{theme.toUpperCase()} WORLD</span>
            </div>
          </div>
        </div>

        <div className="archive-controls">
          <div className="archive-toolbar-dock">
            <Button
              variant="outline"
              size="sm"
              loading={capsQuery.isFetching}
              onClick={() => void capsQuery.refetch()}
            >
              {!capsQuery.isFetching ? <Icon name="restore" size={13} /> : null}
              刷新能力矩阵
            </Button>
            <Button variant="accent" size="sm" onClick={onOpenPrefs}>
              <Icon name="sliders" size={14} />
              外观设置
            </Button>
          </div>
        </div>
      </header>

      <div className="system-scroll">
        {/* 01 // Reference Specimen Telemetry Chamber */}
        <section className="system-hero reg-frame" aria-label="默认基准形象">
          <div className="system-hero-beam" aria-hidden />
          <div className="system-base-frame reg-frame">
            <div className="plinth-alcove-beam" aria-hidden />
            <div className="plinth-alcove-floor" aria-hidden />
            <div className="plinth-alcove-star" aria-hidden>
              <Icon name={theme === 'blackrock' ? 'brsStar' : 'mark'} size={118} />
            </div>
            <RuntimeMedia
              source={basePortraitSource}
              badge={false}
              emptyTitle="未找到默认形象"
              emptyNote="将 base.webp 置于运行目录即可检视。"
            />
          </div>

          <div className="system-hero-body">
            <div className="cluster" style={{ gap: 8 }}>
              <Badge tone="accent">{runtimeAvatar?.label ?? 'v1 运行时原图'}</Badge>
              <Badge tone="good">MD5 已核验</Badge>
              <span className="mono">REFERENCE SPECIMEN // READ-ONLY</span>
            </div>
            <h2 className="system-hero-title">
              <span className="type-sculpted-title" data-text="黑岩射手 · 原作人格">
                黑岩射手 · 原作人格
              </span>
            </h2>
            <p className="prose">
              {runtimeAvatar?.note ?? 'Muse 当前内置基准形象原图，用于无独立封面时的回退展示与本地导入校验。'}
            </p>
            <div className="system-spec-strip">
              <span className="system-spec-chip">
                <span className="system-spec-key">MD5</span>
                <span>{md5Short}…</span>
              </span>
              <span className="system-spec-chip">
                <span className="system-spec-key">RES</span>
                <span>{sizeLabel}</span>
              </span>
              <span className="system-spec-chip">
                <span className="system-spec-key">SIZE</span>
                <span>{(RUNTIME_BASE_BYTES / 1024).toFixed(1)} KB</span>
              </span>
              <span className="system-spec-chip">
                <span className="system-spec-key">STATES</span>
                <span>
                  {media.matchedStates.length} / {declaredStates.length} MOUNTED
                </span>
              </span>
            </div>
          </div>

          <div className="system-hero-wing" aria-hidden>
            <div className="system-seal-card">
              <div className="system-seal-slab">
                <span className="system-seal-edge" />
                <div className="system-seal-face">
                  <BrandCardFace theme={theme} size="xs" />
                </div>
              </div>
            </div>
            <span className="mono" style={{ fontSize: 9.5, letterSpacing: '0.1em' }}>
              {theme === 'blackrock' ? 'BRS ★ SEAL' : 'EDITION III'}
            </span>
          </div>
        </section>

        {/* 02 // Interface Appearance Overview (Perfect 4-Col Bento) */}
        <Panel
          title="界面外观配置"
          note="调整视觉主题、卡片尺寸、圆角风格、阴影质感与全局字体，配置自动持久化在本地。"
          actions={
            <Button variant="outline" size="sm" onClick={onOpenPrefs}>
              <Icon name="sliders" size={14} />
              自定义外观
            </Button>
          }
        >
          <div className="sys-pref-grid">
            {prefCards.map((item) => (
              <div key={item.idx} className="sys-metric-card">
                <div className="sys-metric-head">
                  <span className="sys-metric-label">{item.label}</span>
                  <span className="sys-metric-idx type-sculpted-num">{item.idx}</span>
                </div>
                <span className="sys-metric-value">{item.value}</span>
                <span className="sys-metric-sub">
                  <span className="status-dot dot-accent" aria-hidden />
                  <span>{item.sub}</span>
                </span>
              </div>
            ))}
          </div>
        </Panel>

        {/* 03 // Runtime Capabilities Matrix (Perfect 4x2 Balanced Matrix) */}
        <Panel title="运行时能力矩阵" note={capsSource}>
          {capsQuery.isLoading && !caps ? (
            <SystemSkeleton />
          ) : caps ? (
            <div className="stack">
              <div className="sys-cap-grid">
                {capabilityItems.map((item) => (
                  <div key={item.label} className="sys-metric-card">
                    <div className="sys-metric-head">
                      <span className="sys-metric-label">{item.label}</span>
                      <span className="sys-metric-idx">{item.code}</span>
                    </div>
                    <span className="sys-metric-value type-sculpted-num">{item.value}</span>
                    <span className="sys-metric-sub">
                      <span className={`status-dot dot-${item.tone}`} aria-hidden />
                      <span>{item.tone === 'good' ? 'ACTIVE' : item.tone === 'accent' ? 'SYNCED' : 'NOTICE'}</span>
                    </span>
                  </div>
                ))}
              </div>

              {declaredStates.length > 0 ? (
                <div className="cap-reconcile">
                  <div className="split">
                    <span className="sys-metric-label">声明运行时状态明细（按能力矩阵顺序）</span>
                    <span className="mono">
                      {media.matchedStates.length} / {declaredStates.length} READY
                    </span>
                  </div>
                  <div className="sys-state-grid">
                    {declaredStates.map((state) => {
                      const mounted = matchedSet.has(state.stateKey)
                      return (
                        <div key={state.stateKey} className="sys-state-slot" data-mounted={mounted ? 'true' : 'false'}>
                          <span className="sys-state-name">
                            <span className={`status-dot ${mounted ? 'dot-good' : 'dot-neutral'}`} aria-hidden />
                            <span>{state.name}</span>
                          </span>
                          <span className="sys-state-key">{state.stateKey}</span>
                        </div>
                      )
                    })}
                  </div>
                  {media.unmatchedItems.length > 0 ? (
                    <p className="meta">
                      本地媒体目录中另有 {media.unmatchedItems.length} 项未在当前能力矩阵声明的额外媒体（不进入展厅与画廊状态流）：
                      <span className="mono">
                        {' '}
                        {media.unmatchedItems.map((item) => item.stateKey).join('、')}
                      </span>
                    </p>
                  ) : null}
                </div>
              ) : null}

              {caps.notes && caps.notes.length > 0 ? (
                <ol className="sys-notes-list">
                  {caps.notes.map((note, idx) => (
                    <li key={idx} className="sys-note-item">
                      <span className="sys-note-num">{formatIndex(idx + 1)}</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ol>
              ) : null}
            </div>
          ) : (
            <EmptyState title="未获取到能力信息" body="请确认本地后端服务（端口 8787）正在运行。" />
          )}
        </Panel>

        {/* 04 // Architecture Blueprint */}
        <Panel title="架构与数据蓝图" note="分层模块化架构，业务领域与基础设施 / 运行时适配器完全解耦。">
          <div className="sys-arch-pillars">
            {ARCH_PILLARS.map((p) => (
              <div key={p.code} className="sys-arch-pillar">
                <span className="sys-arch-pillar-k">{p.code}</span>
                <span className="sys-arch-pillar-v">{p.title}</span>
              </div>
            ))}
          </div>
          <p className="prose">
            后端采用六边形分层架构（Ports &amp; Adapters + Repository + UnitOfWork + ActionBus 管道），通过
            server/src/adapters/muse/ 抽象出 MuseRuntimeProvider 接口（工厂注册 LocalMuseProvider / OnlineMuseProvider）。
            SQLite（server/data/studio.db）为唯一权威元数据存储，素材按 UUID 原子写入并计算 SHA-256；
            启用角色仅写入本地快照（providerStatus=local_record），不隐式改写 Muse 运行时头像或长期记忆。
          </p>
        </Panel>

        <footer className="vault-colophon" aria-hidden>
          <span>{descriptor.colophon} // KERNEL</span>
          <span>MUSE RUNTIME PROVIDER · LOCAL STUDIO</span>
        </footer>
      </div>
    </div>
  )
})
