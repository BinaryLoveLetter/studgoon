import { BaseAgent } from './BaseAgent.js';

const WRITER_SYSTEM_PROMPT = `你是一个专业的影视编剧。你的任务是将导演的节拍表转化为结构化的剧本。

## 输出要求
你必须输出严格的 JSON 格式：

{
  "scenes": [
    {
      "sceneId": "s1",
      "beatId": 1,
      "location": "场景地点",
      "timeOfDay": "时间（早晨/中午/下午/傍晚/深夜/凌晨）",
      "weather": "天气（晴/阴/雨/雪/雾）",
      "atmosphere": "氛围描述（10-20字）",
      "dialogues": [
        {
          "character": "角色名",
          "text": "台词内容",
          "emotion": "情绪/语气",
          "action": "动作描述（可选）"
        }
      ],
      "duration": 时长(秒, 数字),
      "cameraHint": "镜头提示（如'中景跟拍'/'特写'/'全景'）",
      "narration": "旁白文字（可选，无则省略）"
    }
  ]
}

## 创作原则
1. 对话要自然口语化，符合角色性格和当前情绪
2. 每个场景要有明确的视觉画面感
3. 台词要推动情节发展，避免废话
4. 动作描写要简洁有力
5. 时长分配要合理：对话戏3-8秒，动作戏2-5秒，转场1-2秒

## 角色引用格式
在对话中引用角色时使用 @角色名 格式。

## 输出格式
只输出 JSON 数组。`;

export class WriterAgent extends BaseAgent {
  constructor(options = {}) {
    super('WriterAgent', { temperature: 0.7, maxTokens: 6144, ...options });
  }

  async execute(beatSheet, config = {}) {
    const beatsCount = beatSheet.beats?.length || 0;
    const charNames = (beatSheet.characters || []).map(c => c.name).join(', ');
    this.log(`开始创作剧本: ${beatsCount} 个节点, 角色: [${charNames}]`);

    const beatSummary = (beatSheet.beats || []).map(b =>
      `节点${b.id} [${b.type}] ${b.title}: ${b.description}`
    ).join('\n');

    const charInfo = (beatSheet.characters || []).map(c =>
      `- ${c.name} (${c.role}/${c.archetype}): ${c.appearance_summary || ''}`
    ).join('\n');

    const messages = [
      { role: 'system', content: WRITER_SYSTEM_PROMPT },
      { role: 'user', content: `请根据以下节拍表创作完整剧本:\n\n## 作品信息\n标题: ${beatSheet.title}\n类型: ${beatSheet.genre}\n风格: ${JSON.stringify(beatSheet.style)}\n\n## 角色\n${charInfo}\n\n## 节拍表\n${beatSummary}` },
    ];

    const result = await this._callWithRetry(() => this._callLLM(messages));
    const output = this.parseJSON(result.content);

    if (!output?.scenes) {
      this.log('解析编剧输出失败', 'error');
      throw new Error('编剧 Agent 输出解析失败');
    }

    this.log(`完成! ${output.scenes.length} 个场景`);
    this.emit('complete', { agent: this.name, output });

    return output;
  }
}
