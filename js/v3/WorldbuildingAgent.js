import { BaseAgent } from '../agents/BaseAgent.js';
import { createWorldBuilding, SEEDING_METHODS } from './schema.js';

const WORLD_SYSTEM_PROMPT = `你是一位世界观架构师，擅长构建完整、自洽、有深度的虚构世界。

核心原则：
1. 世界规则必须自洽，不能有逻辑矛盾
2. 社会阶层/权力结构必须有内在逻辑
3. 前史事件必须有因果关系
4. 散落策略必须自然，不能生硬地"告诉"观众

输出格式（严格JSON）：
{
  "timeline": "故事发生的时间背景",
  "geography": "地理环境描述",
  "techLevel": "科技水平描述",
  "socialClasses": ["阶层1", "阶层2"],
  "keyRules": ["规则1", "规则2"],
  "backstoryEvents": [
    {
      "date": "时间点",
      "title": "事件名称",
      "description": "事件描述",
      "impact": "对世界的影响"
    }
  ],
  "seedingStrategy": [
    {
      "eventTitle": "对应的前史事件",
      "method": "对白暗示/视觉线索/道具隐喻/角色行为/环境细节",
      "hintContent": "具体的暗示内容",
      "suggestedScenePosition": "建议在故事的哪个位置(百分比)",
      "subtlety": 50
    }
  ]
}`;

export class WorldbuildingAgent extends BaseAgent {
  constructor() {
    super('WorldbuildingAgent', { temperature: 0.8, maxTokens: 4096 });
  }

  async execute(input) {
    const { concept, breakdownOption, genreType } = input;

    this.log(`构建世界观: "${breakdownOption?.title || concept}"`);

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: WORLD_SYSTEM_PROMPT },
        { role: 'user', content: `请为以下故事构建完整的世界观：

概念: ${concept}
${breakdownOption ? `剧名: ${breakdownOption.title}\nLogline: ${breakdownOption.logline}` : ''}
类型: ${genreType || '不限'}

要求：
1. 至少5个前史事件，按时间顺序排列
2. 每个前史事件至少有1种散落策略
3. 散落策略要分布在故事的不同位置（不能全堆在开头或结尾）
4. subtlety 值范围 20-80（20=极难察觉，80=明显提示）
5. 世界规则至少3条，且不能互相矛盾` },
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
