import { BrandCardSpinner } from './brand-card'

export function ExhibitionSkeleton() {
  return (
    <section className="exhibit-stage skel-exhibition" aria-label="正在开启展厅" role="status">
      <div className="perspective-floor" aria-hidden />
      <div className="horizon-beam" aria-hidden />
      <div className="stage-vignette" aria-hidden />

      <div className="skel-exhibit-center">
        <BrandCardSpinner size="lg" label="INITIALIZING EXHIBITION // 正在开启展厅" />
        <div className="loading-dots" aria-hidden>
          <span />
          <span />
          <span />
        </div>
      </div>

      <div className="skel-exhibit-headline" aria-hidden>
        <div className="skel-block" style={{ width: 164, height: 14 }} />
        <div className="skel-block" style={{ width: 256, height: 50, borderRadius: 'var(--radius-md)' }} />
        <div className="skel-block" style={{ width: 212, height: 18 }} />
        <div className="cluster" style={{ gap: 10, marginTop: 4 }}>
          <div className="skel-block" style={{ width: 112, height: 36 }} />
          <div className="skel-block" style={{ width: 112, height: 36 }} />
        </div>
      </div>

      <div className="skel-exhibit-rail" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="skel-block skel-rail-pill" />
        ))}
      </div>

      <div className="exhibit-bottom skel-exhibit-bottom" aria-hidden>
        <div className="cluster" style={{ gap: 8 }}>
          <div className="skel-block" style={{ width: 92, height: 28 }} />
          <div className="skel-block" style={{ width: 92, height: 28 }} />
        </div>
        <div className="cluster" style={{ gap: 12 }}>
          <div className="skel-block" style={{ width: 120, height: 14 }} />
          <div className="skel-block" style={{ width: 72, height: 26 }} />
        </div>
      </div>
    </section>
  )
}

export function ArchiveSkeleton() {
  return (
    <div className="archive-canvas skel-root" role="status" aria-label="正在载入角色档案">
      <div className="archive-backdrop" aria-hidden>
        <div className="archive-skylight" />
        <div className="archive-grid-mesh" />
        <div className="archive-floor-plane" />
      </div>

      <header className="archive-header" aria-hidden>
        <div className="archive-masthead">
          <div className="skel-block" style={{ width: 184, height: 12 }} />
          <div className="cluster" style={{ gap: 12, marginTop: 6 }}>
            <div className="skel-block" style={{ width: 216, height: 28 }} />
            <div className="skel-block" style={{ width: 76, height: 18 }} />
          </div>
        </div>
        <div className="archive-controls">
          <div className="archive-toolbar-dock skel-toolbar-dock">
            <div className="skel-block" style={{ width: 190, height: 32 }} />
            <div className="skel-block" style={{ width: 112, height: 32 }} />
            <div className="skel-block" style={{ width: 112, height: 32 }} />
            <div className="skel-block" style={{ width: 96, height: 32 }} />
          </div>
        </div>
      </header>

      <div className="archive-scroll" aria-hidden>
        <section className="active-plinth skel-plinth">
          <div className="plinth-hit skel-plinth-hit">
            <div className="plinth-alcove skel-block" />
            <div className="plinth-body">
              <div className="cluster" style={{ gap: 8 }}>
                <div className="skel-block" style={{ width: 78, height: 20, borderRadius: 999 }} />
                <div className="skel-block" style={{ width: 112, height: 14 }} />
              </div>
              <div className="skel-block" style={{ width: 210, height: 26, marginTop: 4 }} />
              <div className="skel-block" style={{ width: '72%', height: 14, marginTop: 4 }} />
            </div>
            <div className="plinth-wing">
              <div className="plinth-wing-meta">
                <div className="skel-block" style={{ width: 128, height: 18 }} />
                <div className="skel-block" style={{ width: 88, height: 28 }} />
              </div>
            </div>
          </div>
        </section>

        <div className="vault-section-rail">
          <div className="vault-rail-left">
            <div className="skel-block" style={{ width: 128, height: 16 }} />
            <span className="vault-rail-line" />
          </div>
          <div className="vault-rail-right">
            <div className="skel-block" style={{ width: 108, height: 24, borderRadius: 999 }} />
            <div className="skel-block" style={{ width: 78, height: 26 }} />
          </div>
        </div>

        {/* Reuses exact .wall-grid so S/M/L (html[data-card-scale]) & mobile breakpoints stay 100% in sync */}
        <div className="wall-grid">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skel-plate">
              <div className="plate-top-meta">
                <div className="skel-block" style={{ width: 96, height: 14 }} />
                <div className="skel-block" style={{ width: 42, height: 12 }} />
              </div>
              <div className="plate-stage-zone">
                <div className="skel-block skel-plate-media" />
                <div className="skel-plate-plaque">
                  <div className="skel-block" style={{ width: '64%', height: 14 }} />
                  <div className="skel-block skel-plate-desc" style={{ width: '90%', height: 12 }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function WorkspaceCanvasSkeleton() {
  return (
    <div className="stack" style={{ gap: 16 }} role="status" aria-label="正在加载角色画廊">
      <div className="loupe-bar" aria-hidden>
        <div className="skel-block" style={{ width: 184, height: 32 }} />
        <div className="loupe-bar-right">
          <div className="skel-block" style={{ width: 86, height: 30 }} />
          <div className="skel-block" style={{ width: 86, height: 30 }} />
          <div className="skel-block" style={{ width: 66, height: 26, borderRadius: 999 }} />
        </div>
      </div>

      <div className="loupe-carousel" data-has-left="true" data-has-right="true" aria-hidden>
        <div className="loupe-stage-box skel-block skel-loupe-stage">
          <BrandCardSpinner size="md" label="LOADING MONOGRAPH // 正在载入画廊" />
        </div>
      </div>

      <div className="filmstrip-deck" aria-hidden>
        <div className="filmstrip">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="film-tile skel-film-tile">
              <div className="film-thumb skel-block" style={{ border: 0, borderRadius: 0 }} />
              <div className="film-label">
                <div className="skel-block" style={{ width: 48, height: 11 }} />
                <div className="skel-block" style={{ width: 6, height: 6, borderRadius: 999 }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="state-exif-bar" aria-hidden>
        <div className="stack-sm">
          <div className="cluster" style={{ gap: 8 }}>
            <div className="skel-block" style={{ width: 72, height: 20, borderRadius: 999 }} />
            <div className="skel-block" style={{ width: 132, height: 14 }} />
          </div>
          <div className="skel-block" style={{ width: 116, height: 20, marginTop: 4 }} />
          <div className="skel-block" style={{ width: '84%', height: 14, marginTop: 2 }} />
        </div>
        <div className="stack-sm">
          <div className="skel-block" style={{ width: 76, height: 11 }} />
          <div className="skel-block" style={{ width: 148, height: 15 }} />
          <div className="skel-block" style={{ width: 88, height: 11, marginTop: 6 }} />
          <div className="skel-block" style={{ width: 118, height: 15 }} />
        </div>
      </div>
    </div>
  )
}

export function WorkspaceSkeleton() {
  return (
    <div className="monograph-shell skel-root" role="status" aria-label="正在加载角色详情">
      <aside className="monograph-spine" aria-hidden>
        <div className="spine-top">
          <div className="spine-back-row">
            <div className="skel-block" style={{ width: 108, height: 20 }} />
            <div className="cluster" style={{ gap: 6 }}>
              <div className="skel-block" style={{ width: 24, height: 24 }} />
              <div className="skel-block" style={{ width: 24, height: 24 }} />
            </div>
          </div>

          <div className="stack-sm">
            <div className="skel-block" style={{ width: 54, height: 20, borderRadius: 999 }} />
            <div className="spine-identity">
              <div className="skel-block" style={{ width: 60, height: 70, borderRadius: 'var(--radius-md)' }} />
              <div className="stack-sm" style={{ gap: 8, paddingTop: 2 }}>
                <div className="skel-block" style={{ width: '82%', height: 24 }} />
                <div className="skel-block" style={{ width: '56%', height: 14 }} />
              </div>
            </div>
            <div className="skel-block" style={{ width: '92%', height: 14, marginTop: 4 }} />
            <div className="cluster" style={{ gap: 6, marginTop: 2 }}>
              <div className="skel-block" style={{ width: 44, height: 20 }} />
              <div className="skel-block" style={{ width: 44, height: 20 }} />
            </div>
          </div>

          <div className="action-row">
            <div className="skel-block" style={{ flex: 1, height: 32 }} />
            <div className="skel-block" style={{ width: 78, height: 32 }} />
          </div>

          <div className="spine-nav">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skel-block" style={{ width: '100%', height: 42 }} />
            ))}
          </div>
        </div>

        <div className="spine-foot">
          <div className="cluster" style={{ gap: 8 }}>
            <div className="skel-block" style={{ width: 26, height: 26, borderRadius: 999 }} />
            <div className="skel-block" style={{ width: 38, height: 13 }} />
          </div>
          <div className="skel-block" style={{ width: 68, height: 13 }} />
        </div>
      </aside>

      <div className="monograph-canvas">
        <WorkspaceCanvasSkeleton />
      </div>
    </div>
  )
}

export function SystemCapsSkeleton() {
  return (
    <div className="stack" role="status" aria-label="正在检测运行时能力">
      <div className="sys-cap-grid">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="skel-block" style={{ height: 82, borderRadius: 'var(--radius-md)' }} />
        ))}
      </div>
    </div>
  )
}

export function SystemPageSkeleton() {
  return (
    <div className="system-canvas skel-root" role="status" aria-label="正在载入系统诊断">
      <div className="system-backdrop" aria-hidden>
        <div className="system-skylight" />
        <div className="system-grid-mesh" />
      </div>

      <header className="archive-header" aria-hidden>
        <div className="archive-masthead">
          <div className="skel-block" style={{ width: 210, height: 12 }} />
          <div className="cluster" style={{ gap: 12, marginTop: 6 }}>
            <div className="skel-block" style={{ width: 230, height: 28 }} />
            <div className="skel-block" style={{ width: 96, height: 20, borderRadius: 999 }} />
          </div>
        </div>
        <div className="archive-controls">
          <div className="archive-toolbar-dock skel-toolbar-dock">
            <div className="skel-block" style={{ width: 112, height: 32 }} />
            <div className="skel-block" style={{ width: 92, height: 32 }} />
          </div>
        </div>
      </header>

      <div className="system-scroll" aria-hidden>
        <section className="system-hero">
          <div className="system-base-frame skel-block" />
          <div className="system-hero-body">
            <div className="cluster" style={{ gap: 8 }}>
              <div className="skel-block" style={{ width: 96, height: 20, borderRadius: 999 }} />
              <div className="skel-block" style={{ width: 82, height: 20, borderRadius: 999 }} />
            </div>
            <div className="skel-block" style={{ width: 240, height: 28, marginTop: 6 }} />
            <div className="skel-block" style={{ width: '78%', height: 14, marginTop: 4 }} />
            <div className="cluster" style={{ gap: 8, marginTop: 8 }}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skel-block" style={{ width: 112, height: 24 }} />
              ))}
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div className="stack-sm">
              <div className="skel-block" style={{ width: 120, height: 18 }} />
              <div className="skel-block" style={{ width: 280, height: 13 }} />
            </div>
            <div className="skel-block" style={{ width: 98, height: 30 }} />
          </div>
          <div className="panel-body">
            <div className="sys-pref-grid">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skel-block" style={{ height: 86, borderRadius: 'var(--radius-md)' }} />
              ))}
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div className="stack-sm">
              <div className="skel-block" style={{ width: 136, height: 18 }} />
              <div className="skel-block" style={{ width: 240, height: 13 }} />
            </div>
          </div>
          <div className="panel-body">
            <SystemCapsSkeleton />
          </div>
        </section>
      </div>
    </div>
  )
}

/** Backwards-compatible alias for inline capabilities panel skeleton */
export const SystemSkeleton = SystemCapsSkeleton
