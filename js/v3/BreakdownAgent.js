import { BaseAgent } from '../agents/BaseAgent.js';
import { createBreakdownOption } from './schema.js';

const BREAKDOWN_SYSTEM_PROMPT = `你是一位资深创意总监，擅长从简单概念中发掘出多种截然不同的故事方向。

核心原则：
1. 三个方案必须在【类型/风格/情绪】上明显不同，不能只是微调
2. 每个方案必须有独特的"钩子"——一句话就能让人想看
3. 内在冲突和外在冲突必须同时存在
4. 情绪曲线要有明显差异（如：A是过山车式，B是缓慢升温式，C是断崖式）

红果爆款开场钩子模板（至少选用一种）：
- 极致绝境：断头台铡刀落下前3秒/丧尸破门倒计时/炸弹引爆前
- 亲眼撞见：推开包厢门看见未婚夫搂着姐姐/撞见闺蜜和男友
- 身份震撼：DNA报告揭示真实身份/遗书曝光
- 死亡重生：被推进火海→再睁眼回到被求婚那天
- 荒诞反差：婚礼交换戒指时新郎转身跪向伴娘

输出格式（严格JSON）：
{
  "proposals": [
    {
      "label": "A",
      "title": "剧名（吸引人的标题）",
      "logline": "一句话高概念摘要（50字以内）",
      "openingHook": "开场钩子（前3秒画面描述）",
      "innerConflict": "主角内心的矛盾",
      "outerConflict": "主角面临的外部威胁",
      "targetEmotions": ["恐惧", "感动"],
      "styleTags": ["悬疑", "情感"],
      "mainCharacters": [
        { "name": "角色名", "role": "主角/对手/盟友", "arcHint": "弧光方向简述" }
      ],
      "emotionCurve": [30, 50, 40, 15, 85],
      "themeStatement": "这部作品想表达的核心主题"
    }
  ]
}`;

export class BreakdownAgent extends BaseAgent {
  constructor() {
    super('BreakdownAgent', { temperature: 1.2, maxTokens: 4096 });
  }

  async execute(input) {
    const { concept, genreType, styleHints } = input;

    this.log(`破题: "${concept}" (类型: ${genreType})`);

    const userPrompt = `请基于以下概念，生成3个截然不同的故事方向：

概念/主题: ${concept}
类型: ${genreType || '不限'}
${styleHints ? `风格偏好: ${styleHints}` : ''}

要求：
- 3个方案在类型、风格、情绪上必须明显不同
- 每个方案的标题要吸引人
- logline 必须在50字以内
- 情绪曲线提供5个关键节点的数值(0-100)`;

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: BREAKDOWN_SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ], { temperature: 1.2 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.proposals?.length) {
        throw new Error('破题生成失败：无法解析3个方案');
      }
      return parsed;
    });

    const proposals = result.proposals.map((p, i) =>
      createBreakdownOption({ ...p, label: ['A', 'B', 'C'][i] || String(i + 1) })
    );

    this.log(`生成了 ${proposals.length} 个破题方案`);
    return { proposals };
  }

  async generateVariant(originalOption, variationType) {
    const variations = {
      darker: '把这个故事的色调变得更黑暗/压抑',
      lighter: '增加更多幽默/温暖的元素',
      faster: '加快节奏，删除次要情节',
      moreCharacter: '深化某个配角的故事线',
      twistEnding: '给出一个意想不到的结局',
    };

    const direction = variations[variationType] || '生成一个类似但不同的变体';

    this.log(`生成变体: ${variationType}`);

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: BREAKDOWN_SYSTEM_PROMPT },
        { role: 'user', content: `基于以下方案，${direction}：

原方案: ${originalOption.title}
Logline: ${originalOption.logline}
内在冲突: ${originalOption.innerConflict}
外在冲突: ${originalOption.outerConflict}

请生成一个新的变体方案，保持核心概念但改变方向。` },
      ], { temperature: 1.1 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.proposals?.[0]) {
        throw new Error('变体生成失败');
      }
      return parsed.proposals[0];
    });

    return createBreakdownOption({ ...result, label: '变体' });
  }

  async mixOptions(selections) {
    this.log('混合方案生成');

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: BREAKDOWN_SYSTEM_PROMPT },
        { role: 'user', content: `用户希望混合以下元素：
${selections.map(s => `- 取方案${s.from}的: ${s.element}`).join('\n')}

请生成一个融合方案，保持内部逻辑一致性。` },
      ], { temperature: 1.0 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.proposals?.[0]) {
        throw new Error('混合方案生成失败');
      }
      return parsed.proposals[0];
    });

    return createBreakdownOption({ ...result, label: '融合' });
  }
}
