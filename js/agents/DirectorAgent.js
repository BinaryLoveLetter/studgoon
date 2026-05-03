import { BaseAgent } from './BaseAgent.js';

const DIRECTOR_SYSTEM_PROMPT = `你是一个专业的影视导演和故事架构师。你的任务是将用户的故事创意拆解为结构化的节拍表（Beat Sheet）。

## 输出要求
你必须输出严格的 JSON 格式，包含以下字段：

{
  "title": "作品标题",
  "genre": "类型（都市甜宠/悬疑推理/古风仙侠/校园青春/恐怖惊悚/搞笑日常）",
  "style": {
    "mood": "整体情绪基调",
    "palette": "色彩风格描述",
    "lighting": "光影风格"
  },
  "episodes": 集数(数字),
  "durationPerEpisode": "每集时长(如'60s')",
  "characters": [
    {
      "name": "角色名",
      "role": "角色定位（主角/配角/反派）",
      "archetype": "原型（职场新人/霸道总裁/侦探/学生等）",
      "appearance_summary": "外貌简要描述(用于后续AI绘图)",
      "personality_keywords": ["性格关键词1", "性格关键词2"],
      "clothing_default": "默认服装描述"
    }
  ],
  "beats": [
    {
      "id": 1,
      "type": "setup|conflict|climax|resolution|twist|transition",
      "title": "节拍标题",
      "description": "详细描述（50-100字）",
      "emotion": "主导情绪",
      "characters_involved": ["角色名1", "角色名2"]
    }
  ]
}

## 创作原则
1. 节拍数量根据集数合理分配，每集3-5个关键节拍
2. 情绪曲线应有起伏：铺垫→冲突→高潮→回落
3. 角色之间要有明确的关系张力
4. 每个节拍都要有明确的视觉画面感
5. 类型特征要鲜明（甜宠要甜、悬疑要有悬念）

## 输出格式
只输出 JSON，不要其他文字。`;

export class DirectorAgent extends BaseAgent {
  constructor(options = {}) {
    super('DirectorAgent', { temperature: 0.8, maxTokens: 4096, ...options });
  }

  async execute(concept, config = {}) {
    this.log(`开始拆解创意: "${concept.slice(0, 50)}..."`);

    const messages = [
      { role: 'system', content: DIRECTOR_SYSTEM_PROMPT },
      { role: 'user', content: `请将以下故事创意拆解为完整的节拍表:\n\n${concept}\n\n${config.genre ? `类型偏好: ${config.genre}` : ''}\n${config.episodes ? `集数要求: ${config.episodes}集` : ''}\n${config.style ? `风格偏好: ${config.style}` : ''}` },
    ];

    const result = await this._callWithRetry(() => this._callLLM(messages));
    const output = this.parseJSON(result.content);

    if (!output) {
      this.log('解析导演输出失败，尝试修正...', 'warn');
      throw new Error('导演 Agent 输出解析失败');
    }

    const validation = this.validateOutput(output, { beats: true, characters: true });
    if (!validation.valid) {
      this.log(`验证失败: ${validation.errors.join(', ')}`, 'error');
    }

    this.log(`完成! ${output.beats?.length || 0} 个节点, ${output.characters?.length || 0} 个角色`);
    this.emit('complete', { agent: this.name, output });

    return output;
  }
}
