# StudGoon - 开发进度

## 项目信息
- **技术栈**: Vite + Preact + HTM + Tailwind CSS (前端) / Express 5 + PostgreSQL (后端)
- **开始日期**: 2026-04-27
- **最后更新**: 2026-05-13

## 里程碑

### M1: V3 商品图批量商业交付稳定化 ✅
- **日期**: 2026-05-06 ~ 2026-05-12
- **摘要**: 完成了 TaskQueue IndexedDB 硬化、商品图模板入口整理、批量出图任务看板、真实接单视角质检升级、Vite chunk 优化
- **P0-1**: TaskQueue IndexedDB 硬化 ✅
- **P0-2**: 商品图模板入口整理 ✅
- **P0-3**: 批量出图任务看板增强 ✅
- **P0-4**: 真实接单视角质检升级 ✅
- **P0-5**: Vite chunk 优化 ✅
- **P1-1**: 客户视角质检交付闭环 ✅ — 接入交付摘要、最终清单、manifest、Markdown、交付包前端卡片、单测与 E2E
- **提交**: P1-1 已提交为 f291adc；P0/M2 基础提交为 c0f5445

### M2: Mini-Agent 引擎 (Phase 1) ✅
- **日期**: 2026-05-12
- **摘要**: 基于 Toonflow Multi-Agent 架构，创建 DirectorAgent → WriterAgent → StoryboardAgent 三级短剧流水线
- **P1-2**: Agent 接入工作台 UI ✅ — 输入/类型/集数选择/一键创作/三阶段进度/结果折叠面板已接入 V3 工作台与旧版 workflow，并持久化到当前项目的 `shortDramaAgent`
- **P1-3**: Agent 结果转入项目 ✅ — 一键把 Mini-Agent 输出转换为项目角色、待生图资产任务、剧本场景和分镜板，重复转入会替换上一版 Agent 托管脚本/分镜，避免堆重复内容
- **P1-4**: Agent 分镜自动预检入队 ✅ — 转入项目后按本次 import 范围预检分镜 prompt/角色/已有资产，自动提交可生成分镜到 TaskQueue，并在 Agent 面板展示入队摘要
- **修改文件**: `js/agents/DirectorAgent.js`, `WriterAgent.js`, `StoryboardAgent.js`, `index.js`, `prompts/*.js`, `js/handlers/handlersShortDramaAgent.js`, `js/render/renderShortDramaAgent.js`, `js/v3/renderWorkflowV3.js`
- **测试**: `tests/agents.test.js`、`tests/shortDramaAgentUi.test.js`、`tests/shortDramaProjectAdapter.test.js`、`tests/taskQueue.test.js`、`tests/e2e/production-autopilot.spec.js` 覆盖 Agent 流水线、持久化 UI、项目导入映射、分镜预检入队和工作台可见性
- **提交**: P1-2 已提交为 a0689c5；P1-3 已提交为 0aa39c3；P1-4 待本轮提交

### M3: 商品图接单区商用自助化 V2 ✅
- **日期**: 2026-05-13
- **摘要**: 围绕“客户一看就懂、用户一键导出、成图一眼筛选”的接单区体验，补齐橱窗 HTML、傻瓜筛选、作品库、客户沟通话术和批量成本/重试提示。
- **P1-1**: 客户橱窗 HTML 导出 ✅ — `renderProductStorefrontHtml()` 生成无外部依赖的独立接单橱窗 HTML，前端新增导出入口。
- **P1-2**: 成图后筛选傻瓜化 ✅ — 新增“推荐展示 / 可直接下载交付 / 建议重跑 / 不建议给客户看”四象限看板。
- **P1-3**: 商品图作品库 ✅ — 按电商主图、海报、摄影、电影感、插画/动漫、线稿、服装等类别收录成图，并支持导出 JSON。
- **P1-4**: 接单沟通话术 ✅ — 新增需求确认、报价说明、补资料提醒、交付说明、重跑/修改规则，可复制给客户。
- **P1-5**: 批量成本/重试提示 ✅ — 在批量生成区展示预计任务数、建议批次、重试候选和 imge-2 低价模式说明。
- **提交**: 待本轮提交

---

## 当前状态

- **测试**: 17 个测试文件 / 163 个测试用例 — 全部通过 ✅；本轮商品图 E2E 1/1 通过 ✅
- **构建**: `npm.cmd run build` 通过 ✅；仍有既有 `app-comic` 526.09 kB chunk 警告，保留为后续拆包技术债
- **工作区**: 商品图接单区商用自助化 V2 已验证，待本轮提交

---

## API Key 与凭证
> ⚠️ 本节追踪 API Key 的使用位置。绝不写入实际 Key 值。

| 服务 | 配置文件 | 环境变量 | 状态 |
|------|---------|---------|------|
| DeepSeek | `.env` | `VITE_DEEPSEEK_API_KEY` | ✅ 已配置 |
| OpenAI | `.env` | `VITE_OPENAI_API_KEY` | ✅ 已配置 |
| RunningHub | `.env` | `VITE_RUNNINGHUB_API_KEY` | ✅ 已配置 |
| 后端代理密钥 | `backend/services/proxySecrets.js` | — | ✅ 已配置 |
| Stripe | `backend/services/billing.js` | — | ✅ 已配置 |

> 2026-05-12 live 压测说明：本地 `.env` 当前只含 `VITE_API_PROVIDER` / `VITE_API_MODE`，RunningHub Key 通过一次性进程环境变量提供，未写入 `.env`、代码、测试或进度记录。

---

## 需手动操作事项
> AI 无法执行、需要用户手动操作的事项。

- [x] 将 Mini-Agent 引擎集成到工作台 UI（V3 工作台 + 旧版 workflow 已接入并验证）
- [x] 将 Mini-Agent 结果转入项目角色、剧本、分镜和待生图资产任务
- [x] 将 Mini-Agent 转入后的分镜自动预检并提交到批量生图队列
- [ ] 修复 render/handler 链的 18 个循环引用（已诊断，需要深度重构）
- [ ] 部署前确认生产环境 `.env` 配置完整

---

## 已知问题与技术债

| # | 问题 | 严重度 | 状态 |
|---|------|--------|------|
| 1 | 18 个循环引用（render/handler 链） | 🟡 | 待处理 |
| 2 | app-comic chunk 超过 500kB | 🟡 | 当前 526.09kB，构建通过但 Vite 提示拆包警告 |
| 3 | Mini-Agent 入队后仍缺少独立的短剧交付包质量门 | 🟡 | 已自动预检入队，下一阶段可做 Agent 产物质检/重跑策略 |
| 4 | V2 升级路线 Phase 2-6 未开始 | 🟢 | 后续规划 |
| 5 | 商品图 live 压测样张尚未进入正式展示图库 | 🟢 | 已有 3 张本地样图，目录在 `local-artifacts/runninghub-live-pressure/2026-05-12T14-44-21-581Z`，不提交仓库 |

---

## 变更日志

### 2026-05-13
- 商品图接单区商用自助化 V2：新增橱窗 HTML 导出、客户沟通话术包、成图四象限筛选看板、商品图作品库、批量成本/重试提示，并在商品图工作台接入导出/复制按钮。
- `ProductDelivery` 新增 `renderProductStorefrontHtml()`、`buildProductClientConversationPack()`、`renderProductClientConversationMarkdown()`；导出内容会复用交付包敏感信息扫描/脱敏逻辑，不写入或输出真实 API Key。
- `ProductQuality` 新增 `buildProductDisplayDecisionBoard()`、`buildProductImagePortfolioLibrary()`、`estimateProductBatchCost()`；覆盖推荐展示、可下载、重跑、隐藏分组和作品库分类。
- 前端新增 “成图筛选看板 / 批量成本提示 / 商品图作品库 / 客户沟通话术” 面板，并新增橱窗 HTML、作品库 JSON、整套话术、补资料提醒导出/复制入口。
- 验证通过 `node --check js/product/ProductDelivery.js`、`node --check js/product/ProductQuality.js`、`node --check js/render/renderProductImages.js`、`node --check js/app.js`、`npm.cmd test -- tests/productDelivery.test.js tests/productQuality.test.js`、`npm.cmd run test:e2e -- tests/e2e/product-images.spec.js`、`npm.cmd run build`、`git diff --check`、`npm.cmd test`。构建仍有既有 `app-comic` 526.09 kB chunk 警告；本轮未写入、输出或提交任何真实 API Key。
- 当前位置：商品图接单区已进入“商用交付工具闭环”阶段；本轮 5 项计划已全部完成。下一步建议单独处理 `app-comic` 拆包警告，或继续做商品图真实样张入库/橱窗截图导出。

### 2026-05-12
- 商品图真实 API 连续出图压测：使用 RunningHub `imge-2` 低价文生图端点完成 3/3 连续商品图生成，成功率 100%，平均耗时约 137 秒；样张包括护肤瓶白底、冷萃咖啡生活方式图、耳机电商图，均返回 PNG 并保存到 `local-artifacts/runninghub-live-pressure/2026-05-12T14-44-21-581Z`。本次 Key 只通过临时进程环境变量提供，未写入、输出或提交任何真实 API Key。
- P1-4: `automation.js` 新增 `preflightStoryboardGeneration()` 和 `queueStoryboardGeneration()`，按 importId/storyboardId/panelIds 限定分镜范围，统计 ready/已覆盖/缺 prompt/缺角色/阻塞，并复用 `batchGenerateFromStoryboard()` 入队。
- P1-4: Agent “转入项目”流程现在会自动把本次导入的可生成分镜提交到 TaskQueue，导入摘要记录 `queued/before/after/queueStatus`，面板展示“已入队 N/M 个分镜”和阻塞数量。
- P1-4: 扩展 `tests/shortDramaProjectAdapter.test.js` 与 `tests/shortDramaAgentUi.test.js`；验证通过 `node --check js/automation.js`、`node --check js/handlers/handlersShortDramaAgent.js`、`node --check js/render/renderShortDramaAgent.js`、`npm.cmd test -- tests/shortDramaProjectAdapter.test.js tests/shortDramaAgentUi.test.js tests/taskQueue.test.js`、`npm.cmd test`、`npm.cmd run test:e2e`、`npm.cmd run build`。本轮未写入、输出或提交任何真实 API Key。
- P1-3: 新增 `shortDramaProjectAdapter`，把 Mini-Agent 输出标准化写入项目角色、角色待生图资产、剧本 scenes 和分镜 panels；导入摘要写回 `project.shortDramaAgent.projectImport`。
- P1-3: Agent 面板新增“转入项目/重新转入项目”入口和导入摘要；导入后跳转分镜板，重复导入会替换上一版 Agent 托管脚本/分镜与未完成资产任务，避免重复堆积。
- P1-3: 新增 `tests/shortDramaProjectAdapter.test.js`，扩展 `tests/shortDramaAgentUi.test.js` 和 E2E 断言；验证通过 `node --check js/agents/shortDramaProjectAdapter.js`、`node --check js/handlers/handlersShortDramaAgent.js`、`node --check js/render/renderShortDramaAgent.js`、`npm.cmd test -- tests/shortDramaProjectAdapter.test.js tests/shortDramaAgentUi.test.js tests/agents.test.js`、`npm.cmd test`、`npm.cmd run test:e2e`、`npm.cmd run build`。本轮未写入、输出或提交任何真实 API Key。
- P1-2: Mini-Agent UI 接入 V3 工作台与旧版 workflow，新增 `handleRunShortDramaPipeline()`，运行状态和结果持久化到当前项目的 `shortDramaAgent`，避免 `renderAll()` 后结果丢失。
- P1-2: 新增短剧 Agent 面板渲染模块，支持待创作/运行中/已生成/失败状态、输入表单、阶段进度、节拍表/剧本/分镜折叠结果，并对用户输入与 Agent 文本做 HTML 转义。
- P1-2: 新增 `tests/shortDramaAgentUi.test.js` 与 E2E 可见性断言；验证通过 `node --check js/handlers/handlersShortDramaAgent.js`、`node --check js/render/renderShortDramaAgent.js`、`node --check js/render/renderWorkflow.js`、`node --check js/app.js`、`node --check js/v3/renderWorkflowV3.js`、`npm.cmd test -- tests/shortDramaAgentUi.test.js tests/agents.test.js`、`npm.cmd test`、`npm.cmd run test:e2e`、`npm.cmd run build`。本轮未写入、输出或提交任何真实 API Key。
- P1-1: 客户视角质检交付闭环补齐到商品图交付摘要、最终交付清单、manifest、客户交付包、Markdown 导出和交付包前端卡片；最终清单新增 `client_perspective` 强闸门，要求客户可接单率 ≥80% 且客户均分 ≥70。
- P1-1: manifest 顶层输出完整 `clientPerspective` 报告，每张 shot 输出 `clientScore` 与 `clientChecks`，用于后续自动筛图、重跑和交付审查。
- P1-1: 验证通过 `node --check js/product/ProductDelivery.js`、`node --check js/render/renderProductImages.js`、`npm.cmd test -- tests/productDelivery.test.js tests/productQuality.test.js tests/agents.test.js`、`npm.cmd run test:e2e -- tests/e2e/product-images.spec.js`、`npm.cmd test`、`npm.cmd run build`、`npm.cmd run test:e2e`；本轮未写入、输出或提交任何真实 API Key。
- P0-4: 新增客户视角评估维度（visual_appeal/brief_fidelity/platform_fit），新增 `buildProductClientPerspectiveReport()`
- P0-4: 集成 Client Perspective 面板到商品图工作台
- P0-5: 诊断 18 个循环引用，将 comicExport.js 改为动态 import
- P0-5: 拆分 app-comic-export 独立 chunk，app-comic 降至 496kB
- Phase 1: 创建 DirectorAgent、WriterAgent、StoryboardAgent（含 fallback 机制）
- Phase 1: 创建 3 个 Agent System Prompt 模板 + 编排入口 `runShortDramaPipeline()`
- 新增测试: `tests/agents.test.js` (8 用例), `tests/productQuality.test.js` (+3 用例)
- 全量 154 测试通过，构建零警告

### 2026-05-12 (更早)
- 商品图批量出图任务看板 V3
- 商品图模板入口整理 V3
- 商品图批量队列存储稳定化 V3
- 交付安全与密钥存储语义收紧
- 商品图交付前最终检查清单 V1
- 商品图真实接单流程模拟 V1
- 商品图接单橱窗页 V1
- 商品图商业质量评分 V2 与展示图库 V2
- 商品图商业化 Benchmark V2 live 扩容
- 商品图批量生产安全阀
- 商品图客户报价材料增强

### 2026-05-13
- 商品图接单工作台 UX 简化 V1：将首屏“模板启动区”重构为“商品接单向导”，用户打开页面先看到三条明确路径：快速做一套商品图、套用一个接单案例、自己填产品信息。
- 页面结构调整为“接单向导 -> 接单流程 -> 三栏工作台 -> 端到端验收 -> 可选参考区”，把商品模板图库和真实样例库下移到主工作台之后，减少首次使用时的入口干扰。
- 更新 `tests/e2e/product-images.spec.js`，新增向导、参考区和工作台排序断言；保留原有 `productSamplePackSelect`、`btnProductApplySamplePack`、`productShowcaseExampleSelect`、`btnProductApplyExample` 操作链。
- 验证通过 `node --check js/render/renderProductImages.js`、`npm.cmd run test:e2e -- tests/e2e/product-images.spec.js`、`npm.cmd run build`。构建通过但仍有既有 `app-comic` 502.79 kB chunk 警告，后续可单独拆包处理。
- 当前位置：商品图接单页进入“可用性整理”阶段；本轮完成首屏入口降噪，下一步建议继续做真实预览走查和术语精简，不涉及任何真实 API Key 写入、输出或提交。
- 商品图接单页新手降噪 V2：首屏改为“不会用就从这里开始”，主入口文案变为“就用这个模板开始 / 套用这个案例 / 去填客户商品资料”；主表单改名为“客户商品资料”，将商品名、品类、卖点、外观、品牌调性、目标人群和参考图前置。
- 高级模型和单张图用途折叠到“高级设置：模型和单张图用途”，右侧模块文案从 Prompt/Quality Gate/Commercial Quality 等工程词改为“出图前提示词检查 / 成图和下载 / 能不能交付 / 接单展示质量 / 客户看到后的效果”。
- 更新 `tests/e2e/product-images.spec.js`，新增高级设置展开 helper，验证折叠后的模型、用途模板和模板层仍可操作；验证通过 `node --check js/render/renderProductImages.js`、`npm.cmd run test:e2e -- tests/e2e/product-images.spec.js`、`npm.cmd run build`。构建通过但仍有既有 `app-comic` 503.86 kB chunk 警告。本轮未写入、输出或提交任何真实 API Key。
- 商品图 Web 端成图预览 V1：在接单向导和三栏工作台之间新增“Web 端成图预览”，把真实成图、网页主图、接单标题、推荐套餐、橱窗状态和 4-6 张预览作品集中展示；未出图时显示网页占位稿，出图后自动替换成真实图片，并提供“查看单张方案 / 查看交付检查”跳转。
- 更新 `tests/e2e/product-images.spec.js`，覆盖 Web 预览可见性、empty/partial/ready 状态入口、预览项数量、真实图标记、流程区 -> Web 预览 -> 工作台排序，以及生成方案后的预览项稳定性。
- 验证通过 `node --check js/render/renderProductImages.js`、`node --check tests/e2e/product-images.spec.js`、`npm.cmd run test:e2e -- tests/e2e/product-images.spec.js`、`npm.cmd run build`、`git diff --check`。构建通过但仍有既有 `app-comic` 515.51 kB chunk 警告；本轮未写入、输出或提交任何真实 API Key。
- 当前位置：商品图接单页进入“客户可视化预览”阶段；最新完成的是 Web 端预览闭环。剩余建议：单独拆分商品图/漫画 chunk，继续优化真实成图后的橱窗首屏截图和导出 HTML 预览。
