import { BaseAgent } from '../agents/BaseAgent.js';
import { createCharacterArc, createCharacterVoice, createKeyProp, ARC_TYPES, FATAL_FLAWS } from './schema.js';

const CHARACTER_SYSTEM_PROMPT = `你是角色设计师，创造有深度、有弧光、有独特声音的角色。

2条铁律：
1. 主角弧光必须有低谷（灵魂黑夜）——没有低谷的角色是扁平的
2. 角色声音必须可区分——遮住名字也能认出是谁在说话

声音区分示例：
主角："你管得着吗？"（防御性短句）
反派："呵，有意思。"（轻蔑反问）
导师："别急，让子弹飞一会儿。"（从容比喻）

致命缺陷示例：
✗"自私"（太泛）
✓"为了保护女儿可以牺牲任何人——包括无辜者"（具体+动机）

输出严格JSON：
{
  "characters": [
    {
      "name": "角色名",
      "role": "protagonist/antagonist/ally/mentor/trickster",
      "basicInfo": { "age": "年龄段", "gender": "性别", "occupation": "职业" },
      "appearance": "外貌描述（英文，用于AI生图，如：long silver hair, piercing blue eyes, pale skin, athletic build, scar across left cheek）",
      "clothing": "日常服装（英文，如：black leather jacket, white tank top, dark jeans, combat boots）",
      "arc": {
        "type": "growth/redemption/tragedy/fall/corruption/flat",
        "initialState": "初始状态",
        "midTurning": "中间转折",
        "finalState": "最终状态",
        "innerDesire": "内在欲望",
        "outerGoal": "外在目标",
        "fatalFlaw": "致命缺陷（必须具体）",
        "ghostWound": "幽灵创伤（过去的创伤，不直接展示）",
        "controlPoints": [
          { "position": 0, "emotionValue": 30, "label": "起点" },
          { "position": 25, "emotionValue": 50, "label": "第一转折" },
          { "position": 50, "emotionValue": 40, "label": "中点" },
          { "position": 75, "emotionValue": 15, "label": "灵魂黑夜" },
          { "position": 100, "emotionValue": 85, "label": "高潮" }
        ]
      },
      "voice": {
        "speechPattern": "说话方式",
        "catchphrase": "口头禅",
        "emotionalExpression": "情绪表达方式",
        "tabooTopics": ["禁忌话题"],
        "vocabularyLevel": "simple/normal/complex",
        "sentenceLength": "short/medium/long",
        "humorStyle": "幽默风格"
      },
      "keyProps": [
        { "name": "道具名", "type": "character/symbolic/narrative", "appearance": "外观", "symbolicMeaning": "象征意义", "evolution": "剧情中变化" }
      ],
      "relationships": [
        { "target": "另一角色名", "type": "ally/rival/mentor/lover/family", "evolution": "关系演变" }
      ]
    }
  ]
}`;

export class CharacterArcAgent extends BaseAgent {
  constructor() {
    super('CharacterArcAgent', { temperature: 0.8, maxTokens: 6000 });
  }

  async execute(input) {
    const { concept, breakdownOption, worldbuilding, characterCount } = input;

    this.log(`设计角色弧光: ${characterCount || 3}个主要角色`);

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: CHARACTER_SYSTEM_PROMPT },
        { role: 'user', content: `为以下故事设计${characterCount || 3}个主要角色：

概念: ${concept}
${breakdownOption ? `剧名: ${breakdownOption.title}\nLogline: ${breakdownOption.logline}\n核心冲突: 内在-${breakdownOption.innerConflict} | 外在-${breakdownOption.outerConflict}` : ''}
${worldbuilding ? `世界规则: ${worldbuilding.keyRules?.join('、')}` : ''}

[必须] 主角弧光包含灵魂黑夜（emotionValue<30）
[必须] 每个角色voice可区分（不同的speechPattern和catchphrase）
[必须] 致命缺陷必须具体（不能只写"自私"）
[建议] 至少1个关键道具承载象征意义
[建议] 角色关系有演变` },
      ], { temperature: 0.8 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.characters?.length) {
        throw new Error('角色弧光生成失败');
      }
      return parsed;
    });

    const characters = result.characters.map(charData => {
      const arc = createCharacterArc({
        ...charData.arc,
        voice: createCharacterVoice(charData.voice),
        keyProps: (charData.keyProps || []).map(p => createKeyProp(p)),
        relationships: charData.relationships || [],
      });

      return {
        name: charData.name,
        role: charData.role,
        basicInfo: charData.basicInfo || {},
        appearance: charData.appearance || '',
        clothing: charData.clothing || '',
        arc,
      };
    });

    this.log(`设计了 ${characters.length} 个角色的弧光`);
    return { characters };
  }

  async validateCharacterArcs(characters) {
    this.log('验证角色弧光...');
    const issues = [];

    for (const char of characters) {
      const arc = char.arc;
      if (!arc) continue;

      const hasValley = arc.controlPoints?.some(p => p.emotionValue < 30);
      if (!hasValley) {
        issues.push({
          severity: 'error',
          character: char.name,
          message: `${char.name}的弧光缺少低谷（灵魂黑夜），角色会显得扁平`,
        });
      }

      if (arc.innerDesire && arc.outerGoal && arc.innerDesire === arc.outerGoal) {
        issues.push({
          severity: 'warning',
          character: char.name,
          message: `${char.name}的内在欲望和外在目标相同，缺少矛盾张力`,
        });
      }

      if (!arc.ghostWound) {
        issues.push({
          severity: 'warning',
          character: char.name,
          message: `${char.name}缺少幽灵创伤，行为动机可能不够深层`,
        });
      }

      if (!arc.voice?.speechPattern) {
        issues.push({
          severity: 'warning',
          character: char.name,
          message: `${char.name}缺少独特的声音定义，台词可能无法区分`,
        });
      }
    }

    const voicePatterns = characters.map(c => c.arc?.voice?.speechPattern).filter(Boolean);
    const uniqueVoices = new Set(voicePatterns);
    if (uniqueVoices.size < voicePatterns.length) {
      issues.push({
        severity: 'warning',
        character: '全体',
        message: '部分角色的说话方式过于相似，建议增加区分度',
      });
    }

    this.log(`验证完成: ${issues.length}个问题`);
    return { valid: issues.filter(i => i.severity === 'error').length === 0, issues };
  }
}
