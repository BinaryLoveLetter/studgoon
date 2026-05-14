# StudGoon 开发日志

> 从项目创建至今的完整开发记录，含每阶段改动内容、关键决策和调试记录。

---

## 项目概要

- **项目名称**: StudGoon — AI 驱动的短剧/漫剧全流程自动化创作平台
- **技术栈**: Vanilla JS + Vite + Preact (Signals) + IndexedDB + Tailwind CSS
- **后端**: Express + JWT + Stripe + 本地 JSON 存储
- **开始日期**: 2026-04-01
- **当前阶段**: Phase 8 完成（稳定化 + 实时进度）
- **总提交**: 122 commits

---

## 阶段 1: 基础搭建与核心功能（4 月 1 日 — 5 月 3 日）

### 2026-04-01 ~ 04-30

**项目启动与核心架构**
- 初始化 Vite + Preact + Tailwind 项目骨架
- 搭建资产库、剧本、分镜三大核心视图
- 实现 IndexedDB/localStorage 双存储层 (`js/data.js`)
- 实现 API 层支持多 Provider（RunningHub/SiliconFlow/fal/OpenAI 等）
- 集成 LLM 调用层（DeepSeek/OpenAI/Qwen 等）
- 搭建 Express 后端骨架（auth/billing/usage/proxy）

### 2026-05-03（密集开发日）

**Phase 2: 数据存储迁移**
- `3475bd8` localStorage → IndexedDB 迁移

**Phase 1-2 自审修复**
- `60f6692` 修复 Phase 1-2 遗留问题

**Phase 3: 角色一致性系统**
- `1972225` 角色一致性引擎初始化

**Phase 4: 视频合成**
- `d41cc1c` 视频合成升级

**Phase 5-7: 分镜时间线 + TTS + 激活功能**
- `cae173c` 分镜时间线分段、TTS 音色绑定、激活沉没功能

**全面 UI 重设计**
- `a7ddfd8` 3步引导式工作流 + 安全修复

**V2.0 Pipeline 集成**
- `3caaefe` Pipeline 集成 + 角色一致性检查器

**深度优化**
- `3b00371` Pipeline 组件优化 + 一致性检查器优化
- `239e95d` Build/IndexedDB/VirtualScroll/Test/Pipeline 全面优化

**V3.0 专业编剧流程**
- `41d8e1a` V3.0 核心架构
- `da9b30c` V3.0 10步专业编剧流程完整实现

---

## 阶段 2: 稳定化与质量提升（5 月 3 日 — 5 月 9 日）

### 2026-05-03

**知识库与内容引擎**
- `8d5c5e7` 红果爆款短剧类型 + 钩子引擎 + 付费卡点系统
- `9453b32` 修复空壳功能 + 运行时崩溃 + 死代码清理
- `d314e78` 知识库大幅丰富：8个新 prompt section + McKee 审查维度

**关键优化与修复**
- `5bfe46b` 9项关键优化：V3持久化/数据互通/bug修复/安全加固

### 2026-05-04

**生图模板系统**
- `1c94479` 生图模板系统 + 模型选择器 + RunningHub 模型路由修复

**全面 Bug 修复**
- `0b40f03` 8项关键 bug 修复：useState 误用 Signal/反向提示词丢失/超时/CSS 缺失
- `193e59d` 全面代码审查修复：未定义引用/模板插值/null 崩溃/死代码
- `deb8962` 继续修复：循环依赖/CSP 风险/死代码清理/重复渲染
- `4a4febe` 企业级代码审查修复：XSS/注入/健壮性/性能
- `8314989` 企业级代码优化：错误处理/性能/安全/健壮性

### 2026-05-05 ~ 05-07

- `03a9507` 升级生图模板提示词质量 + 用户可编辑提示词/分辨率 + MJ 参数支持
- `616061f` 全面修复影响用户体验的问题
- `0a9abfd` 完整剧本生成 + 分镜生图 + 多 Agent 架构优化
- `015153f` BaseAgent 缺失 createError 导入 + crypto.js 拼写修正
- `5d1ecd0` 修复 renderAssets.js BOM 导致 import 解析失败
- `b40ae48` 添加 Vite BOM 剥离插件彻底解决 BOM 问题

### 2026-05-09

**安全加固（P0/P1/P2）**
- `81ff85a` 移除硬编码 API Key + token 哈希存储 + 混淆重命名
  - P0: 移除 VITE_RUNNINGHUB_API_KEY，改为用户手动输入
  - P1: 后端 session token 安全加固（SHA-256 哈希 + revoke 机制）
  - P2: crypto.js 混淆重命名

### 2026-05-10

**质量门与自动化**
- `8e14a74` 修复测试入口和 BOM 清理
- `67d7b22`/`f3bac77` 减少/移除 chunk split warnings

**生产管线搭建**
- `61a5fbc` 生产质量门
- `e153af3` 生产质量面板
- `a38829c` 质量循环自动化
- `f3bedaa` 生产控制台
- `b09df0d` 等待生产队列完成
- `ac8499d` 生产交付自动化
- `5ebb13a` 漫剧交付自动化
- `d2e8e4b` 隔离后端代理 provider secrets
- `fa2cccc` 后端连接设置
- `0e9e3aa` 生产自动驾驶端到端合约
- `38fa196` 生产交付默认漫剧模式
- `af6e07f` 漫剧从生产控制交付
- `30b08e9` 生产就绪报告
- `23d01bc` 商品图展示工作流

---

## 阶段 3: 商品图管线（5 月 10 日 — 5 月 13 日）

### 2026-05-10

**商品图功能上线**
- `d284b7b` 商品图 prompt 知识库
- `b712494` 商品图展示服务海报
- `a6876cd` 商品图 prompt 模板（imge-2）
- `b4d8a06` 在商品图工作流中使用 provider models
- `24b7a20` 商品图输出管理和展示示例
- `ffe31af` 修复 RunningHub 实时图片接口

### 2026-05-11

**商品图管线深化**
- `d05b0fa` 添加 GPT Image 2 商品图模型
- `0eb90b0` 修复 RunningHub GPT Image 模型流程
- `a43f096` 商品图视觉风格预设
- `95c8735` 调整商品图视觉风格 prompt
- `5ff4089` 商品图交付样本包
- `c2a2032` 路由 imge-2 到低成本 GPT Image 2
- `850a054` 商品图客户交付包工作流
- `1dcf6af` 商品图 prompt 质量门
- `4abbf07` 收紧商品图图片文本安全 prompt
- `eebeb55` 商品图基准测试运行器
- `3036de3` 展示商品图基准状态
- `d96a6b8` 提取商品图基准领域模块
- `ccc24bf` 提取商品图 prompt 引擎模块
- `9052ed4` 优化商品图工作区三栏布局
- `d45a19d` 提取商品图质量和交付模块

**V2 Phase 0 完成**
- `e4468bc` 记录商品图基准和视频暂停状态
- `5b3c10e` 修复后端安全合约
- `eb3991f` TaskQueue 存储迁移到 IndexedDB
- `a6723ca` 优化 TaskQueue 工厂和事件
- `cca77bf` 更新 V2 Phase 0 状态

**商品图接单区 V1**
- `4d3e096` 理清商品图工作区流程
- `ea565ea` 分层商品图 prompt 模板
- `411a426` 增强商品图输出质量审核
- `99e874a` 改进商品图客户交付包
- `2c71789` 添加商品图验收门
- `ec7982a` 精简商品图工作区入口
- `fa99ddd` 刷新商品图实时基准
- `700300d` 添加商品图基准展示画廊

**接单区商用自助化**
- `ebbceb7` 添加商品图商业质量评分
- `a18e9bb` 回填实时商品图基准结果
- `5d7910b` 规划商品图商业基准扩展
- `eecb1ca` 添加商品图批量安全门
- `4254477` 增强商品图客户报价包
- `887509a` 添加商品图订单模拟
- `4d6833a` 添加商品图店面页面
- `0faa131` 添加商品图最终交付检查清单
- `890035a` 收紧商品图交付安全检查
- `06f8ecf` 加固任务队列存储诊断
- `87f19d1` 明确商品图模板入口
- `25c819e` 添加商品图批量任务看板

### 2026-05-12

**Mini-Agent 引擎 + 客户视角**
- `c0f5445` 客户视角质检升级 + Mini-Agent 引擎 + Vite chunk 优化
- `f291adc` 完成客户视角交付门
- `a0689c5` 添加持久化短剧 Agent 面板
- `0aa39c3` 短剧 Agent 输出导出到项目
- `22e4669` 队列化导入的短剧分镜渲染
- `8aea815` 记录实时 RunningHub 商品图基准

**商品图接单区优化**
- `d7444c8` 简化商品图订单工作流
- `8c5c769` 简化商品图入门引导文案
- `23dd130` 添加商品图网页图片预览
- `d165bba` 改进商品图订单自助工具
- `bc16a77` 商品图接单区 P1/P2 优化完成

**商品图功能完善**
- `81c5b6d` 刷新商品图压力测试结果
- `285eeb7` 过滤商品图作品库
- `9682f9c` 导出商品图作品集案例快照
- `f4ee094` 打包商品图交付 zip
- `77740c5` 归档商品图图片输出

### 2026-05-13

- `d30abdf` 记录 RunningHub 归档冒烟测试
- `98791fc` 门控短剧 Agent 输出

---

## 阶段 4: 短剧/漫剧全流程自动化（M7，5 月 14 日）

### 2026-05-14

**技术债清理**
- `2940af3` 修复循环依赖和重复代码
  - renderCommon.js 重复工具函数 → 统一从 renderUtils.js
  - handlersCommon↔handlersAsset 循环 → handlersUtils.js
  - automation↔QualityAutoFix 循环 → 动态导入

**M7-A1: 一键全流程**
- `b9b8606` Agent 一键全流程
  - 新建 `js/pipeline/ProductionPipeline.js`（8 阶段编排器）
  - `js/components/PipelineProgressBar.js` 扩展
  - V2/V3 双入口接入
  - 6 个测试用例

**M7-A2: 批量生图稳定性**
- `e3ea435` 指数退避重试（2s→4s→8s...max 60s）+ BatchProgressPanel 组件

**M7-A5: 角色一致性锁**
- `b58c49b` batchGenerate 自动锁定角色种子（simpleHash）+ .gitignore 清理

**M7-A3: 漫剧排版预览增强**
- `b83a25d` 缩略图总览 + 导出确认弹窗

**M7-A4: 字幕/TTS 集成优化**
- `52f3e31` 角色独立音色 + 字幕时间轴可视化编辑器
- `f75b6a1` 开发进度更新：M7 主线A 4/5 完成，436 测试全过
- `e46f8ef` M7 主线A 全量完成

---

## 阶段 5: 代码质量深度审计与修复（5 月 14 日）

### 深度复审：10 个问题修复

**🔴 严重**
1. **api.js 巨石文件消重** — 删除 455 行重复 PROVIDERS/VIDEO_PROVIDERS/TTS_PROVIDERS，改为从 `js/providers/` 导入。创建 `js/api/{image,video,tts}.js` 领域模块入口。api.js: 2295 → 1841 行。

**🟠 高风险**
2. **前端密钥暴露** — 移除 `VITE_CUSTOM_API_KEY` 和 `VITE_LLM_API_KEY` 的环境变量回退，API Key 强制走加密 localStorage。
3. **app.js 拆分** — 提取 1020 行产品 handler → `js/handlers/handlersProductImages.js`。app.js: 1698 → 710 行。自审修复：补导入 `handleProductDownloadDeliveryZip` 和 `handlePromoHeroDownloadPng`。

**🟡 中等**
4. **搜索防抖** — `handleDelegatedInput` 搜索输入加 150ms debounce。自审修复：从每次创建新 debounce 实例改为模块级单例 `debouncedRenderAssetView`。
5. **API 熔断器** — 新增 `CircuitBreaker` 类（closed→open→halfOpen），集成进 `submitTask`，连续 3 次失败自动熔断 30 秒。
6. **空 catch 修复** — 4 处：`downloadImage` 回退日志、2 处 IndexedDB 持久化告警、`copyText` 失败提示、`deleteFromIndexedDB` 告警。
7. **localStorage 优化** — `saveData` 加脏跟踪（JSON 哈希比较），`removeProjectData` 清理脏哈希，未变项目跳过序列化。

**🟢 低风险**
8. **FFmpeg 内存** — 新增 `terminateFFmpeg()` + `beforeunload` 监听器自动释放。
9. **generateId 碰撞** — `Math.random()` → `crypto.randomUUID()`（122bit 熵）。
10. **分镜重复扫描** — `queueStoryboardGeneration` 用推导代替二次扫描。

### 深度复检发现
- api.js 中 `deleteFromIndexedDB` catch 遗漏 → 补修复
- `clearDirtyHash` 导出但从未调用 → 在 `removeProjectData` 中接入
- `handleDelegatedInput` debounce 创建新实例 → 改为模块级单例
- app.js 缺少 2 个 handler 导入 → 补导入

---

## 阶段 6: Phase 8 稳定化与实时进度（5 月 14 日）

### 交付物 1: 核心路径测试（+61 测试）

| 文件 | 测试 | 覆盖内容 |
|------|------|---------|
| `tests/api.test.js` | 31 | submitTask 分发/mock/验证、pollTaskUntilDone、downloadImage、CircuitBreaker、Video/TTS 配置、Provider 重导出 |
| `tests/llm.test.js` | 17 | getLlmConfig 闭环、chatCompletion、generateWithCritique、mock 生成器（角色/剧本/分镜/logline）、buildPrompt |
| `tests/backendClient.test.js` | 13 | backendUrl 读写、auth token CRUD、headers 构建（Bearer token）、hasBackendProxy、pickProxyConfig |

**调试记录**：
- `getLlmStatus()` 返回 `providerName` 而不是 `configured` — 修正测试断言
- `mockGenerateLogline()` 返回 object 不是 string — 修正测试为 async + toHaveProperty
- `buildScenePrompt()` 不直接包含 location 名 — 修正测试
- `getBackendAuthToken()` 返回 `''` 不是 `null` — 修正测试
- `submitAndPoll` mock 模式耗时 4.5s（MOCK_DELAY=1500ms * 3）— 测试 timeout 设为 10000ms
- `pollTaskUntilDone` maxAttempts=2 需要 6s（POLL_INTERVAL=3000ms * 2）— 测试 timeout 设为 15000ms
- `getApiConfig()` 的 `apiMode` 默认是 `'live'`（来自 .env）不是 `'mock'` — 修正测试

### 交付物 2: WebSocket 实时进度

**后端**:
- 安装 `ws` 库（轻量，零原生依赖）
- 新建 `backend/services/ws.js` — 按 projectId 分组管理连接的 WebSocket 服务
  - `createWSServer(server)` — 附加到 HTTP server
  - `notifyPipelineProgress/comple/error()` — 广播消息
  - `notifyTaskProgress()` — 任务进度
  - `getStats()` — 连接统计
- `backend/server.js` 改为 `http.createServer(app)` + 附加 WSS
- 新增 `GET /api/ws/stats` 健康检查路由

**前端**:
- 新建 `js/utils/progressMonitor.js` — ProgressMonitor 类
  - `connect(backendUrl)` / `disconnect()` — WebSocket 生命周期
  - `onProgress(fn)` / `onComplete(fn)` / `onError(fn)` / `onConnectionChange(fn)` — 回调订阅
  - `dispatchLocal(data)` — 本地 pipeline 桥接（无需 WebSocket）
  - 指数退避重连（1s→2s→4s...max 30s）
  - 后端不可用时优雅降级到本地回调
- `js/pipeline/ProductionPipeline.js` 的 `notify()` 集成 ProgressMonitor

**调试记录**:
- `backend/services/ws.js` 初始用 `module.exports`（CJS），项目 `"type": "module"` → 改为 `export` 语法
- `backend/server.js` 原本直接 `app.listen()` → 改为 `http.createServer(app)` 以支持 WebSocket 共存

### 验证结果
```
build:  ✓ 5.45s, 371 modules, 零错误
tests:  ✓ 30 files, 497 tests, 0 failures
backend: ✓ ws://localhost:8787/ws, /api/ws/stats → {"total":0,"rooms":{}}
```

---

## 变更文件总览

### 项目全局
- `.gitignore` — 修复 UTF-16 乱码 + 添加 `.claude/settings.local.json`
- `package.json` / `package-lock.json` — 依赖升级（11 包）+ 新增 `ws`

### 前新增文件
- `js/api/image.js` — 图片 API 领域模块入口
- `js/api/video.js` — 视频 API 领域模块入口
- `js/api/tts.js` — TTS API 领域模块入口
- `js/handlers/handlersProductImages.js` — 产品图片 handler（1068 行）
- `js/utils/progressMonitor.js` — WebSocket 进度监听器
- `js/utils/CircuitBreaker` — （内嵌于 utils.js）
- `backend/services/ws.js` — WebSocket 服务

### 修改文件
- `js/api.js` — 消重 455 行 + CircuitBreaker + VITE_密钥移除（2295→1841 行）
- `js/app.js` — 提取产品 handler（1698→713 行）
- `js/automation.js` — 分镜双扫修复
- `js/compose.js` — terminateFFmpeg + beforeunload
- `js/data.js` — generateId 修复 + 脏跟踪 + 3 处 catch 修复 + deleteFromIndexedDB
- `js/handlers/handlersCommon.js` — 搜索 debounce
- `js/llm.js` — VITE_LLM_API_KEY 移除
- `js/utils.js` — CircuitBreaker 类（+50 行）
- `js/pipeline/ProductionPipeline.js` — ProgressMonitor 集成
- `backend/server.js` — http.createServer + WebSocket 路由

### 新增测试
- `tests/api.test.js` — 31 tests
- `tests/llm.test.js` — 17 tests
- `tests/backendClient.test.js` — 13 tests

---

## 当前状态

- **里程碑**: M1-M7 全部完成 + Phase 8 完成
- **测试**: 30 files / 497 tests / 0 failures
- **构建**: ✓ vite build 6s
- **后端**: Express + WebSocket at localhost:8787
- **待办**: Phase 9（角色一致性深化）、Phase 10（体验打磨）

---

*最后更新: 2026-05-14*
