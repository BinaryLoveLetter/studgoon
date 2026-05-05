import { BaseAgent } from '../agents/BaseAgent.js';
import { IMAGE_TEMPLATES } from '../providers/image.js';

const STORYBOARD_SYSTEM_PROMPT = `你是分镜师+美术指导，根据剧本生成三类图片的英文 Prompt。

2条铁律：
1. 同一角色在所有 Prompt 中的外观描述必须一致（相同发型/瞳色/服装关键词）
2. 每个 Prompt 必须具体可执行：角色外观 + 动作/表情 + 场景环境 + 镜头角度 + 灯光风格

输出严格JSON：
{
  "characterImages": [
    {
      "name": "角色名",
      "role": "protagonist/antagonist/...",
      "prompt": "英文角色立绘 Prompt（全身像，含外观+服装+标志性特征+姿势+表情）",
      "neg": "英文负面 Prompt",
      "templateId": "standing_portrait/three_view/bust/...",
      "size": "1024x1536"
    }
  ],
  "sceneImages": [
    {
      "name": "场景名",
      "episodeRange": "第1-10集",
      "prompt": "英文场景图 Prompt（全景，含环境+氛围+时间+天气+光影）",
      "neg": "英文负面 Prompt",
      "templateId": "wide_shot/interior/exterior/...",
      "size": "1344x768"
    }
  ],
  "panels": [
    {
      "episodeNumber": 1,
      "panelIndex": 0,
      "shotType": "close-up/medium/wide/establishing",
      "description": "中文画面描述（50字内）",
      "prompt": "英文分镜 Prompt（含角色外观+动作+场景+镜头+灯光）",
      "neg": "英文负面 Prompt",
      "cameraMove": "static/pan/zoom-in/zoom-out/dolly",
      "lighting": "natural/dramatic/soft/backlit/neon",
      "emotion": "情绪关键词",
      "characterTags": ["角色名"],
      "duration": 3,
      "transition": "cut/dissolve/smash/fade"
    }
  ],
  "characterAnchors": {
    "角色名": "consistent English appearance keywords for this character"
  }
}`;

const HIT_DRAMA_STORYBOARD_EXTRA = `

红果爆款额外规则（1条）：
每集拆解为3-5个面板：1个钩子面板(特写/大特写)+1-2个冲突面板+1个悬念面板(定格/黑屏)。
场景图至少包含：主角住所、反派据点、关键公共场景。`;

export class StoryboardAgent extends BaseAgent {
  constructor() {
    super('StoryboardAgent', { temperature: 0.6, maxTokens: 10000 });
  }

  async execute(input) {
    const { episodeWriting, scenes, characters, worldbuilding, style, genreType } = input;
    const isHitDrama = genreType === 'hitShortDrama';

    const hasFullScripts = episodeWriting?.episodes?.length > 0;
    const sourceLabel = hasFullScripts ? `${episodeWriting.episodes.length}集完整剧本` : `${scenes?.scenes?.length || 0}个场景`;

    this.log(`分镜生成: ${sourceLabel} (类型: ${genreType || '默认'})`);

    const charAnchors = this._buildCharacterAnchors(characters);
    const charTemplate = IMAGE_TEMPLATES.character?.[0] || {};
    const sceneTemplate = IMAGE_TEMPLATES.scene?.[0] || {};

    const styleInfo = style ? `视觉风格: ${style.visualStyle || '未定'} | 色调: ${style.colorTone || '未定'} | 节奏: ${style.pacing || '未定'}` : '';

    const episodesContent = hasFullScripts
      ? episodeWriting.episodes.map(ep => {
          const scriptPreview = (ep.script || '').slice(0, 400);
          return `第${ep.episodeNumber}集《${ep.title || '未命名'}》
钩子: ${ep.hook?.description || '无'}
悬念: ${ep.cliffhanger?.description || '无'}
出场: ${(ep.characters || []).join('、')}
剧本:
${scriptPreview}`;
        }).join('\n\n')
      : (scenes?.scenes || []).map((s, i) => {
          return `场景${i + 1}: ${s.title || '未命名'} | ${s.location || '?'} | ${s.emotionTone || '?'}(${s.emotionIntensity || '?'}/10)
动作: ${(s.action || '').slice(0, 100)}`;
        }).join('\n\n');

    const sceneLocations = this._extractSceneLocations(episodeWriting, scenes, worldbuilding);

    const systemPrompt = isHitDrama
      ? STORYBOARD_SYSTEM_PROMPT + HIT_DRAMA_STORYBOARD_EXTRA
      : STORYBOARD_SYSTEM_PROMPT;

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `根据以下剧本生成三类图片的英文 Prompt：

=== 角色外观锚点（所有 Prompt 必须使用这些关键词） ===
${Object.entries(charAnchors).map(([name, desc]) => `${name}: ${desc}`).join('\n')}

=== 剧本内容 ===
${episodesContent}

=== 场景地点 ===
${sceneLocations}

${styleInfo}

要求：

【角色图】为每个主要角色生成1张立绘 Prompt：
- 全身像，包含完整外观描述（发型发色+瞳色+肤色+体型+标志性特征+服装+姿势+表情）
- 角色图模板默认: standing_portrait, 尺寸 ${charTemplate.size || '1024x1536'}
- 示例: silver-haired woman with piercing blue eyes, pale skin, athletic build, scar across left cheek, black leather jacket over white tank top, dark jeans, combat boots, standing with arms crossed, defiant expression, full body portrait, three-point lighting, clean gradient background

【场景图】为每个重要场景生成1张全景 Prompt：
- 全景，包含完整环境描述（地点+建筑+氛围+时间+天气+光影+色调）
- 场景图模板默认: wide_shot, 尺寸 ${sceneTemplate.size || '1344x768'}
- 示例: dimly lit underground parking garage, concrete pillars, flickering fluorescent lights, rain leaking through ceiling cracks, puddles reflecting neon signs, cold blue-grey color palette, wide establishing shot, cinematic composition, volumetric fog

【分镜面板】每集3-5个面板：
- 钩子面板用特写，冲突面板用中景，悬念面板用定格
- prompt必须包含角色外观锚点关键词
- neg统一写: deformed, blurry, low quality, watermark, text, cropped` },
      ], { temperature: 0.6, maxTokens: isHitDrama ? 12000 : 10000 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.panels?.length && !parsed?.characterImages?.length) {
        throw new Error('分镜生成失败');
      }

      if (!parsed.characterAnchors || Object.keys(parsed.characterAnchors).length === 0) {
        parsed.characterAnchors = charAnchors;
      }

      for (const ci of (parsed.characterImages || [])) {
        if (!ci.templateId) ci.templateId = 'standing_portrait';
        if (!ci.size) ci.size = charTemplate.size || '1024x1536';
        if (!ci.neg) ci.neg = 'deformed, blurry, low quality, watermark, text, cropped, cut off feet';
      }

      for (const si of (parsed.sceneImages || [])) {
        if (!si.templateId) si.templateId = 'wide_shot';
        if (!si.size) si.size = sceneTemplate.size || '1344x768';
        if (!si.neg) si.neg = 'close-up, character focus, blurry, low quality, flat, no depth, watermark';
      }

      return parsed;
    });

    const charCount = result.characterImages?.length || 0;
    const sceneCount = result.sceneImages?.length || 0;
    const panelCount = result.panels?.length || 0;
    this.log(`分镜完成: ${charCount}角色图 + ${sceneCount}场景图 + ${panelCount}分镜面板`);
    return result;
  }

  _buildCharacterAnchors(characters) {
    return (characters?.characters || []).reduce((acc, c) => {
      if (c.appearance || c.name) {
        const appearance = c.appearance || c.basicInfo?.appearance || '';
        const clothing = c.clothing || c.basicInfo?.clothing || '';
        acc[c.name] = [appearance, clothing].filter(Boolean).join(', ');
      }
      return acc;
    }, {});
  }

  _extractSceneLocations(episodeWriting, scenes, worldbuilding) {
    const locations = new Set();

    if (episodeWriting?.episodes?.length) {
      for (const ep of episodeWriting.episodes) {
        const script = ep.script || '';
        const locationMatches = script.match(/场\d+-\d+\s+(.+?)(?:\s+日|\s+夜|\s+黄昏|\s+黎明)/g) || [];
        for (const m of locationMatches) {
          const loc = m.replace(/场\d+-\d+\s+/, '').replace(/\s+(日|夜|黄昏|黎明)$/, '').trim();
          if (loc) locations.add(loc);
        }
      }
    }

    if (scenes?.scenes?.length) {
      for (const s of scenes.scenes) {
        if (s.location) locations.add(s.location);
      }
    }

    if (worldbuilding?.geography) {
      locations.add(worldbuilding.geography);
    }

    return locations.size > 0
      ? Array.from(locations).slice(0, 20).map((l, i) => `${i + 1}. ${l}`).join('\n')
      : '（未提取到具体场景地点，请根据剧本内容推断）';
  }
}
