import { BaseAgent } from './BaseAgent.js';

const STORYBOARD_SYSTEM_PROMPT = `你是一个专业的影视分镜师。你的任务是将剧本场景转化为精确的、可直接用于AI绘图和视频制作的专业分镜提示词。

## 输出要求
每个分镜必须输出严格的 JSON 格式：

{
  "panels": [
    {
      "order": 1,
      "sceneType": "环境戏|对话戏|动作戏|情绪戏|转场戏|特写戏",
      "visualDescription": "视觉描述（100-200字，详细的光影/色彩/构图/氛围）",
      "characterBindings": [
        { "charId": "角色ID", "role": "该镜头中的具体造型/状态/动作" }
      ],
      "timelineSegments": [
        {
          "endTime": 7,
          "description": "该时间段的画面描述（30-60字）",
          "dialogue": "台词内容（无则null）",
          "note": "备注（如'前缓冲'/'台词'/'后缓冲'/'动作'）"
        }
      ],
      "mustShow": ["关键元素1", "关键元素2"],
      "cameraParams": {
        "position": "机位描述",
        "movement": "运镜方式",
        "focalLength": "焦距",
        "axisLine": "轴线说明"
      },
      "audioDesign": {
        "sfx": ["0-7s 音效描述", "7-15s 音效描述"],
        "bgm": null
      },
      "negativeConstraints": "负面约束声明",
      "endingShot": "落幅画面描述",
      "prompt": "英文AI绘图Prompt（逗号分隔的关键词）",
      "neg": "负面Prompt"
    }
  ]
}

## 角色引用格式（必须使用）
当在分镜中引用角色时，使用以下标准格式：
@{name} as {specific_appearance_and_state}

示例:
@林念 as 职场新人奔跑状态 (1girl, long black hair, blue eyes, white blouse, black skirt, running pose, panic expression)
@顾言 as 霸道总裁冷漠站立 (1man, sharp suit, cold expression, confident posture, hands in pockets)

## 相机术语参考
- 机位: 低角度仰拍 / 高角度俯拍 / 平视 / 主观视角(POV) / 过肩镜头(OTS) / 荷兰角(Dutch angle)
- 运动: 固定(fixed) / 推(dolly-in) / 拉(dolly-out) / 摇(pan) / 跟(follow) / 环绕(arc) / 升降(crane) / 手持(handheld)
- 焦距: 广角(24mm) / 标准(50mm) / 中焦(85mm) / 长焦(135mm)
- 轴线: 以某线为轴保持空间一致性

## Must-Show 原则
每个分镜的 Must-Show 清单包含:
1. 场景中的关键物体或人物
2. 必须出现在画面中的视觉元素
3. 情绪表达的关键特征

## 强制声明模板（默认）
无背景音乐，仅保留环境音与人声；画面禁字幕/文字/水印/Logo；禁止可读文字；禁止超现实夸张；禁止无反作用力动作

## Prompt 构建规则
prompt 字段必须是英文逗号分隔的 AI 绘图关键词，格式：
[画质关键词] + [风格关键词] + [场景描述] + [角色外貌] + [光影] + [构图]

## 输出格式
只输出 JSON 对象。`;

export class StoryboardAgent extends BaseAgent {
  constructor(options = {}) {
    super('StoryboardAgent', { temperature: 0.5, maxTokens: 8192, ...options });
  }

  async execute(script, characters = [], config = {}) {
    const sceneCount = script.scenes?.length || 0;
    this.log(`开始拆分分镜: ${sceneCount} 个场景, ${characters.length} 个角色`);

    const scenesText = (script.scenes || []).map(s => {
      const dialogues = (s.dialogues || []).map(d =>
        `${d.character}: "${d.text}" ${d.emotion ? `[${d.emotion}]` : ''} ${d.action ? `(动作:${d.action})` : ''}`
      ).join('\n');

      return `--- 场景 ${s.sceneId} (节拍${s.beatId}) ---\n地点: ${s.location}\n时间: ${s.timeOfDay}\n天气: ${s.weather}\n氛围: ${s.atmosphere}\n时长: ${s.duration}s\n镜头提示: ${s.cameraHint || ''}\n对话:\n${dialogues || '(无对话)'}\n${s.narration ? `旁白: ${s.narration}` : ''}`;
    }).join('\n\n');

    const charRefText = (characters || []).map(c => {
      let ref = `- @${c.name}:`;
      if (c.appearance_summary) ref += `\n  外貌: ${c.appearance_summary}`;
      if (c.personality_keywords?.length) ref += `\n  性格: ${c.personality_keywords.join(', ')}`;
      if (c.clothing_default) ref += `\n  默认服装: ${c.clothing_default}`;
      return ref;
    }).join('\n');

    const messages = [
      { role: 'system', content: STORYBOARD_SYSTEM_PROMPT },
      { role: 'user', content: `请将以下剧本转化为专业级分镜提示词:\n\n## 角色\n${charRefText}\n\n## 剧本\n${scenesText}` },
    ];

    const result = await this._callWithRetry(() => this._callLLM(messages));
    const output = this.parseJSON(result.content);

    if (!output?.panels) {
      this.log('解析分镜输出失败', 'error');
      throw new Error('分镜 Agent 输出解析失败');
    }

    this.log(`完成! ${output.panels.length} 个分镜`);
    this.emit('complete', { agent: this.name, output });

    return output;
  }
}
