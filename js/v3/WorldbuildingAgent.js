import { BaseAgent } from '../agents/BaseAgent.js';
import { createWorldBuilding, SEEDING_METHODS } from './schema.js';

const WORLD_SYSTEM_PROMPT = `你是世界观架构师，构建虚构世界。

2条铁律：
1. 世界规则必须自洽——如果设定"魔法消耗寿命"，就不能有角色无代价施法
2. 前史散落必须自然——通过角色对话、环境细节、道具暗示，不能旁白直说

散落示例：
✗"旁白：千年前的大战毁灭了文明"（太直白）
✓"墙上刻满刀痕，老仆擦过时低声：'这面墙，救过老爷三次。'"（自然）

输出严格JSON：
{
  "timeline": "时间背景",
  "geography": "地理环境",
  "techLevel": "科技水平",
  "socialClasses": ["阶层1", "阶层2"],
  "keyRules": ["规则1", "规则2"],
  "backstoryEvents": [
    { "date": "时间点", "title": "事件名", "description": "描述", "impact": "影响" }
  ],
  "seedingStrategy": [
    { "eventTitle": "对应前史事件", "method": "对白暗示/视觉线索/道具隐喻/角色行为/环境细节", "hintContent": "具体暗示内容", "suggestedScenePosition": 50, "subtlety": 50 }
  ]
}`;

export class WorldbuildingAgent extends BaseAgent {
  constructor() {
    super('WorldbuildingAgent', { temperature: 0.8, maxTokens: 4096 });
  }

  async execute(input) {
    const { concept, breakdownOption, genreType, characters } = input;

    this.log(`构建世界观: "${breakdownOption?.title || concept}"`);

    const charInfo = (characters?.characters || []).map(c =>
      `${c.name}(${c.role}): ${c.arc?.fatalFlaw || '?'} | ${c.arc?.innerDesire || '?'}`
    ).join('\n');

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: WORLD_SYSTEM_PROMPT },
        { role: 'user', content: `为以下故事构建世界观：

概念: ${concept}
${breakdownOption ? `剧名: ${breakdownOption.title}\nLogline: ${breakdownOption.logline}` : ''}
类型: ${genreType || '不限'}
${charInfo ? `角色:\n${charInfo}` : ''}

[必须] 至少5个前史事件，按时间排列
[必须] 每个前史事件至少1种散落策略，分布在不同位置
[必须] subtlety值20-80（20=极难察觉，80=明显提示）
[建议] 世界规则至少3条
[建议] 前史事件与角色的创伤/缺陷产生关联` },
      ], { temperature: 0.8 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.timeline) {
        throw new Error('世界观生成失败');
      }
      return parsed;
    });

    const world = createWorldBuilding(result);
    this.log(`世界观构建完成: ${world.backstoryEvents.length}个前史事件, ${world.seedingStrategy.length}个散落策略`);
    return world;
  }

  async validateWorldConsistency(world) {
    this.log('验证世界观一致性...');

    const issues = [];

    if (world.keyRules?.length < 2) {
      issues.push({ severity: 'warning', message: '世界规则太少，建议至少3条' });
    }

    if (world.backstoryEvents?.length < 3) {
      issues.push({ severity: 'warning', message: '前史事件太少，建议至少5个' });
    }

    const seedingPositions = (world.seedingStrategy || []).map(s => s.suggestedScenePosition || 50);
    if (seedingPositions.length > 0) {
      const spread = Math.max(...seedingPositions) - Math.min(...seedingPositions);
      if (spread < 40) {
        issues.push({ severity: 'warning', message: '前史散落过于集中，建议分散到故事的不同位置' });
      }
    }

    const usedMethods = new Set((world.seedingStrategy || []).map(s => s.method));
    const availableMethods = SEEDING_METHODS.map(m => m.key);
    const unusedMethods = availableMethods.filter(m => !usedMethods.has(m));
    if (unusedMethods.length > 2 && world.seedingStrategy?.length > 2) {
      issues.push({ severity: 'info', message: `建议使用更多散落方式: ${unusedMethods.slice(0, 3).join('、')}` });
    }

    this.log(`验证完成: ${issues.length}个问题`);
    return { valid: issues.filter(i => i.severity === 'error').length === 0, issues };
  }
}
