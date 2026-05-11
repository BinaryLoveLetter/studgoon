import { BaseAgent } from './BaseAgent.js';
import { DIRECTOR_SYSTEM_PROMPT } from './prompts/director.js';

export class DirectorAgent extends BaseAgent {
  constructor(options = {}) {
    super('DirectorAgent', {
      temperature: 0.8,
      maxTokens: 4096,
      ...options,
    });
  }

  async execute(concept, config = {}) {
    this.log(`处理创意: "${concept.slice(0, 60)}..."`);

    const genre = config.genre || '都市甜宠';
    const episodeCount = config.episodeCount || 5;
    const durationPerEpisode = config.durationPerEpisode || '60s';

    const systemPrompt = DIRECTOR_SYSTEM_PROMPT
      .replace('{genre}', genre)
      .replace('{episodeCount}', String(episodeCount))
      .replace('{durationPerEpisode}', durationPerEpisode);

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `请根据以下创意构思节拍表和角色设定：\n\n${concept}` },
    ];

    const result = await this._callWithRetry(() => this._callLLM(messages));
    const output = this.parseJSON(result.content);

    if (!output) {
      const fallback = this._buildFallbackBeatSheet(concept, episodeCount);
      this.log('LLM 解析失败，使用回退节拍表', 'warn');
      return fallback;
    }

    const validated = this.validateOutput(output, {
      beats: true,
      style: true,
      characters: true,
    });

    if (!validated.valid) {
      this.log(`输出校验失败: ${validated.errors.join(', ')}`, 'warn');
      const fallback = this._buildFallbackBeatSheet(concept, episodeCount);
      return fallback;
    }

    this.log(`节拍表生成完成: ${output.beats?.length || 0} 个节拍, ${output.characters?.length || 0} 个角色`);
    this.emit('complete', { agent: this.name, output });

    return {
      ...output,
      episodes: episodeCount,
      durationPerEpisode,
    };
  }

  _buildFallbackBeatSheet(concept, episodeCount = 5) {
    const beatTypes = ['setup', 'conflict', 'rising', 'climax', 'resolution'];
    const beats = [];
    for (let i = 0; i < episodeCount; i++) {
      beats.push({
        id: i + 1,
        type: beatTypes[Math.min(i, beatTypes.length - 1)],
        title: `第${i + 1}集`,
        description: `基于"${concept}"的第${i + 1}个节拍`,
        emotion: ['好奇', '紧张', '焦虑', '感动', '甜蜜'][Math.min(i, 4)],
      });
    }

    return {
      beats,
      style: {
        mood: '轻松甜蜜',
        palette: '暖色调',
        lighting: '自然光',
      },
      characters: [
        { name: '角色A', role: '女主', archetype: '主角' },
        { name: '角色B', role: '男主', archetype: '主角' },
      ],
      episodes: episodeCount,
      durationPerEpisode: '60s',
    };
  }
}