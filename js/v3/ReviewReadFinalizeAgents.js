import { BaseAgent } from '../agents/BaseAgent.js';

const REVIEW_SYSTEM_PROMPT = `你是一位严苛的剧本医生（Script Doctor），你的工作是找出剧本中的结构性问题、逻辑漏洞和情感断裂。

审查维度（每个维度0-10分）：

1. **结构完整性** - 大纲节点是否覆盖了结构模板的每个拍？转折是否有因果？
2. **角色弧光** - 主角是否有低谷？弧光是否有变化？缺陷是否在剧情中体现？
3. **对白质量** - 是否符合角色声音？是否有"作者附体"的对白？是否Show Don't Tell？
4. **情感连贯** - 场景间情绪衔接是否自然？是否有情绪跳变？
5. **世界观一致** - 世界规则是否矛盾？前史散落是否均匀？
6. **节奏感** - 是否有拖沓？是否有信息过载？反转是否合理？
7. **商业潜力** - 开头3分钟是否有钩子？每集结尾是否有悬念？

输出格式（严格JSON）：
{
  "overallScore": 6.5,
  "dimensions": [
    { "name": "结构完整性", "score": 7, "comment": "..." },
    { "name": "角色弧光", "score": 5, "comment": "..." },
    { "name": "对白质量", "score": 8, "comment": "..." },
    { "name": "情感连贯", "score": 6, "comment": "..." },
    { "name": "世界观一致", "score": 7, "comment": "..." },
    { "name": "节奏感", "score": 5, "comment": "..." },
    { "name": "商业潜力", "score": 7, "comment": "..." }
  ],
  "criticalIssues": [
    {
      "severity": "error",
      "location": "场景7-场景8",
      "issue": "情绪从9骤降到2，缺少过渡",
      "suggestion": "在场景7末尾增加一个缓冲节拍"
    }
  ],
  "improvements": [
    {
      "priority": "high",
      "target": "主角弧光",
      "current": "主角缺少灵魂黑夜",
      "suggested": "在场景12-13之间增加一个主角崩溃的节拍"
    }
  ],
  "highlights": [
    "开场的钩子非常强",
    "角色B的对白很有辨识度"
  ]
}`;

const HIT_DRAMA_REVIEW_EXTRA = `

🔥 红果爆款短剧额外审查维度（加入dimensions数组）：

8. **钩子密度** - 每集前3秒是否有黄金钩子？每2集是否有小反转？钩子是否足够吸引人？
9. **断崖悬念率** - 每集结尾是否有断崖悬念？悬念回收率如何？是否有"假悬念"？
10. **付费卡点合理性** - 付费卡点是否在"爽点前"截断？卡点后是否有足够强的钩子拉回？
11. **爽感节奏** - 是否遵循"受辱→反击→再受辱→大反击"循环？观众是否有持续的情绪释放？
12. **爆款潜质** - 开局3集是否能让人上瘾？是否有"名场面"可以出圈传播？

红果质量检查清单（逐项打分0-10）：
- [ ] 每集≥500字，推荐600-800字
- [ ] 开篇3集有爆点（极致绝境/亲眼撞见/身份震撼/死亡重生/荒诞反差）
- [ ] 每集至少1个冲突/爽点
- [ ] 台词≤2行，每句≤10字
- [ ] 有台词人设≤20个
- [ ] 每10集有一个强力卡点（身份揭秘/生死悬念/情感逆转/真相反转）
- [ ] 主要角色前10集全部登场
- [ ] 核心矛盾前5集建立
- [ ] 避免连续3个静态对话场景
- [ ] 动作描写具体可执行（❌"很生气"→✅"攥紧拳头，指甲陷入掌心"）
- [ ] 全剧节奏：1-5集极速建世界+3集小爆 | 6-30集三集一小爆五集一大爆 | 31-60集终极冲突 | 61-90集收尾 | 91-100集大结局`;

const MCKEE_REVIEW_DIMENSIONS = `

📖 McKee故事经济学审查维度（加入dimensions数组）：

13. **Story Value逆转** - 每个场景的价值状态是否发生了逆转？是否存在"水戏"（开始和结束价值相同）？价值交替是否越来越强烈？
14. **Story Gap递增** - 角色的期望与结果之间的Gap是否逐场增大？高潮的Gap是否最大？
15. **三层冲突并存** - 内在冲突/人际冲突/外在冲突是否同时存在且互相影响？是否缺少某一层？
16. **Controlling Idea贯穿** - 是否有明确的控制思想？每个场景是否表达了控制思想的某个面向？`;

export class ReviewAgent extends BaseAgent {
  constructor() {
    super('ReviewAgent', { temperature: 0.4, maxTokens: 6000 });
  }

  async execute(input) {
    const { scenes, characters, worldbuilding, outline, breakdownOption, concept, genreType } = input;
    const isHitDrama = genreType === 'hitShortDrama';

    this.log(`全面自审: ${scenes?.scenes?.length || 0}个场景 (类型: ${genreType || '默认'})`);

    const scenesSummary = (scenes?.scenes || []).map((s, i) =>
      `${i + 1}. [${s.location || '?'} | ${s.timeOfDay || '?'}] ${s.title || ''} | 情绪:${s.emotionIntensity || '?'} | 目的:${s.purpose || '?'}`
    ).join('\n');

    const charArcs = (characters?.characters || []).map(c => {
      const cp = (c.arc?.controlPoints || []).map(p => `${p.label}:${p.emotionValue}`).join('→');
      return `${c.name}(${c.role}): ${c.arc?.type || '?'} | ${cp} | 缺陷:${c.arc?.fatalFlaw || '无'}`;
    }).join('\n');

    const systemPrompt = isHitDrama
      ? REVIEW_SYSTEM_PROMPT + HIT_DRAMA_REVIEW_EXTRA + MCKEE_REVIEW_DIMENSIONS
      : REVIEW_SYSTEM_PROMPT + MCKEE_REVIEW_DIMENSIONS;

    let extraReviewReq = '';
    if (isHitDrama) {
      extraReviewReq = `
6. 必须审查钩子密度（每集前3秒是否有钩子）
7. 必须审查断崖悬念率（每集结尾是否有悬念）
8. 必须审查付费卡点位置是否在"爽点前"
9. 必须审查爽感节奏是否循环
10. 必须评估爆款潜质
11. overallScore 是所有维度（基础7+爆款5=12个）的加权平均`;
    }

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `请对以下剧本进行全面审查：

概念: ${concept || '未定义'}
类型: ${genreType || '未定义'}
${breakdownOption ? `剧名: ${breakdownOption.title}\nLogline: ${breakdownOption.logline}` : ''}

场景列表:
${scenesSummary || '无场景数据'}

角色弧光:
${charArcs || '无角色数据'}

${worldbuilding ? `世界观规则: ${worldbuilding.keyRules?.join('、') || '无'}` : ''}

${outline ? `大纲节点: ${(outline.mainPlot || []).map((b, i) => `${i + 1}.[${b.beatName}] ${b.keyEvent || b.content?.slice(0, 50)}`).join('\n')}` : ''}

要求：
1. 每个维度必须给出具体评论，不能只写"良好"
2. criticalIssues 至少3条（如果有的话）
3. improvements 按优先级排列
4. highlights 至少2条（找出好的地方）
5. overallScore 是所有评分维度的加权平均${extraReviewReq}` },
      ], { temperature: 0.4, maxTokens: isHitDrama ? 8000 : 6000 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.dimensions?.length) {
        throw new Error('自审生成失败');
      }
      return parsed;
    });

    this.log(`自审完成: 总分${result.overallScore}, ${result.criticalIssues?.length || 0}个关键问题`);
    return result;
  }

  async quickReview(stepKey, stepData) {
    this.log(`快速审查: ${stepKey}`);

    const quickPrompt = `请用1-2句话评价以下${stepKey}步骤的输出质量，指出最关键的一个问题：\n\n${JSON.stringify(stepData).slice(0, 2000)}`;

    const response = await this._callLLM([
      { role: 'system', content: '你是剧本质量检查员，只指出最关键的问题。' },
      { role: 'user', content: quickPrompt },
    ], { temperature: 0.3, maxTokens: 500 });

    return response.content;
  }
}

const READTHROUGH_SYSTEM_PROMPT = `你是一位沉浸式阅读体验设计师，你的任务是将场景列表转化为"通读脚本"——一种让编剧像观众一样体验故事的形式。

通读脚本的要求：
1. 按时间线顺序排列所有场景
2. 场景之间用"---"分隔
3. 动作描写用（括号）标注
4. 对白用角色名：格式
5. 在关键转折处添加【导演注】
6. 在情绪变化处添加【情绪标记】
7. 标注预估时长

输出格式（严格JSON）：
{
  "readThroughScript": "完整的通读脚本文本",
  "totalDuration": "预估总时长",
  "actBreaks": [
    { "position": "场景X之后", "label": "第一幕结束" }
  ],
  "emotionalPeaks": [
    { "sceneIndex": 5, "intensity": 9, "note": "主角发现真相" }
  ],
  "pacingNotes": "节奏评价和建议"
}`;

export class ReadThroughAgent extends BaseAgent {
  constructor() {
    super('ReadThroughAgent', { temperature: 0.6, maxTokens: 8000 });
  }

  async execute(input) {
    const { scenes, characters, outline } = input;

    this.log(`通读体验: ${scenes?.scenes?.length || 0}个场景`);

    const scenesDetail = (scenes?.scenes || []).map((s, i) => {
      const dialogue = (s.dialogue || []).map(d =>
        `${d.character}: ${d.line} ${d.direction ? `(${d.direction})` : ''}`
      ).join('\n');

      return `--- 场景${i + 1}: ${s.title || '未命名'} ---
地点: ${s.interiorExterior || '?'}景 ${s.location || '?'} | ${s.timeOfDay || '?'}
目的: ${s.purpose || '未定义'}
过渡: ${s.transition || '直接切'}

${s.action || '无动作描写'}

${dialogue || '（无对白）'}

情绪: ${s.emotionTone || '?'} (${s.emotionIntensity || '?'}/10)
音效: ${s.soundCue || '无'}
预估: ${s.durationEstimate || '?'}秒`;
    }).join('\n\n');

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: READTHROUGH_SYSTEM_PROMPT },
        { role: 'user', content: `请将以下场景列表转化为通读脚本：

${scenesDetail}

角色列表:
${(characters?.characters || []).map(c => `${c.name}(${c.role}): ${c.arc?.voice?.speechPattern || '无声音定义'}`).join('\n')}

${outline ? `大纲结构: ${(outline.mainPlot || []).map(b => b.beatName).join(' → ')}` : ''}

要求：
1. 通读脚本要让人读起来像在看剧，不是在看文档
2. 在每个幕结束处标注【幕间】
3. 在情绪高峰处标注【高潮点】
4. 总时长估算要合理` },
      ], { temperature: 0.6 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.readThroughScript) {
        throw new Error('通读脚本生成失败');
      }
      return parsed;
    });

    this.log(`通读完成: 预估${result.totalDuration || '未知'}`);
    return result;
  }
}

const FINALIZE_SYSTEM_PROMPT = `你是一位剧本终审编辑，负责将所有创作成果整合为最终剧本文档。

终本格式要求：
1. 封面页：剧名、类型、集数、创作日期
2. 创作摘要：概念、破题选择、结构模板
3. 世界观设定：时间线、地理、规则
4. 角色档案：每个角色的完整弧光和声音定义
5. 剧本正文：按场景编号，包含动作、对白、情绪标注
6. 附录：关键道具清单、情绪曲线数据

输出格式（严格JSON）：
{
  "title": "剧名",
  "metadata": {
    "genre": "类型",
    "structure": "结构模板",
    "totalScenes": 0,
    "estimatedDuration": "预估时长",
    "createdAt": "日期"
  },
  "summary": {
    "concept": "概念",
    "logline": "logline",
    "theme": "核心主题"
  },
  "worldSetting": { ... },
  "characterProfiles": [ ... ],
  "script": "完整剧本文本（markdown格式）",
  "appendix": {
    "keyProps": [ ... ],
    "emotionCurveData": [ ... ],
    "reviewScore": 0
  }
}`;

export class FinalizeAgent extends BaseAgent {
  constructor() {
    super('FinalizeAgent', { temperature: 0.3, maxTokens: 10000 });
  }

  async execute(input) {
    const { scenes, characters, worldbuilding, outline, breakdownOption, concept, reviewResult, readThroughNotes, style, structure, genreType } = input;

    this.log(`剧本终本: 整合所有创作成果`);

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: FINALIZE_SYSTEM_PROMPT },
        { role: 'user', content: `请将以下所有创作成果整合为最终剧本文档：

概念: ${concept || '未定义'}
类型: ${genreType || '未定义'}
结构: ${structure || '未定义'}
${style ? `风格: 视觉-${style.visualStyle || '未定'}, 文字-${style.textStyle || '未定'}` : ''}
${breakdownOption ? `剧名: ${breakdownOption.title}\nLogline: ${breakdownOption.logline}\n内在冲突: ${breakdownOption.innerConflict}\n外在冲突: ${breakdownOption.outerConflict}` : ''}

${worldbuilding ? `世界观:\n时间线: ${worldbuilding.timeline}\n地理: ${worldbuilding.geography}\n规则: ${worldbuilding.keyRules?.join('、')}` : ''}

${characters ? `角色:\n${characters.characters.map(c =>
  `${c.name}(${c.role}): 弧光-${c.arc?.type || '?'} | 缺陷-${c.arc?.fatalFlaw || '?'} | 声音-${c.arc?.voice?.speechPattern || '?'}`
).join('\n')}` : ''}

${outline ? `大纲:\n${outline.mainPlot.map((b, i) => `${i + 1}.[${b.beatName}] ${b.content?.slice(0, 80)}`).join('\n')}` : ''}

${scenes ? `场景列表:\n${scenes.scenes.map((s, i) =>
  `${i + 1}. ${s.title} | ${s.location} | ${s.emotionTone}(${s.emotionIntensity}/10)`
).join('\n')}` : ''}

${reviewResult ? `自审结果: 总分${reviewResult.overallScore}` : ''}

${readThroughNotes ? `通读备注: ${readThroughNotes.pacingNotes || '无'}` : ''}

要求：
1. 剧本正文用markdown格式，场景用##标题
2. 对白用**角色名**：格式
3. 动作描写用斜体
4. 情绪标注用[情绪:XX]格式
5. 确保所有角色声音一致
6. 确保所有场景有过渡方式` },
      ], { temperature: 0.3 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.script) {
        throw new Error('终本生成失败');
      }
      return parsed;
    });

    this.log(`终本完成: ${result.title || '未命名'}, ${result.metadata?.totalScenes || 0}个场景`);
    return result;
  }
}
