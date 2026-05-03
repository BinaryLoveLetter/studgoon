import { BaseAgent } from '../agents/BaseAgent.js';
import { STRUCTURE_TEMPLATES, CAMERA_TRANSITIONS } from './schema.js';

const TRANSITION_VOCAB = CAMERA_TRANSITIONS.map(t => `${t.key}(${t.name})`).join('、');

const OUTLINE_SYSTEM_PROMPT = `你是一位专业编剧，擅长基于结构模板创作完整的故事大纲。

核心原则：
1. 大纲的每个节点必须对应结构模板的某个"拍"(beat)
2. 每个节点必须有明确的情绪值和涉及角色
3. 副线必须与主线交织，不能独立存在
4. 转折点必须有因果逻辑，不能突兀

输出格式（严格JSON）：
{
  "title": "故事标题",
  "logline": "一句话概述",
  "mainPlot": [
    {
      "beatName": "对应结构模板的拍名",
      "position": 0,
      "content": "这一拍发生什么（100-200字）",
      "emotionValue": 50,
      "characters": ["角色名"],
      "keyEvent": "核心事件描述",
      "subplotLink": "与哪条副线关联（如有）"
    }
  ],
  "subplots": [
    {
      "name": "副线名称",
      "description": "副线概述",
      "startPosition": 20,
      "endPosition": 80,
      "linkedMainBeats": ["拍名1", "拍名2"]
    }
  ],
  "turningPoints": [
    {
      "position": 25,
      "description": "转折描述",
      "cause": "因为什么",
      "effect": "导致什么"
    }
  ]
}`;

const HIT_DRAMA_OUTLINE_EXTRA = `

🔥 红果爆款短剧特殊规则：
1. 开局炸裂：前3集必须有一个震撼事件（死亡/背叛/重生/身份揭露），不能慢慢铺垫
2. 钩子密度：每2集必须有一个小反转或新信息抛出，不能让观众感到无聊
3. 付费墙标记：在mainPlot中，标记isPaywall=true的节点表示此处应设置付费卡点
4. 断崖悬念：每个卷的最后一集必须有断崖式悬念
5. 爽感节奏：情绪曲线必须是"受辱→反击→再受辱→大反击"的循环，不能一直低沉
6. 身份揭露：至少安排3次身份/秘密揭露，每次比上次更震撼
7. 反派升级：反派必须层层升级，每次以为解决了，发现背后还有更大的
8. 每个节点的content中必须标注该节点覆盖的集数范围（如"第1-3集"）`;

export class OutlineAgent extends BaseAgent {
  constructor() {
    super('OutlineAgent', { temperature: 0.8, maxTokens: 6000 });
  }

  async execute(input) {
    const { concept, breakdownOption, structure, style, genreType } = input;

    const template = STRUCTURE_TEMPLATES[structure] || STRUCTURE_TEMPLATES.threeAct;
    const isHitDrama = genreType === 'hitShortDrama';

    this.log(`生成大纲: 结构=${template.name}, 类型=${genreType || '默认'}, 概念="${concept}"`);

    const beatsGuide = template.beats.map(b => {
      let line = `- ${b.name} (${b.pct}): ${b.desc || ''}`;
      if (b.isPaywall) line += ' [付费卡点]';
      if (b.isMegaTwist) line += ' [超级反转]';
      return line;
    }).join('\n');

    const systemPrompt = isHitDrama
      ? OUTLINE_SYSTEM_PROMPT + HIT_DRAMA_OUTLINE_EXTRA
      : OUTLINE_SYSTEM_PROMPT;

    let extraRequirements = '';
    if (isHitDrama) {
      const episodeStructure = template.episodeStructure;
      const volumeStrategy = template.volumeStrategy;

      extraRequirements = `
6. 每集内部结构必须遵循钩子引擎：
${episodeStructure ? Object.entries(episodeStructure).map(([k, v]) =>
  `   - ${k}: ${v.duration} — ${v.desc}`
).join('\n') : '   （未定义单集结构）'}

7. 卷章划分必须遵循：
${volumeStrategy ? Object.entries(volumeStrategy).map(([epCount, volumes]) =>
  `   ${epCount}集版: ${volumes.map(v => `${v.name}(${v.episodes}集)`).join(' → ')}`
).join('\n') : '   （未定义卷章策略）'}

8. 必须标注付费卡点位置（isPaywall: true）
9. 必须标注超级反转位置（isMegaTwist: true）
10. 每个节点的content必须标注覆盖的集数范围`;
    }

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `请基于以下信息创作故事大纲：

概念: ${concept}
${breakdownOption ? `剧名: ${breakdownOption.title}\nLogline: ${breakdownOption.logline}\n内在冲突: ${breakdownOption.innerConflict}\n外在冲突: ${breakdownOption.outerConflict}` : ''}
结构模板: ${template.name} (${template.desc})
${style ? `风格: 视觉-${style.visualStyle || '未定'}, 文字-${style.textStyle || '未定'}` : ''}

结构模板的节拍表:
${beatsGuide}

要求：
1. 大纲的每个节点必须对应上述节拍表中的某个"拍"
2. 每个节点100-200字，描述具体发生的事件
3. emotionValue范围0-100（0=极度绝望，100=极度喜悦）
4. 至少1条副线，与主线交织
5. 转折点必须有因果逻辑${extraRequirements}` },
      ], { temperature: isHitDrama ? 0.9 : 0.8, maxTokens: isHitDrama ? 8000 : 6000 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.mainPlot?.length) {
        throw new Error('大纲生成失败');
      }
      return parsed;
    });

    this.log(`大纲完成: ${result.mainPlot.length}个主节点, ${result.subplots?.length || 0}条副线`);
    return result;
  }
}

const SCENE_SYSTEM_PROMPT = `你是一位场景设计师，擅长将大纲拆解为具体的拍摄场景，并为每个场景撰写导演级的写作描述。

核心原则：
1. 每个场景必须有明确的目的（推进情节/揭示信息/触发情绪）
2. 场景之间的衔接必须自然，使用专业转场术语：${TRANSITION_VOCAB}
3. 动作描写要客观，不带主观形容词
4. 对白要符合角色声音定义
5. 情绪提示要标注强度
6. narration（旁白）独立于角色对白，用于画外音解说/内心独白/时间跳跃过渡，首幕和转场场景必须有旁白

输出格式（严格JSON）：
{
  "scenes": [
    {
      "order": 1,
      "title": "场景标题",
      "location": "地点",
      "timeOfDay": "日/夜/黄昏/黎明",
      "interiorExterior": "内/外",
      "characters": ["角色名"],
      "purpose": "场景目的",
      "transition": "从上一场景如何过渡",
      "action": "动作描写（客观描述发生的事）",
      "dialogue": [
        { "character": "角色名", "line": "台词", "direction": "（情绪/动作提示）" }
      ],
      "narration": "旁白/解说词（独立于角色对白，用于画外音解说，可为空字符串）",
      "emotionTone": "主导情绪",
      "emotionIntensity": 7,
      "cameraSuggestion": "镜头建议（可选）",
      "soundCue": "音效/音乐提示",
      "durationEstimate": "预估时长(秒)"
    }
  ]
}`;

const HIT_DRAMA_SCENE_EXTRA = `

🔥 红果爆款短剧场景特殊规则（参考红果官方编剧指南2025版）：

【节奏公式】3秒抓、10秒冲、30秒转、90秒环、结尾钩

【单集5段式结构】（每集120-180秒）
1. 黄金3秒(0-3s)：极致绝境/亲眼撞见/身份震撼/死亡重生/荒诞反差，不能从平淡开始
2. 10秒入戏(3-10s)：抛出核心冲突+人物关系+主角目标，无废话铺垫
3. 30秒反转(30s)：第一次情绪高潮，压→爆→压→爆，不让观众走神
4. 中段推进(30-150s)：每15-20秒一个小冲突/爽点/悬念，台词短碎狠，多用动作特写硬切
5. 断崖悬念(150-180s)：在最高潮/动作中/话到关键处戛然而止，观众"必须点下一集"

【对白铁律】
- 每句台词≤10字，说完就切，不留气口
- 多用短句、反问、命令句，少陈述句
- 有潜台词，不把话说满（"别去。"比"我很担心你所以不想你去"更有力）
- 能用画面展示的，不用台词说

【视觉化写作】
- 用△标注动作，动作必须具体可执行（演员能演）
- ❌"△徐溺很生气" → ✅"△徐溺攥紧拳头，指甲陷入掌心，眼眶通红"
- ❌"△他走了" → ✅"△他猛地转身，摔门而出，门框震了一下"

【付费卡点公式】卡点 = 高潮时刻 + 悬念/未完成 + 强烈情绪
- 身份揭秘型："其实，你的亲生父亲是..."（戛然而止）
- 生死悬念型：女主遇险，画面定格黑屏
- 情感逆转型："我爱的人，从来不是你。"
- 真相反转型："那晚的人，不是他。"

【全剧节奏】
- 1-5集：极速建世界+立人设+抛主线+3集小爆
- 6-30集：三集一小爆、五集一大爆，爽点与虐点交替
- 31-60集：终极冲突+连环反转+最大爽点
- 61-90集：矛盾解决+剧情收尾+再次提速
- 91-100集：大结局+彩蛋+伏笔+续集钩子

【场景格式】场X-Y 地点 时间 内/外
【特殊标记】△=动作描述 | 角色 os=内心想法 | 角色 VO=画外音 | 【闪回】...【闪出】=回忆
【每集字数】600-800字 | 时长120-180秒 | 有台词人设≤20个`;

export class SceneWorkshopAgent extends BaseAgent {
  constructor() {
    super('SceneWorkshopAgent', { temperature: 0.7, maxTokens: 8000 });
  }

  async execute(input) {
    const { outline, characters, worldbuilding, genreType } = input;
    const isHitDrama = genreType === 'hitShortDrama';

    this.log(`场景工坊: 基于大纲生成场景 (类型: ${genreType || '默认'})`);

    const charVoices = (characters?.characters || []).map(c =>
      `${c.name}: ${c.arc?.voice?.speechPattern || '未定义'} | 口头禅: "${c.arc?.voice?.catchphrase || '无'}" | 情绪表达: ${c.arc?.voice?.emotionalExpression || '未定义'}`
    ).join('\n');

    const systemPrompt = isHitDrama
      ? SCENE_SYSTEM_PROMPT + HIT_DRAMA_SCENE_EXTRA
      : SCENE_SYSTEM_PROMPT;

    let extraRequirements = '';
    if (isHitDrama) {
      extraRequirements = `
6. 每个场景=1集，必须包含5段式钩子结构
7. 每集必须有断崖悬念结尾
8. 对白每句不超过20字
9. 必须标注episodeNumber和volumeName
10. 付费卡点场景在"爽点前"截断`;
    }

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `请将以下大纲拆解为具体场景，并为每个场景撰写详细描述：

大纲主节点:
${(outline?.mainPlot || []).map((beat, i) => `${i + 1}. [${beat.beatName}] ${beat.content}`).join('\n')}

角色声音定义:
${charVoices || '未定义'}

${worldbuilding ? `世界观: ${worldbuilding.timeline}, ${worldbuilding.geography}\n关键规则: ${(worldbuilding.keyRules || []).join('、')}` : ''}

要求：
1. 每个大纲节点至少拆解为1-3个场景
2. 对白必须符合角色声音定义
3. 动作描写客观，不带主观形容词
4. emotionIntensity范围1-10
5. 场景之间要有过渡方式${extraRequirements}` },
      ], { temperature: isHitDrama ? 0.8 : 0.7, maxTokens: isHitDrama ? 10000 : 8000 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.scenes?.length) {
        throw new Error('场景生成失败');
      }
      return parsed;
    });

    this.log(`场景完成: ${result.scenes.length}个场景`);
    return result;
  }
}
