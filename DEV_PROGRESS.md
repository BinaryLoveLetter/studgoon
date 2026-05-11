# StudGoon - 开发进度

## 项目信息
- **技术栈**: Vite + Preact + HTM + Tailwind CSS (前端) / Express 5 + PostgreSQL (后端)
- **开始日期**: 2026-04-27
- **最后更新**: 2026-05-12

## 里程碑

### M1: V3 商品图批量商业交付稳定化 ✅
- **日期**: 2026-05-06 ~ 2026-05-12
- **摘要**: 完成了 TaskQueue IndexedDB 硬化、商品图模板入口整理、批量出图任务看板、真实接单视角质检升级、Vite chunk 优化
- **P0-1**: TaskQueue IndexedDB 硬化 ✅
- **P0-2**: 商品图模板入口整理 ✅
- **P0-3**: 批量出图任务看板增强 ✅
- **P0-4**: 真实接单视角质检升级 ✅ (新增 visual_appeal/brief_fidelity/platform_fit 检查项 + 客户视角报告)
- **P0-5**: Vite chunk 优化 ✅ (app-comic 502kB → 496kB, comicExport 动态加载)
- **提交**: 待提交

### M2: Mini-Agent 引擎 (Phase 1) ✅
- **日期**: 2026-05-12
- **摘要**: 基于 Toonflow Multi-Agent 架构，创建 DirectorAgent → WriterAgent → StoryboardAgent 三级短剧流水线
- **修改文件**: `js/agents/DirectorAgent.js`, `WriterAgent.js`, `StoryboardAgent.js`, `index.js`, `prompts/*.js`
- **测试**: `tests/agents.test.js` — 8 个用例全绿
- **提交**: 待提交

---

## 当前状态

- **测试**: 15 个测试文件 / 154 个测试用例 — 全部通过 ✅
- **构建**: app-comic 496 kB, 零警告 ✅
- **工作区**: 有未提交改动 (本次会话所有变更)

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

---

## 需手动操作事项
> AI 无法执行、需要用户手动操作的事项。

- [ ] 将 Mini-Agent 引擎集成到工作台 UI（6.6 任务已规划未执行，需要设计 UI 交互）
- [ ] 修复 render/handler 链的 18 个循环引用（已诊断，需要深度重构）
- [ ] 部署前确认生产环境 `.env` 配置完整

---

## 已知问题与技术债

| # | 问题 | 严重度 | 状态 |
|---|------|--------|------|
| 1 | 18 个循环引用（render/handler 链） | 🟡 | 待处理 |
| 2 | app-comic chunk 仍接近 500kB | 🟡 | 已优化到 496kB |
| 3 | Mini-Agent 引擎未集成到工作台 UI | 🟡 | Phase 1.6 待做 |
| 4 | V2 升级路线 Phase 2-6 未开始 | 🟢 | 后续规划 |

---

## 变更日志

### 2026-05-12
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