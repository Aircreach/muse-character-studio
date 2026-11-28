# Muse Character Studio — Full-Stack Architecture Blueprint

本文档记录本次前后端全面架构升级后的模块拓扑、分层职责、设计模式应用及扩展点指南。

---

## 1. 顶层分层总览

```mermaid
flowchart TB
  subgraph Shared["shared/ — Shared Domain Kernel (Zero Dependency)"]
    ST["types.ts"]
    SC["constants.ts"]
    SS["settings-schema.ts (33 Fields SSoT)"]
    SA["contracts.ts (30 Real + 9 Aliases)"]
  end

  subgraph Frontend["client/src/ — Feature-Sliced Modular SPA"]
    FC["core/ (API Transport, Persisted Stores, Theme Registry, Command Registry, Query Hooks)"]
    FU["ui/ (Design Primitives, BrandCard Strategy Registry, Media & Optical Lightbox)"]
    FF["features/ (shell, exhibition, library, workspace/{gallery,settings,generate,references}, system)"]
    FS["styles/ (10 Layered CSS Modules imported by theme.css)"]
  end

  subgraph Backend["server/src/ — Hexagonal / Ports & Adapters"]
    BT["transport/ (HttpRouter, StaticAssetMounts, Bun Server)"]
    BC["core/ (ActionBus + Middleware, Validation, Errors, DI Container)"]
    BM["modules/ (7 Vertical Domain Services + Action Registrars)"]
    BD["domain/ (Repository/UoW/Storage/MediaInspector Ports, ProfileCodecRegistry, SettingsFormatter)"]
    BI["infrastructure/ (SQLite Repos, LocalAssetStorage, Dimension Parsers)"]
    BA["adapters/muse/ (MuseRuntimeProvider, LocalMuseProvider, MuseProviderFactory)"]
  end

  FF --> FU
  FF --> FC
  FU --> FC
  FC --> Shared
  FF --> Shared

  BT --> BC
  BC --> BM
  BM --> BD
  BM --> BA
  BI -.implements.-> BD
  BC -.wires.-> BI
  BC -.wires.-> BA
  BD --> Shared
  BA --> Shared
```

---

## 2. 共享领域内核 (`shared/`)

解决原本后端反向依赖 `client/src/shared.ts` 以及 33 项角色设定字段在前后端 4 处重复声明的问题：

| 文件 | 职责 |
| :--- | :--- |
| `shared/types.ts` | 规范领域实体（Profile、Settings、Asset、StateSlot、Capabilities、View、StudioBackdrop 等） |
| `shared/settings-schema.ts` | **唯一事实来源（SSoT）**：33 项角色设定字段的键名、SQLite 列名、UI 分组（6 组）、标签与输入控件类型 |
| `shared/constants.ts` | 限额常量（`LIMITS`）、合法 MIME 映射（`ALLOWED_MEDIA_MIMES`）、导出格式版本、已审计能力常量 |
| `shared/contracts.ts` | 强类型 RPC 契约 `RealActions`（30）与 `LocalAliasActions`（9） |

---

## 3. 后端架构 (`server/src/`)

将原先 1,164 行的单体 `actions.ts` 与耦合的 SQLite/FS 逻辑重构为高内聚、可测试、可扩展的六边形分层架构：

### 3.1 目录拓扑
- **`core/`**：`errors.ts`（领域错误分层）、`crypto.ts`、`validation.ts`、`action-bus.ts`、`container.ts`（组合根）
- **`domain/`**：`ports/repositories.ts`、`ports/asset-storage.ts`、`ports/media-inspector.ts`、`settings-formatter.ts`、`profile-serializer.ts`
- **`infrastructure/`**：
  - `sqlite/`：`database.ts`（DDL + `SqliteUnitOfWork`）、`rows.ts`、`seed.ts`、`repositories/`（8 个专职仓储：`profile`、`settings`、`state-def`、`asset`、`slot`、`reference`、`activation`、`job`）
  - `storage/local-asset-storage.ts`：原子临时文件写入 + rename 存储适配器
  - `media/dimension-parsers.ts`：PNG / GIF / WebP / JPEG 尺寸解析策略集
- **`adapters/muse/`**：`provider.ts`、`local-provider.ts`、`factory.ts`（`MuseProviderFactory`）
- **`modules/`**：7 个垂直业务模块，每个模块包含 `*.service.ts` 与 `*.actions.ts`：
  - `studio`、`profile`、`settings`、`state-def`、`asset`、`generation`、`activation`
- **`transport/`**：`router.ts`（轻量路由器）、`static-assets.ts`（带路径穿越防护的多挂载静态媒体处理器）、`server.ts`
- **兼容门面**：`http.ts`、`actions.ts`、`schema.ts`、`seed.ts`、`muse.ts` 全部保留向后兼容导出

### 3.2 应用的设计模式（按真实扩展需求选型）
| 模式 | 落地位置 | 解决的问题与扩展价值 |
| :--- | :--- | :--- |
| **Ports & Adapters (Hexagonal)** | `domain/ports/*` + `infrastructure/*` + `adapters/muse/*` | 业务服务零依赖 SQLite/FS/具体 Muse 实现，支持内存测试与未来替换 S3/R2 或线上 Provider |
| **Repository + Unit of Work** | `infrastructure/sqlite/repositories/*` + `SqliteUnitOfWork` | 收敛 SQL 散落问题；多步写操作（建卡、复制、删卡、导入、采纳、激活）全部包入原子事务 |
| **Command + Registry + Middleware Pipeline** | `core/action-bus.ts` | 30+9 动作按领域模块声明式注册，支持无侵入挂载日志、鉴权、审计、耗时监控等中间件 |
| **Strategy + Registry** | `MediaInspector`、`ProfileCodecRegistry`、`StaticAssetMounts` | 新增图片格式解析（如 AVIF）、导出格式 `profile@2` 或新静态资源挂载点均符合开闭原则（OCP） |
| **Factory + Registry** | `MuseProviderFactory` (`adapters/muse/factory.ts`) | 按环境模式动态创建 `local` / `online` / 自定义 `MuseRuntimeProvider` |
| **Composition Root (DI)** | `createStudioContainer` (`core/container.ts`) | 单一装配点注入全部依赖，测试可直接注入 `:memory:` DB 与 Mock Provider |

---

## 4. 前端架构 (`client/src/`)

将原先 1,460 行的 `Workspace.tsx`、832 行的 `App.tsx`、503 行的 `PreviewDialog.tsx`、422 行的 `ProfileCard.tsx` 以及 4,015 行的 `theme.css` 拆分为清晰的四层模块化架构：

### 4.1 四层目录结构
1. **`core/`（应用基座）**
   - `api/`：`ActionTransport` 接口与 `HttpActionTransport`（含 File→base64 编码）、`studioKeys` 统一查询键工厂
   - `store/`：`createPersistedStore` 外部状态工厂、`theme.store.ts`（`THEME_REGISTRY` 主题注册表 + ViewTransition 光波动画）、`ui-prefs.store.ts`、`notices.store.ts`（消除 toast/notices 逐层透传）
   - `commands/`：`CommandRegistry` 统一命令注册中心（驱动 `⌘K` 面板）
   - `hooks/`：`useStudioQueries`（统一 `useStudioOverview` / `useRuntimeMediaMap` / `useProfileDetail`，消除 `App` 与 `Workspace` 的重复查询转换）、`useDraft`、`useScrollProgress`、`useMediaQuery`
   - `utils/`：`tags.ts`、`download.ts`、`format.ts`
2. **`ui/`（无业务领域知识的设计系统原语）**
   - `icons.tsx`、`primitives.tsx`、`ConfirmDialog.tsx`、`BackdropSwitcher.tsx`
   - `brand-card/`：按主题拆分的 `BlackRockCardFace` / `NocturneCardFace` / `DaylightCardFace` + 策略分发 `BrandCardFace`、`BrandCardSpinner`、`BrandCardHeaderIcon`
   - `media/`：`media-source.ts`、`RuntimeMedia.tsx`、`SplitCompareStage.tsx`、`useOpticalViewport.ts`（1×–4× 缩放平移引擎）、`VideoTransportDock.tsx`（定制毛玻璃视频播控条）、`PreviewDialog.tsx`
3. **`features/`（垂直功能切片）**
   - `shell/`：`Shell`、`NoticePopover`、`CommandPalette`、`UiPrefsDrawer`
   - `exhibition/`：`ExhibitionHome`、`StageHeadline`、`StageStateRail`、`BlackRockEmbers`、`useStageParallax`
   - `library/`：`LibraryView`、`ActivePlinth`、`ProfileCard`、`useCardFlipStage`（4 态 3D 翻面状态机）、`AddProfileCard`、`ArchiveIndexView`、`ProfileFormModal`（统一新建与编辑弹窗）
   - `workspace/`：`Workspace`（精简为 ~230 行协调器）、`useWorkspaceMutations`、`MonographSpine`、`ProfileManageDrawer`，及四大独立子模块：`gallery/`（`GalleryChapter`、`LoupeCarousel`、`FilmstripDeck`、`StateExifBar`、`ContactSheetGrid`、`GalleryCard`、`useLoupeNavigation`）、`settings/`（`SettingsForm`、`ChapterStrip`、`CustomFieldsSection`、`SettingsPreviewModal`）、`generate/`、`references/`
   - `system/`：`SystemView`
4. **`styles/`（10 个分层样式模块）**
   - `theme.css` 仅作为入口清单，按精确层叠顺序导入：`tokens.css` → `themes.css` → `base.css` → `shell.css` → `exhibition.css` → `archive.css` → `workspace.css` → `system.css` → `primitives.css` → `responsive.css`

### 4.2 应用的设计模式
| 模式 | 落地位置 | 解决的问题与扩展价值 |
| :--- | :--- | :--- |
| **Strategy / Registry** | `THEME_REGISTRY` + `BrandCardFace` (`FACE_STRATEGIES`) | 新增第四套视觉世界只需注册主题配置与卡面组件，无需改动任何 `if/else` 业务分支 |
| **Command + Registry** | `CommandRegistry` (`core/commands/`) | 任意功能模块均可向 `⌘K` 命令面板注册自定义命令提供器 |
| **Observer / External Store Factory** | `createPersistedStore` + `notices.store.ts` | 基于 React 19 `useSyncExternalStore` 的零 Provider 嵌套响应式外部状态，自动同步 localStorage 与 DOM `data-*` |
| **State Machine (FSM)** | `useCardFlipStage` (`idle → entering → live → leaving`) | 将卡片 3D 翻面动效、计时器生命周期与视频预热从渲染组件彻底剥离 |
| **Adapter / Transport Strategy** | `ActionTransport` + `HttpActionTransport` | 前端 API 客户端与底层传输解耦，支持测试注入内存 Transport 或未来切换线上 Artifact Runtime Transport |

---

## 5. 架构重构修复的既有缺陷

1. 修复了 `server/src/adapters/muse/provider.ts` 与 `local-provider.ts` 相对路径越界导致的 `TS2307` 编译错误（统一指向 `shared/`）。
2. 修复了 `insertAssetRowWithId` 类型遗漏 `'generated'` 导致的 `TS2322` 编译错误。
3. 修复了复制角色卡共享基础素材时无法激活的问题（`ActivationService` 改为 `requireUsableAsset`）。
4. 修复了 `useDraft` 在 `clear()` 时未同步重置内存状态、以及 `profileId` / `stateKey` 切换时未重新加载草稿的问题。
5. 清理了废弃孤立组件 `Hero.tsx` 与重复的 `CreateProfileModal` / `ProfileEditModal` / `BackdropSwitcher` / `runtimeAssets` 映射逻辑。
