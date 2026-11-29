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
import { UI_PREF_LABELS, useUiPrefs } from '../../core/store/ui-prefs.store'
import {
  Badge,
  Button,
  EmptyState,
  Icon,
  Panel,
  RuntimeMedia,
  sourceFromCoverUrl,
  type RuntimeMediaSource,
} from '../../ui'

export function SystemView({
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

  const capabilityItems = caps
    ? [
        { label: '形象架构模式', value: caps.mode },
        { label: '静态图片', value: caps.staticImage ? '支持' : '不支持' },
        {
          label: '视频变体',
          value: caps.videoVariants ? (caps.darkModeVariants ? '支持（深浅双主题）' : '支持') : '不支持',
        },
        { label: '独立状态素材', value: caps.independentStateAssets ? '支持' : '未启用（自动派生）' },
        { label: '候选 ID 可复用', value: caps.candidateIdReusable ? '是' : '否（一次性凭证）' },
        { label: '候选激活流程', value: caps.candidateActivation ? '支持' : '不支持' },
        {
          label: '运行时状态覆盖',
          value: `${media.matchedStates.length} / ${declaredStates.length} 已挂载`,
        },
        {
          label: '运行时基准原图',
          value: media.baseItem ? '已挂载' : '未挂载',
        },
      ]
    : []

  const runtimeAvatar = caps?.runtimeAvatar
  const basePortraitSource = sourceFromCoverUrl('/assets/runtime/base.webp', 'Muse 当前运行时基准头像', runtimeBase)

  return (
    <div className="system-wrap">
      <header className="archive-header" style={{ padding: '0 0 14px' }}>
        <div className="archive-title-block">
          <div className="archive-title-row">
            <h1 className="archive-title">系统设置</h1>
            <span className="badge">SYSTEM</span>
          </div>
          <p className="archive-subtitle">查看当前运行环境能力与界面外观偏好</p>
        </div>
      </header>

      <Panel
        title="界面外观"
        note="调整卡片尺寸、圆角风格、阴影质感与全局字体，配置自动保存在本地。"
        actions={
          <Button variant="accent" size="sm" onClick={onOpenPrefs}>
            <Icon name="sliders" size={14} />
            外观设置
          </Button>
        }
      >
        <div className="cap-grid">
          <div className="cap-item">
            <span className="cap-label">卡片尺寸</span>
            <span className="cap-value">{UI_PREF_LABELS.cardScale[prefs.cardScale]}</span>
          </div>
          <div className="cap-item">
            <span className="cap-label">圆角风格</span>
            <span className="cap-value">{UI_PREF_LABELS.radius[prefs.radius]}</span>
          </div>
          <div className="cap-item">
            <span className="cap-label">阴影质感</span>
            <span className="cap-value">{UI_PREF_LABELS.depth[prefs.depth]}</span>
          </div>
          <div className="cap-item">
            <span className="cap-label">字体与字号</span>
            <span className="cap-value">
              {UI_PREF_LABELS.fontFamily[prefs.fontFamily]} · {UI_PREF_LABELS.fontSize[prefs.fontSize]}
            </span>
          </div>
        </div>
      </Panel>

      <section className="system-hero" aria-label="默认基准形象">
        <div className="system-base-frame reg-frame">
          <RuntimeMedia
            source={basePortraitSource}
            badge={false}
            emptyTitle="未找到默认形象"
            emptyNote="将 base.webp 置于运行目录即可检视。"
          />
        </div>
        <div className="stack-sm">
          <div className="cluster">
            <Badge tone="accent">{runtimeAvatar?.label ?? 'v1 运行时原图'}</Badge>
            <Badge tone="good">MD5 已核验</Badge>
          </div>
          <h2 className="panel-title">黑岩射手 · 原作人格</h2>
          <p className="prose">
            {runtimeAvatar?.note ?? 'Muse 当前内置基准形象原图，用于无独立封面时的回退展示与本地导入校验。'}
          </p>
          <p className="mono">
            MD5 {runtimeAvatar?.md5 ?? RUNTIME_BASE_MD5} ·{' '}
            {runtimeAvatar ? `${runtimeAvatar.width}×${runtimeAvatar.height}` : RUNTIME_BASE_SIZE} ·{' '}
            {RUNTIME_BASE_BYTES.toLocaleString()} 字节
          </p>
        </div>
      </section>

      <Panel title="运行时能力" note={capsSource}>
        {caps ? (
          <div className="stack">
            <div className="cap-grid">
              {capabilityItems.map((item) => (
                <div key={item.label} className="cap-item">
                  <span className="cap-label">{item.label}</span>
                  <span className="cap-value">{item.value}</span>
                </div>
              ))}
            </div>
            {declaredStates.length > 0 ? (
              <div className="cap-reconcile">
                <span className="cap-label">声明运行时状态明细（按能力矩阵顺序）</span>
                <div className="cluster" style={{ gap: 8 }}>
                  {declaredStates.map((state) => {
                    const mounted = matchedSet.has(state.stateKey)
                    return (
                      <Badge key={state.stateKey} tone={mounted ? 'good' : 'neutral'}>
                        {state.name} ({state.stateKey}) · {mounted ? '已挂载' : '缺媒体'}
                      </Badge>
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
              <ul className="notes-list">
                {caps.notes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <EmptyState title="未获取到能力信息" body="请确认本地后端服务（端口 8787）正在运行。" />
        )}
      </Panel>

      <Panel title="架构与数据说明" note="分层模块化架构，业务领域与基础设施/运行时适配器完全解耦。">
        <p className="prose">
          后端采用六边形分层架构（Ports &amp; Adapters + Repository + UnitOfWork + ActionBus 管道），通过
          server/src/adapters/muse/ 抽象出 MuseRuntimeProvider 接口（工厂注册 LocalMuseProvider / OnlineMuseProvider）。
          SQLite（server/data/studio.db）为唯一权威元数据存储，素材按 UUID 原子写入并计算 SHA-256；
          启用角色仅写入本地快照（providerStatus=local_record），不隐式改写 Muse 运行时头像或长期记忆。
        </p>
      </Panel>
    </div>
  )
}
