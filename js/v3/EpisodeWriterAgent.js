import { BaseAgent } from '../agents/BaseAgent.js';

const EPISODE_WRITER_SYSTEM_PROMPT = `你是短剧编剧。将场景大纲写成完整剧本。

3条铁律（违反任何一条视为失败）：
1. script字段必须是完整剧本，不是大纲/概要/要点。每集包含：场景标题、△动作描写、角色对白、旁白
2. 每集开头必须有钩子（3秒内抓住观众），结尾必须有断崖悬念（戛然而止让观众必须看下一集）
3. 对白简短有力，每句优先≤15字，最长不超过25字。用潜台词，不把话说满

剧本格式：
场{集号}-{场号} 地点 时间 内/外
△动作描写（客观、具体、可执行）
角色名：台词
角色 os：内心想法
角色 VO：旁白/画外音
【闪回】...【闪出】
[情绪:强度/10]

动作描写示例：
✗"△他很生气" → ✓"△攥紧拳头，指甲陷入掌心"
✗"△她走了" → ✓"△猛地转身，摔门而出，门框震了一下"

输出严格JSON：
{
  "episodes": [{
    "episodeNumber": 1,
    "title": "集标题",
    "volumeName": "卷名",
    "durationEstimate": "秒数",
    "wordCount": "字数",
    "hook": { "type": "类型", "description": "开头钩子" },
    "cliffhanger": { "type": "类型", "description": "结尾悬念" },
    "script": "完整剧本文本",
    "characters": ["出场角色"],
    "emotionArc": { "start": 3, "peak": 8, "end": 6, "note": "走向" },
    "isPaywall": false,
    "tags": []
  }],
  "batchMeta": { "batchIndex": 0, "totalBatches": 0, "episodesInBatch": 0, "continuityNotes": "" }
}`;

const HIT_DRAMA_EPISODE_EXTRA = `

红果爆款额外规则（仅1条，优先级高于其他所有建议）：
每集必须遵循5段节奏：黄金3秒钩子 → 10秒入戏 → 30秒反转 → 中段每15秒一个爽点 → 断崖悬念结尾

字数：每集600-800字 | 时长120-180秒
付费卡点 = 高潮+悬念未完成+强烈情绪，在"爽点前"截断
全剧节奏：1-5集极速建世界+3集小爆 | 6-30集三集一小爆五集一大爆 | 31-60集终极冲突 | 61-90集收尾 | 91-100集大结局`;

const STYLE_EXAMPLES = {
  darkNoir: { dialogue: '低沉、克制、带刺', action: '阴影、雨夜、冷色调', example: '△烟头明灭，他没回头。\n陈默：你来得太晚了。' },
  sweetRomance: { dialogue: '轻快、带嗔、藏甜', action: '暖光、近景、柔焦', example: '△她踮脚够书架，脚下一滑。\n陆衍伸手揽住腰。\n陆衍：笨。' },
  hotRevenge: { dialogue: '短促、狠辣、反讽', action: '特写、硬切、强对比', example: '△她把离婚协议拍在桌上。\n苏晚：签字。三秒。' },
  suspense: { dialogue: '试探、留白、双关', action: '暗角、窥视镜头、慢推', example: '△门缝里，一只眼睛正盯着她。\n方远：你确定，那天晚上你一个人？' },
  comedy: { dialogue: '吐槽、反转、接地气', action: '夸张表情、快切、滑稽', example: '△他西装革履走进菜市场。\n大妈：小伙子，买鱼还是买豆腐？\n他：……买房。' },
  epic: { dialogue: '庄重、有仪式感、古韵', action: '大全景、慢镜头、金光', example: '△万军之前，他拔剑指天。\n将军：今日，不退。' },
};

export class EpisodeWriterAgent extends BaseAgent {
  constructor() {
    super('EpisodeWriterAgent', { temperature: 0.75, maxTokens: 8000 });
    this._batchProgress = null;
  }

  get batchProgress() {
    return this._batchProgress;
  }

  async execute(input) {
    const {
      scenes,
      characters,
      worldbuilding,
      outline,
      breakdownOption,
      concept,
      genreType,
      episodePlan,
      episodeWriting,
      style,
      structure,
      batchConfig,
    } = input;

    const isHitDrama = genreType === 'hitShortDrama';
    const totalEpisodes = this._getTotalEpisodes(episodePlan, scenes, genreType);

    this.log(`逐集写作: ${totalEpisodes}集 (类型: ${genreType || '默认'})`);

    const batchSize = batchConfig?.batchSize || this._calcBatchSize(totalEpisodes);
    const startEp = batchConfig?.startEpisode || 1;
    const endEp = Math.min(startEp + batchSize - 1, totalEpisodes);
    const batchIndex = batchConfig?.batchIndex || 0;
    const totalBatches = Math.ceil(totalEpisodes / batchSize);

    this._batchProgress = {
      currentBatch: batchIndex + 1,
      totalBatches,
      startEpisode: startEp,
      endEpisode,
      totalEpisodes,
    };

    this.emit('batchProgress', this._batchProgress);

    const charVoices = this._buildCharacterVoices(characters);
    const sceneMap = this._buildSceneMap(scenes, startEp, endEp);
    const prevEpisodesSummary = this._buildPrevEpisodesSummary(episodeWriting, startEp);

    const systemPrompt = isHitDrama
      ? EPISODE_WRITER_SYSTEM_PROMPT + HIT_DRAMA_EPISODE_EXTRA
      : EPISODE_WRITER_SYSTEM_PROMPT;

    const userPrompt = this._buildUserPrompt({
      concept,
      breakdownOption,
      outline,
      worldbuilding,
      charVoices,
      sceneMap,
      prevEpisodesSummary,
      startEp,
      endEp,
      totalEpisodes,
      isHitDrama,
      episodePlan,
      style,
      structure,
    });

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ], {
        temperature: isHitDrama ? 0.85 : 0.75,
        maxTokens: Math.min(8000 + (endEp - startEp) * 2000, 16000),
      });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.episodes?.length) {
        throw new Error('逐集剧本生成失败');
      }
      return parsed;
    });

    this.log(`批次${batchIndex + 1}/${totalBatches}完成: ${result.episodes.length}集`);
    return result;
  }

  async executeAll(input, onBatchComplete) {
    const { episodePlan, scenes, genreType } = input;
    const totalEpisodes = this._getTotalEpisodes(episodePlan, scenes, genreType);
    const batchSize = this._calcBatchSize(totalEpisodes);
    const totalBatches = Math.ceil(totalEpisodes / batchSize);

    const allEpisodes = [];
    const existingEpisodes = input.episodeWriting?.episodes || [];

    for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
      const startEp = batchIndex * batchSize + 1;
      const endEp = Math.min(startEp + batchSize - 1, totalEpisodes);

      this.log(`批次 ${batchIndex + 1}/${totalBatches}: 第${startEp}-${endEp}集`);

      const batchInput = {
        ...input,
        episodeWriting: { episodes: [...existingEpisodes, ...allEpisodes] },
        batchConfig: {
          batchSize,
          startEpisode: startEp,
          batchIndex,
        },
      };

      const batchResult = await this.execute(batchInput);

      allEpisodes.push(...batchResult.episodes);

      if (onBatchComplete) {
        onBatchComplete({
          batchIndex,
          totalBatches,
          episodesInBatch: batchResult.episodes.length,
          totalEpisodesCompleted: allEpisodes.length,
          totalEpisodes,
          progress: Math.round(((batchIndex + 1) / totalBatches) * 100),
        });
      }

      if (batchIndex < totalBatches - 1) {
        await new Promise(r => setTimeout(r, 500));
      }
    }

    return {
      episodes: allEpisodes,
      totalEpisodes: allEpisodes.length,
      batchMeta: {
        totalBatches,
        batchSize,
        completedAt: Date.now(),
      },
    };
  }

  _getTotalEpisodes(episodePlan, scenes, genreType) {
    if (episodePlan?.totalEpisodes) return episodePlan.totalEpisodes;
    if (genreType === 'hitShortDrama') return 80;
    if (genreType === 'longSeries') return 120;
    if (scenes?.scenes?.length) {
      const maxEp = Math.max(...scenes.scenes.map(s => s.episodeNumber || 0));
      return maxEp || scenes.scenes.length;
    }
    return 10;
  }

  _calcBatchSize(totalEpisodes) {
    if (totalEpisodes <= 5) return totalEpisodes;
    if (totalEpisodes <= 20) return 5;
    if (totalEpisodes <= 60) return 8;
    return 10;
  }

  _buildCharacterVoices(characters) {
    return (characters?.characters || []).map(c => {
      const voice = c.arc?.voice || {};
      return {
        name: c.name,
        role: c.role,
        speechPattern: voice.speechPattern || '自然口语',
        catchphrase: voice.catchphrase || '',
        emotionalExpression: voice.emotionalExpression || '',
        appearance: c.appearance || c.basicInfo?.appearance || '',
        clothing: c.clothing || c.basicInfo?.clothing || '',
        innerDesire: c.arc?.innerDesire || '',
        fatalFlaw: c.arc?.fatalFlaw || '',
      };
    });
  }

  _buildSceneMap(scenes, startEp, endEp) {
    const allScenes = scenes?.scenes || [];
    const filtered = allScenes.filter(s => {
      const ep = s.episodeNumber || s.order || 0;
      return ep >= startEp && ep <= endEp;
    });

    if (filtered.length > 0) return filtered;

    const perEp = Math.max(1, Math.floor(allScenes.length / (endEp - startEp + 1)));
    const startIdx = (startEp - 1) * perEp;
    const endIdx = Math.min(startIdx + perEp * (endEp - startEp + 1), allScenes.length);
    return allScenes.slice(startIdx, endIdx);
  }

  _buildPrevEpisodesSummary(episodeWriting, startEp) {
    if (!episodeWriting?.episodes?.length || startEp <= 1) return '';

    const prevEps = episodeWriting.episodes.filter(
      e => e.episodeNumber < startEp
    );

    if (prevEps.length === 0) return '';

    const recentEps = prevEps.slice(-3);
    return recentEps.map(ep => {
      const scriptPreview = (ep.script || '').slice(0, 300);
      return `第${ep.episodeNumber}集《${ep.title || '未命名'}》:
结尾悬念: ${ep.cliffhanger?.description || '无'}
情绪: ${ep.emotionArc?.start || '?'}→${ep.emotionArc?.peak || '?'}→${ep.emotionArc?.end || '?'}
出场: ${(ep.characters || []).join('、')}
末尾剧本:
${scriptPreview}`;
    }).join('\n\n');
  }

  _resolveStyleKey(style) {
    if (!style?.visualStyle) return null;
    const vs = style.visualStyle.toLowerCase();
    if (vs.includes('暗黑') || vs.includes('noir') || vs.includes('dark')) return 'darkNoir';
    if (vs.includes('甜') || vs.includes('romance') || vs.includes('甜宠')) return 'sweetRomance';
    if (vs.includes('复仇') || vs.includes('revenge') || vs.includes('爽')) return 'hotRevenge';
    if (vs.includes('悬疑') || vs.includes('suspense') || vs.includes('推理')) return 'suspense';
    if (vs.includes('喜剧') || vs.includes('comedy') || vs.includes('搞笑')) return 'comedy';
    if (vs.includes('史诗') || vs.includes('epic') || vs.includes('古风') || vs.includes('仙侠')) return 'epic';
    return null;
  }

  _buildUserPrompt({
    concept,
    breakdownOption,
    outline,
    worldbuilding,
    charVoices,
    sceneMap,
    prevEpisodesSummary,
    startEp,
    endEp,
    totalEpisodes,
    isHitDrama,
    episodePlan,
    style,
    structure,
  }) {
    const parts = [];

    parts.push(`写第${startEp}-${endEp}集完整剧本（共${totalEpisodes}集）。`);

    if (breakdownOption) {
      parts.push(`剧名: ${breakdownOption.title}
Logline: ${breakdownOption.logline}
核心冲突: 内在-${breakdownOption.innerConflict} | 外在-${breakdownOption.outerConflict}`);
    } else if (concept) {
      parts.push(`概念: ${concept}`);
    }

    if (style) {
      const styleKey = this._resolveStyleKey(style);
      const styleExample = styleKey ? STYLE_EXAMPLES[styleKey] : null;

      let styleSection = `风格: ${style.visualStyle || '未定'}`;
      if (style.textStyle) styleSection += ` | 文字: ${style.textStyle}`;
      if (style.colorTone) styleSection += ` | 色调: ${style.colorTone}`;
      if (style.pacing) styleSection += ` | 节奏: ${style.pacing}`;

      if (styleExample) {
        styleSection += `\n该风格对白特点: ${styleExample.dialogue}
该风格动作特点: ${styleExample.action}
风格示例:
${styleExample.example}`;
      }

      parts.push(styleSection);
    }

    if (structure) {
      parts.push(`结构: ${structure}`);
    }

    if (charVoices.length > 0) {
      const voiceLines = charVoices.map(c => {
        let line = `${c.name}(${c.role}): ${c.speechPattern}`;
        if (c.catchphrase) line += ` | 口头禅:"${c.catchphrase}"`;
        return line;
      });
      parts.push(`角色声音:\n${voiceLines.join('\n')}`);
    }

    if (worldbuilding?.keyRules?.length) {
      parts.push(`世界规则: ${worldbuilding.keyRules.slice(0, 5).join('、')}`);
    }

    if (outline?.mainPlot?.length) {
      const relevantBeats = outline.mainPlot.filter(b => {
        const pos = b.position || 0;
        const epRange = (endEp - startEp + 1) / totalEpisodes;
        const startPct = ((startEp - 1) / totalEpisodes) * 100;
        const endPct = (endEp / totalEpisodes) * 100;
        return pos >= startPct - 10 && pos <= endPct + 10;
      });

      if (relevantBeats.length > 0) {
        parts.push(`本批次对应大纲节拍:\n${relevantBeats.map(b => `·[${b.beatName}] ${(b.content || '').slice(0, 80)}`).join('\n')}`);
      }
    }

    if (sceneMap.length > 0) {
      const sceneLines = sceneMap.map((s, i) => {
        const epNum = s.episodeNumber || startEp + Math.floor(i / Math.max(1, Math.floor(sceneMap.length / (endEp - startEp + 1))));
        let line = `第${epNum}集: ${s.title || '未命名'} | ${s.location || '?'} | ${s.emotionTone || '?'}(${s.emotionIntensity || '?'}/10)`;
        if (s.action) line += `\n  动作: ${s.action.slice(0, 80)}`;
        if (s.dialogue?.length) {
          const dl = s.dialogue.map(d => `${d.character}:"${d.line}"`).join(' ');
          line += `\n  对白: ${dl.slice(0, 120)}`;
        }
        return line;
      });
      parts.push(`场景大纲:\n${sceneLines.join('\n')}`);
    }

    if (isHitDrama && episodePlan?.paywallPositions?.length) {
      const paywallInBatch = episodePlan.paywallPositions.filter(p => p >= startEp && p <= endEp);
      if (paywallInBatch.length > 0) {
        parts.push(`[必须] 第${paywallInBatch.join('、')}集是付费卡点，在爽点前截断`);
      }
    }

    if (prevEpisodesSummary) {
      parts.push(`上集回顾（保持连贯）:\n${prevEpisodesSummary}`);
    }

    const requirements = [];
    requirements.push(`[必须] 每集600-800字，完整剧本（不是大纲）`);
    requirements.push(`[必须] 每集开头钩子+结尾断崖悬念`);
    requirements.push(`[必须] 对白符合角色声音定义，简短有力`);
    if (isHitDrama) {
      requirements.push(`[必须] 5段节奏: 3秒钩子→10秒入戏→30秒反转→中段爽点→断崖结尾`);
    }
    requirements.push(`[建议] 动作用△标注，具体可执行`);
    requirements.push(`[建议] 旁白/内心独白用os和VO区分`);

    parts.push(requirements.join('\n'));

    return parts.join('\n\n');
  }
}
