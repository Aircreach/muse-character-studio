# server/src — 后端架构与契约总览

本地真后端（Bun + SQLite WAL），采用 **六边形分层架构（Ports & Adapters）+ 垂直领域模块 + 命令管道模式**，完整兼容线上 30 个真实动作与 9 个本地别名。

## 模块分层（高内聚、低耦合）

- `../shared/` — 共享领域内核（`types.ts`、`constants.ts`、`settings-schema.ts`、`contracts.ts`），消除前后端类型与 33 项设定 Schema 重复
- `core/` — 基础设施核心：
  - `errors.ts` — 结构化领域错误体系（`ActionError` / `ValidationError` / `NotFoundError` / `ConflictError`）
  - `crypto.ts` — UUIDv7 / ISO 时间 / SHA-256 / MD5 工具
  - `validation.ts` — 统一 Zod 校验与通用 Schema
  - `action-bus.ts` — **[Command + Registry + Middleware Pipeline]** 动作注册、中间件管道与分发器
  - `container.ts` — **[Composition Root / DI Container]** 装配仓储、存储、媒体解析器、编解码器、Muse 提供器、7 个领域服务与 ActionBus
- `domain/` — 纯领域接口与纯逻辑（零 SQLite/FS 耦合）：
  - `ports/repositories.ts` — **[Repository + UnitOfWork]** 9 张表的仓储接口与事务边界
  - `ports/asset-storage.ts` — **[Adapter/Port]** 素材二进制存储抽象接口
  - `ports/media-inspector.ts` — **[Strategy]** 图片尺寸二进制解析接口
  - `settings-formatter.ts` — 纯函数 `buildSettingsText()`
  - `profile-serializer.ts` — **[Strategy / Codec Registry]** 版本化档案导出/导入编解码注册表（`profile@1` + 兼容旧格式）
- `infrastructure/` — 基础设施具体实现：
  - `sqlite/` — `database.ts`（建表与 `SqliteUnitOfWork`）、`rows.ts`（行映射）、`seed.ts`（种子数据）、`repositories/*.repo.ts`（8 个高内聚仓储）
  - `storage/local-asset-storage.ts` — 原子临时文件写入 + rename 的本地文件存储
  - `media/dimension-parsers.ts` — PNG / GIF / WebP / JPEG 尺寸解析策略
- `adapters/muse/` — **[Adapter + Factory]** Muse 运行时隔离边界（`MuseRuntimeProvider`、`LocalMuseProvider`、`MuseProviderFactory`）
- `modules/` — 7 个垂直业务领域模块（`<domain>.service.ts` + `<domain>.actions.ts`）：
  - `studio/`、`profile/`、`settings/`、`state-def/`、`asset/`、`generation/`、`activation/`
- `transport/` — 独立 HTTP 传输层（`router.ts`、`static-assets.ts`、`server.ts`）
- 兼容门面（保持既有外部 import 路径不断）：`http.ts`、`actions.ts`、`schema.ts`、`seed.ts`、`muse.ts`

## 关键契约（与 Muse 确认一致）

- `getCapabilities()` 是能力矩阵唯一事实来源（`shared_base`，`independentStateAssets=false`，`candidateIdReusable=false`）。
- `activateProfile` 为核心本地业务：仅在事务内写入本地 `activations`（`providerStatus='local_record'`）与 `active_profile`，绝不隐式调用 `avatar.set` 或改写长期记忆。
- 候选与正式素材严格隔离：`status='candidate'` 产物须经 `adoptCandidate` 才进画廊，`discardCandidate` 删除文件。
- 9 张表、30 个线上真实动作与 9 个本地别名契约保持完全向后兼容，详见 `server/BACKEND.md`。
