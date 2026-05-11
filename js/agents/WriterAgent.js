import { BaseAgent } from './BaseAgent.js';
import { WRITER_SYSTEM_PROMPT } from './prompts/writer.js';

export class WriterAgent extends BaseAgent {
  constructor(options = {}) {
    super('WriterAgent', {
      temperature: 0.7,
      maxTokens: 8192,
      ...options,
    });
  }

  async execute(beatSheet, config = {}) {
    this.log(`处理节拍表: ${beatSheet.beats?.length || 0} 个节拍`);

    const characters = beatSheet.characters || [];
    const characterContext = characters
      .map(c => `@${c.name} as ${c.role} (${c.archetype || '角色'})`)
      .join('\n');

    const beatsText = (beatSheet.beats || [])
      .map((b, i) => `第${i + 1}集 [${b.type}]: ${b.title} - ${b.description} (情绪: ${b.emotion || '中性'})`)
      .join('\n');

    const styleText = beatSheet.style
      ? `视觉基调: ${beatSheet.style.mood || ''}, ${beatSheet.style.palette || ''}, ${beatSheet.style.lighting || ''}`
      : '';

    const systemPrompt = WRITER_SYSTEM_PROMPT
      .replace('{episodeCount}', String(beatSheet.episodes || 5))
      .replace('{durationPerEpisode}', beatSheet.durationPerEpisode || '60s');

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `角色列表:\n${characterContext}\n\n${styleText}\n\n节拍表:\n${beatsText}\n\n请生成完整结构化剧本。` },
    ];

    const result = await this._callWithRetry(() => this._callLLM(messages));
    const output = this.parseJSON(result.content);

    if (!output) {
      const fallback = this._buildFallbackScript(beatSheet);
      this.log('LLM 解析失败，使用回退剧本', 'warn');
      return fallback;
    }

    const validated = this.validateOutput(output, {
      episodes: true,
    });

    if (!validated.valid) {
      this.log(`输出校验失败: ${validated.errors.join(', ')}`, 'warn');
      return this._buildFallbackScript(beatSheet);
    }

    this.log(`剧本生成完成: ${output.episodes?.length || 0} 集`);
    this.emit('complete', { agent: this.name, output });

    return output;
  }

  _buildFallbackScript(beatSheet) {
    const episodes = (beatSheet.beats || []).map((beat, beatIdx) => ({
      episodeId: beatIdx + 1,
      title: beat.title || `第${beatIdx + 1}集`,
      scenes: [{
        sceneId: `s${beatIdx + 1}_1`,
        beatId: beat.id || beatIdx + 1,
        location: '室内',
        timeOfDay: '白天',
        weather: '晴',
        atmosphere: beat.emotion || '中性',
        dialogues: [{
          character: (beatSheet.characters?.[0]?.name || '角色A'),
          text: `这是关于${beat.description || '故事'}的场景。`,
          emotion: beat.emotion || '中性',
          action: '站立',
        }],
        duration: 15,
        cameraHint: '中景',
      }],
    }));

    return {
      episodes,
      characterList: beatSheet.characters || [],
    };
  }
}