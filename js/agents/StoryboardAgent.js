import { BaseAgent } from './BaseAgent.js';
import { STORYBOARD_SYSTEM_PROMPT } from './prompts/storyboard.js';
import { extractTemplateFromCharacter, generateAppearancePrompt } from '../utils/characterTemplate.js';

export class StoryboardAgent extends BaseAgent {
  constructor(options = {}) {
    super('StoryboardAgent', {
      temperature: 0.6,
      maxTokens: 8192,
      ...options,
    });
  }

  async execute(script, characters = [], config = {}) {
    const episodes = script?.episodes || [];
    this.log(`处理剧本: ${episodes.length} 集, ${characters.length || 0} 个角色`);

    // Phase 9: Use characterTemplate for structured appearance prompts
    const characterRefs = characters.map(c => {
      try {
        const template = c.characterTemplate || extractTemplateFromCharacter(c);
        const appearancePrompt = generateAppearancePrompt(template);
        return `@${c.name} as ${c.role || '角色'} (${appearancePrompt || c.appearance || '无额外描述'})`;
      } catch (_) {
        const traits = [c.archetype, c.appearance, c.traits].filter(Boolean).join(', ');
        return `@${c.name} as ${c.role || '角色'} (${traits || '无额外描述'})`;
      }
    }).join('\n');

    const scriptText = episodes.map(ep => {
      const scenesText = (ep.scenes || []).map(scene => {
        const dialoguesText = (scene.dialogues || []).map(d =>
          `  ${d.character}: "${d.text}" [${d.emotion}] (${d.action || ''})`
        ).join('\n');
        return `[${scene.sceneId}] ${scene.location}, ${scene.timeOfDay}, ${scene.weather}\n  氛围: ${scene.atmosphere}\n  镜头提示: ${scene.cameraHint}\n  时长: ${scene.duration}s\n${dialoguesText}`;
      }).join('\n\n');
      return `--- 第${ep.episodeId}集: ${ep.title} ---\n${scenesText}`;
    }).join('\n\n');

    const systemPrompt = STORYBOARD_SYSTEM_PROMPT;
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `角色参考:\n${characterRefs}\n\n剧本:\n${scriptText}\n\n请生成完整分镜方案，每个场景至少一个分镜格。` },
    ];

    const result = await this._callWithRetry(() => this._callLLM(messages));
    const output = this.parseJSON(result.content);

    if (!output) {
      const fallback = this._buildFallbackStoryboard(script, characters);
      this.log('LLM 解析失败，使用回退分镜', 'warn');
      return fallback;
    }

    const validated = this.validateOutput(output, {
      panels: true,
    });

    if (!validated.valid) {
      this.log(`输出校验失败: ${validated.errors.join(', ')}`, 'warn');
      return this._buildFallbackStoryboard(script, characters);
    }

    this.log(`分镜生成完成: ${output.panels?.length || 0} 个分镜格`);
    this.emit('complete', { agent: this.name, output });

    return output;
  }

  _buildFallbackStoryboard(script, characters) {
    const episodes = script?.episodes || [];
    const charRefs = (characters || []).map(c => c.name).join(', ') || '未指定';
    const panels = [];

    for (const ep of episodes) {
      for (const scene of ep.scenes || []) {
        panels.push({
          order: panels.length + 1,
          sceneType: '对话戏',
          episodeId: ep.episodeId,
          sceneId: scene.sceneId,
          visualDescription: `${scene.location}，${scene.timeOfDay}，${scene.weather}。${charRefs}。`,
          characterBindings: (characters || []).map(c => {
            try {
              const template = c.characterTemplate || extractTemplateFromCharacter(c);
              return { charId: c.name, role: generateAppearancePrompt(template) || `${c.name} (${c.role || '角色'})` };
            } catch (_) {
              return { charId: c.name, role: `${c.name} (${c.role || '角色'})` };
            }
          }),
          timelineSegments: [{
            endTime: scene.duration || 15,
            description: scene.atmosphere || '',
            dialogue: (scene.dialogues?.[0]?.text || ''),
            note: '',
          }],
          mustShow: [scene.location, ...(characters || []).map(c => c.name)].slice(0, 4),
          cameraParams: {
            position: '平视',
            movement: '固定机位',
            focalLength: '标准50mm',
            axisLine: '180度规则',
          },
          audioDesign: { sfx: [], bgm: null },
          negativeConstraints: 'no watermark, no text overlay, no UI elements, no low quality',
          endingShot: '',
          prompt: `${scene.location}, ${scene.timeOfDay}, ${scene.weather}, ${charRefs}, cinematic shot, professional lighting`,
        });
      }
    }

    return {
      panels,
      characterRefs: charRefs,
      totalPanels: panels.length,
    };
  }
}