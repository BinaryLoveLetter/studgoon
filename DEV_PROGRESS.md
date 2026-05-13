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
- **P1-5**: Agent 产物质检与重跑策略 ✅ — 转入项目前评估导演节拍、剧本结构、分镜可生成性、角色/风格连续性，阻断严重产物并展示重跑建议
- **修改文件**: `js/agents/DirectorAgent.js`, `WriterAgent.js`, `StoryboardAgent.js`, `index.js`, `prompts/*.js`, `js/handlers/handlersShortDramaAgent.js`, `js/render/renderShortDramaAgent.js`, `js/v3/renderWorkflowV3.js`
- **测试**: `tests/agents.test.js`、`tests/shortDramaAgentUi.test.js`、`tests/shortDramaProjectAdapter.test.js`、`tests/taskQueue.test.js`、`tests/e2e/production-autopilot.spec.js` 覆盖 Agent 流水线、持久化 UI、项目导入映射、分镜预检入队和工作台可见性
- **提交**: P1-2 已提交为 a0689c5；P1-3 已提交为 0aa39c3；P1-5 待本轮提交

### M3: 商品图接单区商用自助化 V2 ✅
- **日期**: 2026-05-13
- **摘要**: 围绕"客户一看就懂、用户一键导出、成图一眼筛选"的接单区体验，补齐橱窗 HTML、傻瓜筛选、作品库、客户沟通话术和批量成本/重试提示。
- **P1-1**: 客户橱窗 HTML 导出 ✅ — `renderProductStorefrontHtml()` 生成无外部依赖的独立接单橱窗 HTML，前端新增导出入口。
- **P1-2**: 成图后筛选傻瓜化 ✅ — 新增"推荐展示 / 可直接下载交付 / 建议重跑 / 不建议给客户看"四象限看板。
- **P1-3**: 商品图作品库 ✅ — 按电商主图、海报、摄影、电影感、插画/动漫、线稿、服装等类别收录成图，并支持导出 JSON。
- **P1-4**: 接单沟通话术 ✅ — 新增需求确认、报价说明、补资料提醒、交付说明、重跑/修改规则，可复制给客户。
- **P1-5**: 批量成本/重试提示 ✅ — 在批量生成区展示预计任务数、建议批次、重试候选和 imge-2 低价模式说明。
- **提交**: 已提交

### M4: 商品图接单区 P1 高优先级优化 ✅
- **日期**: 2026-05-13
- **摘要**: 提升接单转化率的三个核心功能：订单超时提醒、一键优化建议、报价历史对比。
- **P1-1**: 订单超时提醒 ✅ — 每个状态配置 warnDays/urgentDays，超时自动提醒并给出推进建议；前端 `data-product-order-timeout` 卡片展示 🔴紧急/🟡提醒。
- **P1-2**: 一键优化建议 ✅ — 客户视角质检不达标时自动生成优化建议，支持视觉吸引力/产品还原度/平台适配三类，部分可一键应用；前端 `data-product-optimization-suggestions` 卡片。
- **P1-3**: 报价历史对比 ✅ — 保存历史报价（上限20条），对比当前与上次报价，显示 📈📉 趋势；前端 `data-product-quote-history` 卡片。
- **修改文件**: `js/product/ProductOrderManager.js`, `js/product/ProductQuality.js`, `js/product/ProductPricingCalculator.js`, `js/render/renderProductImages.js`
- **测试**: 新增 24 个测试用例，全量 388 测试通过
- **提交**: 待本轮提交

### M5: 商品图接单区 P2 中优先级优化 ✅
- **日期**: 2026-05-13
- **摘要**: 提升用户体验的四个功能：折扣码系统、交付模板选择、客户确认链接、检查项权重展示。
- **P2-1**: 折扣码系统 ✅ — 5 个预设折扣码（NEWUSER10/VIP20/BULK50/FESTIVAL15/LONGTIME100），支持百分比/固定金额，含最低消费和使用次数限制；前端 `data-product-discount-section` 输入框。
- **P2-2**: 交付模板选择 ✅ — 三种模板（简洁版/详细版/品牌版），不同模板包含不同交付章节；前端 `data-product-delivery-template-selector` 三选一按钮。
- **P2-3**: 客户确认链接 ✅ — 生成唯一确认 ID，包含状态/进度/客户可接单率/质量分/预估价格，支持一键复制 `shareableText` 发送客户；前端 `data-product-confirmation-link` 生成+复制按钮。
- **P2-4**: 检查项权重展示 ✅ — Markdown 表格新增「权重」列，得分显示加权信息，新增「权重分布」章节逐项展示；阻断项显示权重信息。
- **修改文件**: `js/product/ProductPricingCalculator.js`, `js/product/ProductDelivery.js`, `js/render/renderProductImages.js`
- **测试**: 新增 26 个测试用例，全量 414 测试通过
- **提交**: bc16a77

### M6: 短剧/漫剧交付包质量门 ✅
- **日期**: 2026-05-13
- **摘要**: 新增独立的交付包质量门模块 `ProductionDeliveryQualityGate.js`，覆盖分镜覆盖、视觉帧完整性、文字可读性、排版安全性、角色连续性、交付记录 6 个检查维度，并集成到漫画交付和就绪报告中。
- **P6-1**: 交付包质量门 ✅ — 424 行独立模块，6 个检查维度，返回 ready/status/score/blockingIssues/warnings/recommendations。
- **P6-2**: 集成到 ProductionComicDelivery ✅ — 质量门串入最终导出评分链路（+15 分权重），阻塞项合并到 issues。
- **P6-3**: 集成到 ProductionReadinessReport ✅ — FinalExport 阶段新增质量门检查，metrics 新增 packageIssues。
- **修改文件**: `js/pipeline/ProductionDeliveryQualityGate.js` (新), `js/pipeline/ProductionComicDelivery.js`, `js/pipeline/ProductionReadinessReport.js`
- **提交**: 待提交

---

## 当前状态

- **测试**: 26 个测试文件 / 430 个测试用例 — 全部通过 ✅
- **构建**: `npm.cmd run build` 通过 ✅；所有 chunk < 500kB ✅（循环引用从 18 降到 12）
- **工作区**: M6 短剧/漫剧交付包质量门已完成，待提交 Git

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
- [x] 将 Mini-Agent 结果转入前产物质检和重跑策略接入短剧 Agent 面板
- [x] 修复 render/handler 链的循环引用（已从 18 降到 12）
- [ ] 部署前确认生产环境 `.env` 配置完整

---

## 已知问题与技术债

| # | 问题 | 严重度 | 状态 |
|---|------|--------|------|
| 1 | 12 个循环引用（render/handler 链） | 🟡 | 已从 18 降到 12，后续可继续优化 |
| 2 | app-comic chunk 已低于 500kB | ✅ | 已拆分完成，当前 19.45kB |
| 3 | Mini-Agent 入队后仍缺少独立的短剧交付包质量门 | ✅ | 已补齐 Agent 产物质检、导入闸门和重跑策略 |
| 4 | V2 升级路线 Phase 2-6 未开始 | 🟢 | 后续规划 |
| 5 | 商品图 live 压测样张尚未进入正式展示图库 | 🟢 | 已有 3 张本地样图，目录在 `local-artifacts/runninghub-live-pressure/2026-05-12T14-44-21-581Z`，不提交仓库 |

---

## 变更日志

### 2026-05-13
- 短剧 Agent 产物质检接入：新增 `shortDramaAgentQuality.js` 对节拍表/剧本/分镜做结构完整性检查，返回 ready/score/sections/blockingIssues/warnings。
- 导入闸门：在 handlers 和 render 中串入质检结果，不合格各类输出会阻断导入并显示阻塞项摘要。
- 重跑策略：render 面板新增“重跑选中/重跑全部/重跑阻塞项”，复用现有 `clearShortDramaAgent()` 和 `handleGenerateShortDramaPipeline()`。
- 漫剧交付包质量门：新增 `ProductionDeliveryQualityGate.js`，6 个检查维度 + 集成到 ProductionComicDelivery 和 ProductionReadinessReport。
- 验证通过：全量 430 测试通过，build 成功，所有 chunk < 500kB，未写入/输出/提交任何真实 API Key。

### 2026-05-13
- **P1/P2 商品图接单区优化完成**：订单超时提醒、一键优化建议、报价历史对比、折扣码系统、交付模板选择、客户确认链接、检查项权重展示。
- 订单超时提醒：`ProductOrderManager.js` 新增 `ORDER_TIMEOUT_CONFIG` 和 `getOrderTimeoutWarnings()`，支持 6 种状态的超时检测和推进建议。
- 一键优化建议：`ProductQuality.js` 新增 `buildProductOptimizationSuggestions()`，支持视觉吸引力/产品还原度/平台适配三类建议，部分可一键应用。
- 报价历史对比：`ProductPricingCalculator.js` 新增 `saveQuoteToHistory()`/`getQuoteHistory()`/`compareQuoteWithHistory()`，保存上限 20 条，显示 📈📉 趋势。
- 折扣码系统：`ProductPricingCalculator.js` 新增 5 个预设折扣码，支持百分比/固定金额，含最低消费和使用次数限制。
- 交付模板选择：`ProductDelivery.js` 新增 `DELIVERY_TEMPLATES` 三种模板（简洁版/详细版/品牌版），支持一键切换。
- 客户确认链接：`ProductDelivery.js` 新增 `generateClientConfirmationLink()`，生成唯一确认 ID 和可分享文本。
- 检查项权重展示：`ProductDelivery.js` Markdown 导出新增权重列和权重分布章节，得分显示加权信息。
- 循环引用修复：从 18 降到 12，拆分 `app-series` chunk 从 589kB 降到 16kB，新增 `app-render`/`app-render-product` chunks。
- 验证通过：全量 414 测试通过，build 成功，所有 chunk < 500kB，未写入/输出/提交任何真实 API Key。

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
→ 当前位置：商品图接单页进入"客户可视化预览"阶段；最新完成的是 Web 端预览闭环。剩余建议：单独拆分商品图/漫画 chunk，继续优化真实成图后的橱窗首屏截图和导出 HTML 预览。

---

## 下一阶段路线图

### M4: 商品图商用闭环深度打磨（P0 + P1）

#### P0：下一阶段 5 项核心优化

**推荐执行顺序**：一键首图 → 作品库 → 压测工作台 → 审美评分 → 交付打包

---

##### P0-1: 一键生成"接单首图/宣传图"

做成独立强入口，让客户一滑到就知道你是干什么的：

- **选择身份**：商品图接单 / 淘宝主图 / 小红书封面 / 海报设计 / AI 出图代做
- **选择风格**：极简商务、咸鱼接单、淘宝服务图、小红书种草、设计工作室
- 自动生成一张**带文字排版的宣传首图**
- 支持 PNG 下载
- 支持套用已有商品图作为背景/案例图

---

##### P0-2: 作品库精选案例主页

让作品库更像"作品集"而非功能面板：

- 一键标记"接单案例"
- 自动生成案例封面
- 按风格/品类/用途筛选
- 一键生成"我的商品图案例页"
- 支持导出 HTML 或截图
- 每个案例保留：图片、提示词、模型、用途、质量分、客户话术

---

##### P0-3: 真实商品全流程压测工作台

做一个"商品接单模拟压测"入口，内置 5-8 个常见商品场景（护肤品、香水、耳机、咖啡、服装、首饰、食品、数码配件），每个场景自动跑完整闭环：

1. 填商品资料
2. 套用模板
3. 生成商品图方案
4. 批量出图
5. 质检筛选
6. 生成橱窗预览
7. 导出客户话术和交付包

目标：发现真实流程里**哪里还卡**，而不是只看功能是否存在。

---

##### P0-4: 成图审美评分增强

从规则判断升级为真实接单判断：

| 评估维度 | 说明 |
|---------|------|
| 商品主体是否清楚 | 主体是否被遮挡、裁切或模糊 |
| 构图是否像商业图 | 是否符合电商/海报/社媒视觉规范 |
| 是否适合当主图/海报/详情页 | 按用途分类评分 |
| 是否有廉价感 | AI 感、塑料感、不自然等 |
| 是否适合展示给客户 | 最终客户可接受度判定 |
| 哪张最适合作为首图 | 自动选出最佳首图候选 |

第一版用规则和 prompt 信息做；后续如有视觉理解 API，再接入真实看图评分。

---

##### P0-5: 客户交付打包升级

从"能导出"升级为"像真实接单交付"：

- 一键导出客户文件夹结构
- 图片按用途自动命名
- 自动生成交付说明
- 自动生成报价说明
- 自动生成补资料清单
- 自动生成"可发客户版"和"内部复盘版"
- 隐藏模型、成本、内部评分等不适合客户看的内容

---

#### P1：做完 P0 后再做

| # | 功能 | 说明 |
|---|------|------|
| P1-1 | RunningHub 余额/消耗统计 | 实际余额查询与消耗追踪 |
| P1-2 | 模板成功率记录 | 每个模板的真实出图成功率 |
| P1-3 | 品类 × 模板推荐 | 每种商品品类的最佳模板推荐 |
| P1-4 | 订单管理 | 客户名、商品名、状态、已交付、待重跑 |
| P1-5 | 接单报价计算器 | 按张数、风格、加急、商用、修改次数自动估价 |

---

### M5: 数据库与后端后端强化（远期）

- PostgreSQL 迁移商品图/Agent/项目数据
- WebSocket 实时推送批量出图进度
- 多用户接单管理系统
- 支付集成与自动结算

---

## 2026-05-13 商品接单区复查补丁

- 复查结论：商品接单区 P0/P1 主体功能已进入可用状态；真实页面检查发现“商品接单模拟压测工作台”的干运行按钮会写入压测结果，但随后调用未定义的 `refreshProductView()`，导致控制台报错且结果卡片不刷新。
- 修复内容：在 `js/app.js` 增加商品接单页局部刷新函数；在 `js/product/ProductStressTest.js` 为压测报告卡片增加稳定的 `data-product-stress-report` 契约；在 `tests/e2e/product-images.spec.js` 覆盖点击干运行后结果卡片必须出现。
- 验证通过：`node --check js/app.js`、`node --check js/product/ProductStressTest.js`、`node --check tests/e2e/product-images.spec.js`、`npm.cmd test -- tests/productStressTest.test.js`、`npm.cmd run test:e2e -- tests/e2e/product-images.spec.js`、`npm.cmd run build`。
- 构建状态：通过；商品图渲染仍保持独立 `app-render-product` chunk，无新增循环 chunk 警告。
- 安全状态：本轮未写入、输出或提交任何真实密钥值；`.env` 未进入暂存。
→ 当前位置：商品图接单区的压测入口刷新闭环已修复。下一步建议继续做真实成图后的作品集筛选体验、案例页截图导出和批量交付 ZIP 化。

---

## 2026-05-13 商品接单区作品库筛选优化

- 本轮完成：商品图作品库新增筛选模型与前端筛选条，支持按“全部成图 / 推荐展示 / 可交付 / 需复核 / 建议重跑”、风格品类和模型筛选真实成图；筛选结果会即时隐藏不匹配卡片并显示当前可见数量。
- 代码范围：`js/product/ProductQuality.js` 新增作品库筛选数据模型；`js/render/renderProductImages.js` 在作品库面板渲染筛选入口和卡片筛选契约；`js/app.js` 接入筛选按钮点击后的局部显示逻辑；`tests/productQuality.test.js` 与 `tests/e2e/product-images.spec.js` 增加覆盖。
- 验证通过：`node --check js/product/ProductQuality.js`、`node --check js/render/renderProductImages.js`、`node --check js/app.js`、`node --check tests/productQuality.test.js`、`node --check tests/e2e/product-images.spec.js`、`npm.cmd test -- tests/productQuality.test.js`、`npm.cmd run test:e2e -- tests/e2e/product-images.spec.js`、`npm.cmd run build`。
- 验证说明：沙箱内 Playwright 首次启动 Chromium 被系统权限拦截，随后在真实项目环境重跑商品图 E2E 通过；内置浏览器插件本轮受本机 `AppData` 权限限制未完成截图，但 E2E 已覆盖真实 Chromium 页面合同。
- 安全状态：本轮未写入、输出或提交任何真实密钥值；`.env` 未进入暂存。
→ 当前位置：商品图接单区已补齐“成图后筛选作品库”的主要体验。下一步建议继续做案例页截图/导出，随后做批量交付 ZIP 打包。

---

## 2026-05-13 商品接单区案例截图/导出

- 本轮完成：精选案例主页在原有 HTML 导出基础上，新增“导出截图说明”和“导出首图 PNG”两个出口；可把已标记案例整理成客户可读 Markdown，或生成 1080x1350 的接单首图画布。
- 代码范围：`js/product/ProductPortfolioCase.js` 新增案例快照模型、Markdown 渲染和 PNG 画布渲染；`js/app.js` 接入导出按钮；`tests/productPortfolioCase.test.js` 与 `tests/e2e/product-images.spec.js` 增加覆盖。
- 验证通过：`node --check js/product/ProductPortfolioCase.js`、`node --check js/app.js`、`node --check tests/productPortfolioCase.test.js`、`node --check tests/e2e/product-images.spec.js`、`npm.cmd test -- tests/productPortfolioCase.test.js`、`npm.cmd run test:e2e -- tests/e2e/product-images.spec.js`、`npm.cmd run build`。
- 安全状态：本轮未写入、输出或提交任何真实密钥值；`.env` 未进入暂存。
→ 当前位置：商品接单区已具备“标记案例 → 导出案例页 HTML → 导出说明 Markdown → 导出首图 PNG”的展示闭环。下一步建议做批量交付 ZIP 打包。

---

## 2026-05-13 商品接单区批量交付 ZIP 打包

- 本轮完成：客户交付包新增“一键下载交付 ZIP”入口，自动整理 README、客户交付说明、manifest、内部复盘、图片下载清单和可抓取的成品图；若图片因跨域、本地权限或无效链接无法写入 ZIP，会生成“未打包图片”清单，不阻断整包导出。
- 代码范围：`js/product/ProductDeliveryPack.js` 新增无第三方依赖 ZIP 写入器、交付 ZIP 计划和 Blob 生成逻辑；`js/render/renderProductImages.js` 新增交付 ZIP 按钮；`js/app.js` 接入异步下载处理；`tests/productDeliveryPack.test.js` 与 `tests/e2e/product-images.spec.js` 增加覆盖。
- 验证通过：`node --check js/product/ProductDeliveryPack.js`、`node --check js/app.js`、`node --check js/render/renderProductImages.js`、`node --check tests/productDeliveryPack.test.js`、`node --check tests/e2e/product-images.spec.js`、`npm.cmd test -- tests/productDeliveryPack.test.js`、`npm.cmd run test:e2e -- tests/e2e/product-images.spec.js`、`npm.cmd test`、`npm.cmd run build`、`git diff --check`。
- 安全状态：本轮未写入、输出或提交任何真实 API Key；`.env` 未进入暂存；ZIP 导出逻辑只读取成品图 URL 和交付文档内容，不记录密钥值。
→ 当前位置：商品接单区已补齐“案例展示 → 作品库筛选 → 首图/案例导出 → 批量交付 ZIP”的商用交付闭环。下一步建议进入可选精修：真实图片跨域下载成功率提升、ZIP 内容预览、交付包模板分档，或转回短剧/漫剧全流程自动化。

---

## 2026-05-13 商品图成图本地归档稳定化

- 本轮完成：新增“出图后自动归档”闭环。商品图任务完成后会在后端已配置且已登录时调用本地 storage 归档接口，把远程图片或 data URL 保存为 `/api/storage/local/...` 对象；未配置后端或归档失败不会阻断出图，会在 shot 上记录 `imageArchiveStatus` 和错误原因。
- 后端范围：`backend/services/storage.js` 新增 data URL/远程图片归档、图片 MIME/大小限制、私有地址与重定向安全检查；`backend/server.js` 新增 `POST /api/storage/archive-url`。
- 前端范围：`js/backendClient.js` 新增归档客户端；`js/automation.js` 在商品图任务完成后自动尝试归档；作品库、Web 预览、橱窗/manifest/交付 ZIP 优先使用 `archivedImageUrl`，并在卡片上显示“已本地归档/归档待处理/未归档”状态。
- 验证通过：`node --check` 覆盖 storage/server/backendClient/automation/render/E2E；`npm.cmd test -- tests/backendContracts.test.js tests/backendProxySecrets.test.js tests/productQuality.test.js tests/taskQueue.test.js tests/productDeliveryPack.test.js`；`npm.cmd run test:e2e -- tests/e2e/product-images.spec.js`；`npm.cmd test`；`npm.cmd run build`。
- 安全状态：本轮未写入、输出或提交任何真实 API Key；归档请求只发送图片 URL 和文件名，不发送供应商 key；`.env` 未进入暂存。
→ 当前位置：商品接单区已从“远程 URL 可用”升级为“优先本地可控资源交付”。下一步建议做真实后端登录状态下的归档实测，或继续转向短剧/漫剧自动化主线。

---

## 2026-05-13 RunningHub imge-2 后端代理与归档实测

- 本轮完成：使用临时后端进程完成一次真实端到端 smoke test：注册临时用户、登录获取 JWT、通过后端代理提交 RunningHub `imge-2` 文生图任务、轮询到 `completed`，并调用 `/api/storage/archive-url` 把返回图片归档为本地 `/api/storage/local/...` 对象。
- 实测结果：`imge-2` 任务提交与状态查询成功，返回 PNG 成图；归档成功，归档文件大小约 1.26 MB，后端返回本地 storage URL。
- 测试环境：使用临时端口、临时 `STUDGOON_DB_FILE` 和临时 `STUDGOON_STORAGE_ROOT`，测试结束后停止后端进程；未写入仓库内 `backend/data`、`.env`、测试文件或代码。
- 安全状态：RunningHub Key 只通过一次性进程环境变量传入临时后端；进度记录、代码、日志、diff 和提交内容均不包含真实 API Key 值；归档请求只发送图片 URL 和文件名，不发送供应商 key。
→ 当前位置：商品接单区“真实出图 → 后端代理 → 本地归档 → 本地 URL 可交付”的关键链路已实测通过。下一步可进入真实样张入正式作品库，或继续做 RunningHub 消耗统计/模板成功率记录。

---

## 2026-05-13 短剧 Agent 产物质检与导入闸门

- 本轮完成：短剧区重新接回主线，新增 Mini-Agent 产物质检模块。Agent 输出完成后会评估导演节拍、剧本结构、分镜可生成性、角色/风格连续性，并生成分数、阻断项、复核项和重跑策略。
- 导入闭环：Agent 结果转入项目之前会先过导入闸门；缺分镜、缺 prompt、缺角色设定等结构性阻断会禁止转入，非阻断质量问题会允许转入但在面板提示复核和重跑建议。
- UI 范围：短剧 Agent 面板新增“Agent 产物质检”区，展示四个阶段评分、阻断项、复核项和重跑策略；转入卡片同步显示“可直接转入 / 可转入但需复核 / 先重跑再转入”状态。
- 代码范围：新增 `js/agents/shortDramaAgentQuality.js`；接入 `handlersShortDramaAgent.js`、`shortDramaProjectAdapter.js`、`renderShortDramaAgent.js`；扩展 `tests/shortDramaProjectAdapter.test.js` 与 `tests/shortDramaAgentUi.test.js`。
- 验证通过：`node --check` 覆盖本轮修改文件；`npm.cmd test -- tests/shortDramaProjectAdapter.test.js tests/shortDramaAgentUi.test.js`；`npm.cmd test -- tests/agents.test.js`；`npm.cmd test`（26 文件 / 430 用例）；`npm.cmd run build`；`npm.cmd run test:e2e -- tests/e2e/production-autopilot.spec.js`。
- 安全状态：本轮未调用外部 API，未写入、输出或提交任何真实 API Key；`.env` 未进入暂存。
→ 当前位置：短剧区已从“Agent 生成后直接转入/入队”升级为“Agent 生成 → 产物质检 → 导入闸门 → 分镜预检入队”。下一步建议做短剧交付包质量门：对漫剧页/字幕/角色一致性做最终交付前检查。
