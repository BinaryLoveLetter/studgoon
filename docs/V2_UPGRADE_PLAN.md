# StudGoon V2.0 架构升级计划

> 基于 Toonflow (Multi-Agent)、ai_story (Pipeline)、AniShort (双轨并行) 的深度技术调研

---

## 一、项目现状评估

### 当前优势 ✅
| 能力 | 实现方式 | 成熟度 |
|------|---------|--------|
| 任务队列 | `TaskQueue` 类，支持并发(3)/重试(3次)/优先级/去重 | ⭐⭐⭐ |
| AI 自审 | `generateWithCritique` 多轮审查+修订 | ⭐⭐⭐ |
| 风格一致性 | `checkStyleConsistency` 检查 | ⭐⭐⭐ |
| 批量生成 | `batchGenerateFromProject/Storyboard` | ⭐⭐ |
| 多 Provider 支持 | OpenAI/Claude/豆包/通义/DeepSeek/Kimi | ⭐⭐⭐ |
| 专业分镜 Prompt | CineForge 级 16 字段 + Token 统计 | ⭐⭐⭐ (刚实现) |
| 步骤式 UI | 3 步引导 (角色素材→AI创作→导出成片) | ⭐⭐⭐ |

### 核心差距 ❌
| 差距 | 影响 | 对标产品解决方案 |
|------|------|---------------|
| **无 Agent 架构** | 单一 LLM 调用，输出质量不稳定 | Toonflow: 导演Agent→编剧Agent→分镜Agent |
| **Pipeline 不自动** | 用户需手动点"下一步"，无法一键到底 | ai_story: 责任链自动流转 |
| **纯前端限制** | 大量数据卡顿，API Key 暴露 | 所有竞品都有后端 |
| **角色一致性弱** | 仅靠 Seed Lock + 参考图 | AniShort: Seedance 2.0 + IP-Adapter |
| **无实时进度** | 只能刷新页面看进度 | ai_story: WebSocket 推送 |
| **Prompt 模板粗糙** | 简单文本拼接 | Toonflow: 结构化模板直接喂 SD |

---

## 二、V2.0 升级路线图

```
Phase 0: 基础加固 (1-2天) ────────────────────────┐
Phase 1: Mini-Agent 引擎 (3-5天) ──────────────────┤
Phase 2: Pipeline 自动化引擎 (2-3天) ──────────────┤
Phase 3: 轻量后端服务 (5-7天) ────────────────────┤
Phase 4: 角色一致性增强 (3-4天) ──────────────────┤
Phase 5: 实时进度与协作 (2-3天) ──────────────────┤
Phase 6: 性能与体验优化 (持续) ───────────────────┘
```

---

## Phase 0: 基础加固（前置条件）

### 目标
修复当前代码中的问题，为后续升级打好基础

### 任务清单
- [x] **P0-1**: 清理 automation.js 中重复的 `_createTaskObject` 逻辑（状态：`TaskQueue` 已统一调用 `js/utils/taskFactory.js` 的 `createTask`，商品图/短剧任务字段由工厂保真生成）
- [x] **P0-2**: 将 TaskQueue 从 localStorage 迁移到 IndexedDB（状态：任务队列主存储已迁移到 IndexedDB `task_queues`，旧 `studgoon_task_queue` 仅用于迁移来源和写入失败兜底）
- [x] **P0-3**: 为 TaskQueue 添加事件发射器模式（状态：`TaskQueue` 已复用 `js/utils/eventEmitter.js`，并保留 `queue.onChange(fn)` 兼容接口）
- [x] **P0-4**: 统一错误处理机制（`js/utils/errorHandler.js` 已存在，`js/app.js` 启动时已调用 `setupGlobalErrorHandler`）

> 2026-05-11 状态校准：本节是早期 V2 架构路线图的 Phase 0，不等同于 `OPTIMIZATION_REPORT.md` 中已经完成的“P0 五项最终验收门”。截至 `a6723ca`，任务工厂、队列 IndexedDB 迁移和事件化均已落地；视频链路仍按用户要求暂停，不计入当前遗漏任务。

### 交付物
- `js/utils/taskFactory.js` - 任务对象工厂
- `js/utils/eventEmitter.js` - 轻量事件发射器
- `js/utils/errorHandler.js` - 统一错误处理
- 改造后的 `automation.js`

---

## Phase 1: Mini-Agent 引擎（核心升级）

### 目标
参考 Toonflow 的 Multi-Agent 架构，将单一 LLM 调用拆分为 3 个专业 Agent

### 架构设计
```
┌─────────────────────────────────────────────────┐
│              Agent Orchestration Layer           │
│                                                   │
│   ┌─────────────┐  ┌─────────────┐              │
│   │ DirectorAgent│  │ WriterAgent │              │
│   │ (导演 Agent) │  │ (编剧 Agent)│              │
│   └──────┬──────┘  └──────┬──────┘              │
│          └────────┬───────┘                      │
│                   ↓                              │
│          ┌──────────────┐                       │
│          │StoryboardAgent│                      │
│          │(分镜 Agent)   │                       │
│          └──────┬───────┘                       │
│                 ↓                               │
│        Structured Output                         │
└─────────────────────────────────────────────────┘
```

### 文件结构
```
js/agents/
├── index.js              # Agent 注册与编排入口
├── BaseAgent.js          # Agent 基类（含重试/日志/超时）
├── DirectorAgent.js      # 导演 Agent（拆解大纲/定义节拍）
├── WriterAgent.js        # 编剧 Agent（生成结构化剧本）
├── StoryboardAgent.js    # 分镜 Agent（生成分镜 Prompt）
└── prompts/
    ├── director.md       # 导演 Agent System Prompt
    ├── writer.md         # 编剧 Agent System Prompt
    └── storyboard.md     # 分镜 Agent System Prompt
```

### 各 Agent 详细设计

#### 1. DirectorAgent（导演 Agent）
```javascript
// 职责：
// - 接收用户的一句话创意描述
// - 输出：故事节拍表（Beat Sheet）
// - 定义叙事节奏、视觉风格基调、情绪曲线

class DirectorAgent extends BaseAgent {
  async execute(concept, config) {
    // Input: "都市甜宠短剧，霸道总裁和职场新人电梯相遇"
    // Output: {
    //   beats: [
    //     { id: 1, type: 'setup', title: '相遇', description: '...', emotion: '好奇' },
    //     { id: 2, type: 'conflict', title: '误会', description: '...', emotion: '尴尬' },
    //     { id: 3, type: 'climax', title: '真相', description: '...', emotion: '感动' },
    //     { id: 4, type: 'resolution', title: '告白', description: '...', emotion: '甜蜜' },
    //   ],
    //   style: { mood: '轻松甜蜜', palette: '暖色调', lighting: '自然光' },
    //   characters: [
    //     { name: '林念', role: '女主', archetype: '职场新人' },
    //     { name: '顾言', role: '男主', archetype: '霸道总裁' },
    //   ],
    //   episodes: 5,
    //   durationPerEpisode: '60s',
    // }
  }
}
```

#### 2. WriterAgent（编剧 Agent）
```javascript
// 职责：
// - 接收导演的节拍表
// - 输出：结构化剧本（场景+对话+情绪+时长）

class WriterAgent extends BaseAgent {
  async execute(beatSheet, config) {
    // Input: DirectorAgent 的输出
    // Output: [
    //   {
    //     sceneId: 's1',
    //     beatId: 1,
    //     location: '写字楼大堂',
    //     timeOfDay: '早晨8点',
    //     weather: '晴',
    //     atmosphere: '忙碌但有序',
    //     dialogues: [
    //       { character: '林念', text: '完了完了，要迟到了！', emotion: '焦急', action: '看手表' },
    //       { character: '顾言', text: '...', emotion: '冷漠', action: '走过' },
    //     ],
    //     duration: 15,
    //     cameraHint: '中景跟拍女主跑动',
    //   },
    //   ...
    // ]
  }
}
```

#### 3. StoryboardAgent（分镜 Agent）⭐ 最关键
```javascript
// 职责：
// - 接收编剧的剧本
// - 输出：CineForge 级专业分镜 Prompt（16 字段完整版）

class StoryboardAgent extends BaseAgent {
  async execute(script, characters, config) {
    // Input: WriterAgent 的输出 + 角色列表
    // Output: [
    //   {
    //     order: 1,
    //     sceneType: '环境戏',
    //     visualDescription: '写字楼大堂清晨，阳光透过玻璃幕墙...',
    //     characterBindings: [{ charId: 'c1', role: '林念（奔跑状态）' }],
    //     timelineSegments: [
    //       { endTime: 7, description: '阳光洒在大理石地面...', dialogue: null, note: '前缓冲' },
    //       { endTime: 15, description: '林念从旋转门冲入画面...', dialogue: '"完了完了！"', note: '台词' },
    //     ],
    //     mustShow: ['阳光光斑', '旋转门', '奔跑姿态'],
    //     cameraParams: {
    //       position: '低角度仰拍',
    //       movement: '0-7s固定，7-15s跟随人物横移',
    //       focalLength: '广角24mm',
    //       axisLine: '以大门-前台线为轴',
    //     },
    //     audioDesign: {
    //       sfx: ['0-15s 办公楼大厅环境底噪', '12s 高跟鞋急促脚步声'],
    //       bgm: null,
    //     },
    //     negativeConstraints: '无背景音乐...',
    //     endingShot: '林念身影消失在走廊尽头...',
    //     prompt: 'cinematic shot, wide angle 24mm, office lobby morning...',
    //   },
    // ]
  }
}
```

### 关键 Prompt 模板（参考 Toonflow）
```
## 分镜 Agent System Prompt

你是一个专业的影视分镜师。你的任务是将剧本场景转化为精确的分镜提示词。

### 输出格式要求
每个分镜必须包含以下字段：
1. sceneType: 场景类型（环境戏/对话戏/动作戏/情绪戏/转场戏/特写戏）
2. visualDescription: 视觉描述（100-200字，可直接用于AI绘图）
3. characterBindings: 角色绑定（@角色名 as 具体造型/状态）
4. timelineSegments: 时间轴分段（每段独立画面+音效）
5. mustShow: Must-Show 清单（确保AI不遗漏的关键元素）
6. cameraParams: 相机参数（机位/运动/焦距/轴线）
7. audioDesign: 音频设计（按时间段的音效分层）
8. negativeConstraints: 强制声明（负面约束）
9. endingShot: 落幅描述

### 角色参考格式
当引用角色时，使用以下标准格式：
@{name} as {role} ({appearance_key_points})

示例:
@林念 as 职场新人 (1girl, long black hair, blue eyes, white blouse, black skirt, running pose)
@顾言 as 霸道总裁 (1man, sharp suit, cold expression, confident posture)

### 相机术语词典
- 机位: 低角度仰拍/高角度俯拍/平视/主观视角/过肩镜头
- 运动: 固定机位/推轨/拉远/摇摄/跟拍/环绕/升降
- 焦距: 广角(24mm)/标准(50mm)/长焦(85mm)/超长焦(135mm)
- 轴线: 180度规则/越轴/跳切
```

### 交付物
- `js/agents/BaseAgent.js`
- `js/agents/DirectorAgent.js`
- `js/agents/WriterAgent.js`
- `js/agents/StoryboardAgent.js`
- `js/agents/prompts/director.md`
- `js/agents/prompts/writer.md`
- `js/agents/prompts/storyboard.md`
- `js/agents/index.js`

---

## Phase 2: Pipeline 自动化引擎

### 目标
参考 ai_story 的责任链模式，实现从"一句话"到"成片"的全自动流水线

### 架构设计
```
┌─────────────────────────────────────────────────────┐
│                  Pipeline Engine                     │
│                                                       │
│  ┌─────────┐   ┌─────────┐   ┌─────────┐           │
│  │ Stage 1 │ → │ Stage 2 │ → │ Stage 3 │  ...      │
│  │Director │   │ Writer  │   │Storybd │            │
│  │  Agent  │   │  Agent  │   │  Agent  │            │
│  └────┬────┘   └────┬────┘   └────┬────┘           │
│       ↓             ↓             ↓                 │
│  ┌─────────────────────────────────────┐            │
│  │        Pipeline Context (共享状态)    │            │
│  │  - concept, beats, script, panels    │            │
│  │  - progress, errors, results        │            │
│  └─────────────────────────────────────┘            │
│                                                       │
│  Features:                                            │
│  ✓ 每阶段独立执行，可单独重试                           │
│  ✓ 断点续传（每阶段结果持久化到 IndexedDB）               │
│  ✓ 进度回调（onProgress(stage, pct, msg)）             │
│  ✓ 错误恢复（失败阶段可跳过或重试）                       │
│  ✓ 并行优化（无依赖的阶段可并行）                        │
└─────────────────────────────────────────────────────┘
```

### 文件结构
```
js/pipeline/
├── index.js              # Pipeline 编排入口
├── PipelineEngine.js     # 流水线引擎核心
├── stages/
│   ├── ConceptStage.js   # 概念优化阶段
│   ├── CharacterStage.js # 角色生成阶段
│   ├── ScriptStage.js    # 剧本生成阶段
│   ├── StoryboardStage.js # 分镜生成阶段
│   ├── ImageStage.js     # 图片生成阶段
│   └── VideoStage.js     # 视频合成阶段（暂停：等待视频 API / 渲染能力）
└── PipelineContext.js    # 共享上下文（状态管理）
```

> 2026-05-11 视频边界：用户当前明确要求“视频先放一放”，所以自动制片以图文/漫剧交付和商品图工作流为优先。`VideoStage`、`POST /api/video/compose`、云端渲染和视频 API 接入保留为后续增强，不作为当前遗漏任务验收。

### 核心代码骨架
```javascript
// js/pipeline/PipelineEngine.js
export class PipelineEngine {
  constructor(stages = [], options = {}) {
    this.stages = stages;
    this.context = new PipelineContext();
    this.options = {
      autoRetry: true,
      maxRetries: 2,
      skipOnError: false,
      onProgress: () => {},
      ...options,
    };
  }

  async run(input) {
    this.context.input = input;
    this.context.startedAt = Date.now();
    this.context.status = 'running';

    for (let i = 0; i < this.stages.length; i++) {
      const stage = this.stages[i];

      // 检查是否已缓存该阶段结果
      const cached = await this.context.getStageResult(stage.name);
      if (cached && !this.options.forceRerun) {
        this.context.setStageResult(stage.name, cached);
        continue;
      }

      try {
        this.options.onProgress({
          stage: stage.name,
          step: i + 1,
          totalSteps: this.stages.length,
          percent: Math.round((i / this.stages.length) * 100),
          message: stage.description,
        });

        const result = await stage.execute(this.context);
        this.context.setStageResult(stage.name, result);
        await this.context.persist(); // 每阶段完成后持久化

      } catch (err) {
        this.context.addError(stage.name, err);

        if (this.options.autoRetry && this.context.getRetryCount(stage.name) < this.options.maxRetries) {
          this.context.incrementRetry(stage.name);
          i--; // 重试当前阶段
          continue;
        }

        if (!this.options.skipOnError) {
          throw new Error(`Pipeline failed at ${stage.name}: ${err.message}`);
        }
        // skipOnError = true 时跳过继续
      }
    }

    this.context.status = 'completed';
    this.context.completedAt = Date.now();
    return this.context.getAllResults();
  }

  async resume() {
    // 从断点恢复：找到最后一个成功的阶段，继续执行后续阶段
    const lastCompletedIdx = this.stages.findIndex(s =>
      this.context.hasStageResult(s.name)
    );
    if (lastCompletedIdx === -1) return this.run(this.context.input);

    for (let i = lastCompletedIdx + 1; i < this.stages.length; i++) {
      // ... 同上 run 逻辑
    }
  }
}
```

### 预置流水线模板
```javascript
// 一键全自动流水线
export function createFullAutoPipeline(options) {
  return new PipelineEngine([
    new ConceptStage(),       // Step 1: 概念优化（LLM）
    new CharacterStage(),     // Step 2: 角色生成（LLM → 自动建角）
    new ScriptStage(),        // Step 3: 剧本生成（WriterAgent）
    new StoryboardStage(),    // Step 4: 分镜拆解（StoryboardAgent）
    new ImageStage(),         // Step 5: 图片生成（TaskQueue 批量）
    // new VideoStage(),      // Step 6: 视频合成，等待视频 API 后再启用
  ], options);
}

// 仅生成分镜的流水线（用于手动编辑模式）
export function createStoryboardOnlyPipeline(options) {
  return new PipelineEngine([
    new ScriptStage(),
    new StoryboardStage(),
  ], options);
}

// 仅生成图片的流水线（用于已有分镜时）
export function createImageOnlyPipeline(options) {
  return new PipelineEngine([
    new ImageStage(),
  ], options);
}
```

### 交付物
- `js/pipeline/PipelineEngine.js`
- `js/pipeline/PipelineContext.js`
- `js/pipeline/stages/*.js`（6 个阶段）
- `js/pipeline/index.js`

---

## Phase 3: 轻量后端服务

### 目标
添加 Node.js 后端，解决纯前端限制

### 技术选型
| 组件 | 选择 | 理由 |
|------|------|------|
| 框架 | Express + TypeScript | 轻量、成熟、生态丰富 |
| 数据库 | SQLite (better-sqlite3) | 零配置、单文件、适合中小规模 |
| 任务队列 | Bull (Redis-backed) 或内置队列 | 生产级任务管理 |
| 实时通信 | WebSocket (ws 库) | 进度推送 |
| 文件存储 | 本地磁盘 + 可选 OSS | 图片/视频文件 |

### 目录结构
```
backend/
├── src/
│   ├── index.ts              # 入口
│   ├── app.ts                # Express 应用配置
│   ├── routes/
│   │   ├── api.ts            # API 路由
│   │   ├── ws.ts             # WebSocket 路由
│   │   └── health.ts         # 健康检查
│   ├── services/
│   │   ├── llmService.ts     # LLM 调用代理（隐藏 API Key）
│   │   ├── imageService.ts   # 图片生成代理
│   │   ├── ttsService.ts      # TTS 代理
│   │   ├── pipelineService.ts # Pipeline 执行器
│   │   └── projectService.ts # 项目 CRUD
│   ├── models/
│   │   ├── Project.ts        # 项目模型
│   │   ├── Character.ts      # 角色模型
│   │   ├── Panel.ts          # 分镜模型
│   │   └── Task.ts           # 任务模型
│   └── utils/
│       ├── db.ts             # SQLite 连接
│       └── logger.ts         # 日志
├── package.json
├── tsconfig.json
└── Dockerfile
```

### API 设计
```
POST   /api/projects                    # 创建项目
GET    /api/projects/:id                # 获取项目详情
PUT    /api/projects/:id                # 更新项目
DELETE /api/projects/:id                # 删除项目

POST   /api/projects/:id/pipeline/run   # 启动全自动化 Pipeline
GET    /api/projects/:id/pipeline/status # 查询 Pipeline 状态
POST   /api/projects/:id/pipeline/resume # 从断点恢复
POST   /api/projects/:id/pipeline/cancel # 取消运行

POST   /api/llm/chat                    # LLM 聊天代理（隐藏 API Key）
POST   /api/image/generate              # 图片生成代理
POST   /api/tts/synthesize              # TTS 合成代理
POST   /api/video/compose               # 视频合成

WS     /ws                             # 实时进度推送
```

### 安全设计
- API Key 加密存储在后端环境变量中
- 前端只拿到 session token
- 所有 AI 调用通过后端代理，前端看不到真实 API Key
- Rate Limiting 防止滥用

### 交付物
- `backend/` 完整后端代码
- `.env.example` 环境变量模板
- `Dockerfile` 一键部署
- API 文档（可选 Swagger）

---

## Phase 4: 角色一致性增强

### 目标
参考 AniShort 的 Seedance 2.0 和 Toonflow 的结构化 Prompt 模板

### 方案
```
层级 1: 结构化角色模板（Toonflow 方式）
  ↓
层级 2: 参考图注入（IP-Adapter / Reference-only）
  ↓
层级 3: Seed Lock（固定随机种子）
  ↓
层级 4: 外貌描述一致性检查（自审循环）
```

### 实现
```javascript
// js/agents/prompts/character-template.md
// 结构化角色模板 - 让 LLM 输出直接可喂给 SD

const CHARACTER_TEMPLATE = `
## 角色标准化卡片: {name}

### 基础信息
- 名称: {name}
- 年龄: {age}
- 性别: {gender}
- 身份: {role}

### 外貌特征 (SD Prompt 格式)
{appearance_prompt}  // ← 直接复制到图片 Prompt

### 服装
- 日常: {clothing.daily}
- 关键场景: {clothing.key}
- 备选: {clothing.alt.join(', ')}

### 配饰
{accessories.map(a => `- ${a}`).join('\n')}

### 视觉锚点 (Must-Show)
{visual_anchors.map(a => `- ${a}`).join('\n')}

### 性格关键词
{personality_keywords}

### AI 绘图专用 Prompt
{final_sd_prompt}  // ← 最终版，包含所有一致性要素
`;
```

### 交付物
- `js/consistency/CharacterTemplate.js` - 结构化角色模板引擎
- `js/consistency/AppearanceChecker.js` - 外貌一致性检查器
- 更新的 `StoryboardAgent` Prompt（强制使用 @角色名 格式）

---

## Phase 5: 实时进度与协作

### 目标
参考 ai_story 的 WebSocket 推送，实现实时进度显示

### 实现
```javascript
// 前端 - 实时进度监听
class ProgressMonitor {
  constructor(projectId) {
    this.ws = new WebSocket(`ws://localhost:3001/ws?proj=${projectId}`);
    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.emit(data.type, data.payload); // 'progress' | 'complete' | 'error'
    };
  }

  onProgress(callback) {
    this.on('progress', callback);
    // callback({ stage: 'ImageGeneration', percent: 45, message: '生成第 3/10 张...' })
  }
}
```

### UI 改进
- 全局顶部进度条（类似 YouTube 上传）
- 每个步骤的实时状态指示（等待/运行/完成/失败）
- 日志面板（实时滚动显示操作日志）

### 交付物
- `js/utils/progressMonitor.js`
- 更新的 UI 组件（进度条/日志面板）

---

## Phase 6: 性能与体验优化（持续）

### 待优化项
- [ ] **虚拟滚动**: 分镜列表/资产列表大数据量时的性能
- [ ] **图片懒加载**: 只在可见区域加载图片
- [ ] **离线缓存**: Service Worker 缓存静态资源和 API 响应
- [ ] **键盘快捷键增强**: Cmd+S 保存, Cmd+Z 撤销, Cmd+Shift+Z 重做
- [ ] **拖拽排序增强**: 触摸设备支持, 拖拽预览
- [ ] **撤销/重做**: 操作历史栈
- [ ] **暗/亮主题切换**: 用户偏好记忆
- [ ] **国际化(i18n)**: 中英文切换

---

## 三、实施优先级矩阵

```
影响范围大 ↑
    │
    │  Phase 1 (Mini-Agent) ★★★★★
    │  Phase 2 (Pipeline)   ★★★★★
    │  Phase 3 (后端)       ★★★★☆
    │  Phase 4 (一致性)     ★★★★☆
    │  Phase 5 (实时进度)   ★★★☆☆
    │  Phase 0 (基础加固)   ★★★★★ ← 先做这个！
    │
    └────────────────────────→ 实施难度 →

推荐实施顺序: Phase 0 → Phase 1 → Phase 2 → Phase 4 → Phase 5 → Phase 3 → Phase 6
```

---

## 四、预期效果对比

| 维度 | 现在 | V2.0 后 |
|------|------|---------|
| **用户体验** | 手动点 3-5 次按钮 | 一键全自动，喝茶等结果 |
| **输出质量** | LLM 直接输出，质量不稳定 | 3 层 Agent 审核 + 自审循环 |
| **分镜专业度** | 简单 description | CineForge 级 16 字段完整 Prompt |
| **角色一致性** | Seed Lock + 参考图 | 结构化模板 + IP-Adapter + 一致性检查 |
| **可靠性** | 页面刷新丢失任务 | 断点续传 + IndexedDB 持久化 |
| **安全性** | API Key 存浏览器 | 后端代理，Key 不暴露 |
| **扩展性** | 硬编码流程 | Pipeline 可插拔，自定义工作流 |
