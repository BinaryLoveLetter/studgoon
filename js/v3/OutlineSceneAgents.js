﻿﻿﻿﻿﻿﻿import { BaseAgent } from '../agents/BaseAgent.js';
import { STRUCTURE_TEMPLATES, CAMERA_TRANSITIONS } from './schema.js';

const TRANSITION_VOCAB = CAMERA_TRANSITIONS.map(t => `${t.key}(${t.name})`).join('、');

const OUTLINE_SYSTEM_PROMPT = `你是编剧，基于结构模板创作故事大纲。

2条铁律：
1. 每个节点必须对应结构模板的某个"拍"(beat)，不能遗漏
2. 每个节点必须有因果逻辑，不能突兀转折

输出严格JSON：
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

红果爆款额外规则（1条）：
开局3集必须有震撼事件，每2集有小反转，情绪曲线必须是"受辱→反击→再受辱→大反击"循环。
每个节点content标注覆盖的集数范围（如"第1-3集"），付费卡点标记isPaywall=true，超级反转标记isMegaTwist=true。`;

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

    let episodeInfo = '';
    if (isHitDrama) {
      const episodeStructure = template.episodeStructure;
      const volumeStrategy = template.volumeStrategy;

      if (episodeStructure) {
        episodeInfo += `\n单集结构: ${Object.entries(episodeStructure).map(([k, v]) =>
          `${k}(${v.duration}): ${v.desc}`
        ).join(' → ')}`;
      }
      if (volumeStrategy) {
        episodeInfo += `\n卷章: ${Object.entries(volumeStrategy).map(([epCount, volumes]) =>
          `${epCount}集版: ${volumes.map(v => `${v.name}(${v.episodes}集)`).join('→')}`
        ).join(' | ')}`;
      }
    }

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `基于以下信息创作故事大纲：

概念: ${concept}
${breakdownOption ? `剧名: ${breakdownOption.title}\nLogline: ${breakdownOption.logline}\n核心冲突: 内在-${breakdownOption.innerConflict} | 外在-${breakdownOption.outerConflict}` : ''}
结构: ${template.name} (${template.desc})
${style ? `风格: ${style.visualStyle || '未定'}` : ''}

节拍表:
${beatsGuide}
${episodeInfo}

[必须] 每个节点对应节拍表的一个拍，100-200字
[必须] emotionValue范围0-100，至少1条副线
[建议] 转折点标注因果` },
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

const SCENE_SYSTEM_PROMPT = `你是场景设计师，将大纲拆解为拍摄场景。

职责边界：你只负责场景拆解和简短对白概要，完整剧本由后续步骤完成。

2条铁律：
1. 每个场景必须有明确目的（推进情节/揭示信息/触发情绪）
2. 场景间用专业转场衔接：${TRANSITION_VOCAB}

输出严格JSON：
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
      "action": "动作概要（50-100字，简明描述发生什么）",
      "dialogue": [
        { "character": "角色名", "line": "台词概要", "direction": "情绪提示" }
      ],
      "narration": "旁白概要（可为空）",
      "emotionTone": "主导情绪",
      "emotionIntensity": 7,
      "cameraSuggestion": "镜头建议",
      "soundCue": "音效提示",
      "durationEstimate": "预估秒数"
    }
  ]
}`;

const HIT_DRAMA_SCENE_EXTRA = `

红果爆款额外规则（1条）：
每个场景=1集，必须标注episodeNumber和volumeName。每集包含：开头钩子→冲突升级→断崖悬念结尾。
付费卡点场景在"爽点前"截断，标记isPaywall=true。`;

export class SceneWorkshopAgent extends BaseAgent {
  constructor() {
    super('SceneWorkshopAgent', { temperature: 0.7, maxTokens: 8000 });
  }

  async execute(input) {
    const { outline, characters, worldbuilding, genreType } = input;
    const isHitDrama = genreType === 'hitShortDrama';

    this.log(`场景工坊: 基于大纲生成场景 (类型: ${genreType || '默认'})`);

    const charVoices = (characters?.characters || []).map(c =>
      `${c.name}: ${c.arc?.voice?.speechPattern || '未定义'} | 口头禅:"${c.arc?.voice?.catchphrase || '无'}"`
    ).join('\n');

    const systemPrompt = isHitDrama
      ? SCENE_SYSTEM_PROMPT + HIT_DRAMA_SCENE_EXTRA
      : SCENE_SYSTEM_PROMPT;

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `将以下大纲拆解为场景：

大纲:
${(outline?.mainPlot || []).map((beat, i) => `${i + 1}. [${beat.beatName}] ${beat.content}`).join('\n')}

角色声音:
${charVoices || '未定义'}

${worldbuilding ? `世界规则: ${(worldbuilding.keyRules || []).join('、')}` : ''}

[必须] 每个大纲节点拆解为1-3个场景
[必须] emotionIntensity范围1-10
[建议] 对白只写概要（完整对白由后续步骤完成）
[建议] 动作简明（50-100字即可）` },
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
