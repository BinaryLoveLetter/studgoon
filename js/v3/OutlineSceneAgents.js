import { BaseAgent } from '../agents/BaseAgent.js';
import { STRUCTURE_TEMPLATES } from './schema.js';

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

export class OutlineAgent extends BaseAgent {
  constructor() {
    super('OutlineAgent', { temperature: 0.8, maxTokens: 6000 });
  }

  async execute(input) {
    const { concept, breakdownOption, structure, style } = input;

    const template = STRUCTURE_TEMPLATES[structure] || STRUCTURE_TEMPLATES.threeAct;

    this.log(`生成大纲: 结构=${template.name}, 概念="${concept}"`);

    const beatsGuide = template.beats.map(b =>
      `- ${b.name} (${b.pct}): ${b.desc}`
    ).join('\n');

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: OUTLINE_SYSTEM_PROMPT },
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
5. 转折点必须有因果逻辑` },
      ], { temperature: 0.8 });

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
2. 场景之间的衔接必须自然（直接切/淡入/声音先行等）
3. 动作描写要客观，不带主观形容词
4. 对白要符合角色声音定义
5. 情绪提示要标注强度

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
      "emotionTone": "主导情绪",
      "emotionIntensity": 7,
      "cameraSuggestion": "镜头建议（可选）",
      "soundCue": "音效/音乐提示",
      "durationEstimate": "预估时长(秒)"
    }
  ]
}`;

export class SceneWorkshopAgent extends BaseAgent {
  constructor() {
    super('SceneWorkshopAgent', { temperature: 0.7, maxTokens: 8000 });
  }

  async execute(input) {
    const { outline, characters, worldbuilding } = input;

    this.log(`场景工坊: 基于大纲生成场景`);

    const charVoices = (characters?.characters || []).map(c =>
      `${c.name}: ${c.arc?.voice?.speechPattern || '未定义'} | 口头禅: "${c.arc?.voice?.catchphrase || '无'}" | 情绪表达: ${c.arc?.voice?.emotionalExpression || '未定义'}`
    ).join('\n');

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: SCENE_SYSTEM_PROMPT },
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
5. 场景之间要有过渡方式` },
      ], { temperature: 0.7 });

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
