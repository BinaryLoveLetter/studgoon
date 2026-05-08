﻿﻿﻿﻿﻿﻿import { BaseAgent } from '../agents/BaseAgent.js';

const REVIEW_SYSTEM_PROMPT = `你是剧本医生，找出剧本中的结构性问题。

5个审查维度（每个0-10分）：

1. **结构** - 大纲是否覆盖结构模板的每个拍？转折是否有因果？副线是否收束？
2. **角色** - 主角是否有低谷？缺陷是否在剧情体现？声音是否可区分？
3. **情绪** - 场景间情绪衔接是否自然？是否有跳变？高潮是否有铺垫？
4. **逻辑** - 世界规则是否矛盾？场景依赖是否有漏洞？动机是否合理？
5. **钩子** - 开头3秒是否有钩子？每集结尾是否有悬念？付费卡点是否在爽点前？

输出严格JSON：
{
  "overallScore": 6.5,
  "dimensions": [
    { "name": "结构", "score": 7, "comment": "具体问题" },
    { "name": "角色", "score": 5, "comment": "具体问题" },
    { "name": "情绪", "score": 6, "comment": "具体问题" },
    { "name": "逻辑", "score": 7, "comment": "具体问题" },
    { "name": "钩子", "score": 7, "comment": "具体问题" }
  ],
  "criticalIssues": [
    { "severity": "error", "location": "场景7→8", "issue": "情绪从9骤降到2", "suggestion": "增加缓冲节拍" }
  ],
  "improvements": [
    { "priority": "high", "target": "主角弧光", "current": "缺少灵魂黑夜", "suggested": "场景12-13间增加崩溃节拍" }
  ],
  "highlights": ["开场钩子很强", "角色B对白有辨识度"]
}`;

const HIT_DRAMA_REVIEW_EXTRA = `

红果爆款额外关注（合并到上述5个维度中评分，不单独列维度）：
- 钩子维度额外检查：每2集是否有小反转？爽感节奏是否循环（受辱→反击→再受辱→大反击）？
- 逻辑维度额外检查：付费卡点是否在爽点前截断？断崖悬念是否是"假悬念"？
- overallScore 是5个维度的加权平均（钩子权重x2）`;

export class ReviewAgent extends BaseAgent {
  constructor() {
    super('ReviewAgent', { temperature: 0.4, maxTokens: 4000 });
  }

  async execute(input) {
    const { scenes, characters, worldbuilding, outline, breakdownOption, concept, genreType, episodeWriting } = input;
    const isHitDrama = genreType === 'hitShortDrama';

    this.log(`全面自审: ${episodeWriting?.episodes?.length || scenes?.scenes?.length || 0}${episodeWriting?.episodes?.length ? '集完整剧本' : '个场景'} (类型: ${genreType || '默认'})`);

    const hasFullScripts = episodeWriting?.episodes?.length > 0;

    const scenesSummary = hasFullScripts
      ? episodeWriting.episodes.map((ep, i) =>
          `${i + 1}. 第${ep.episodeNumber}集《${ep.title || '?'}》| 钩子:${ep.hook?.type || '?'} | 悬念:${ep.cliffhanger?.type || '?'} | 字数:${ep.wordCount || ep.script?.length || '?'}${ep.isPaywall ? ' | [付费卡点]' : ''}`
        ).join('\n')
      : (scenes?.scenes || []).map((s, i) =>
          `${i + 1}. [${s.location || '?'} | ${s.timeOfDay || '?'}] ${s.title || ''} | 情绪:${s.emotionIntensity || '?'} | 目的:${s.purpose || '?'}`
        ).join('\n');

    const charArcs = (characters?.characters || []).map(c => {
      const cp = (c.arc?.controlPoints || []).map(p => `${p.label}:${p.emotionValue}`).join('→');
      return `${c.name}(${c.role}): ${c.arc?.type || '?'} | ${cp} | 缺陷:${c.arc?.fatalFlaw || '无'}`;
    }).join('\n');

    const systemPrompt = isHitDrama
      ? REVIEW_SYSTEM_PROMPT + HIT_DRAMA_REVIEW_EXTRA
      : REVIEW_SYSTEM_PROMPT;

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `审查以下剧本：

概念: ${concept || '未定义'}
类型: ${genreType || '未定义'}
${breakdownOption ? `剧名: ${breakdownOption.title}\nLogline: ${breakdownOption.logline}` : ''}

${hasFullScripts ? '逐集剧本:' : '场景列表:'}
${scenesSummary || '无数据'}

角色弧光:
${charArcs || '无数据'}

${worldbuilding ? `世界规则: ${worldbuilding.keyRules?.join('、') || '无'}` : ''}
${outline ? `大纲: ${(outline.mainPlot || []).map((b, i) => `${i + 1}.[${b.beatName}] ${b.keyEvent || b.content?.slice(0, 50)}`).join('\n')}` : ''}

[必须] 每个维度给出具体评论，不能只写"良好"
[必须] criticalIssues至少2条
[必须] highlights至少2条` },
      ], { temperature: 0.4, maxTokens: isHitDrama ? 6000 : 4000 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.dimensions?.length) {
        throw new Error('自审生成失败');
      }
      return parsed;
    });

    this.log(`自审完成: 总分${result.overallScore}, ${result.criticalIssues?.length || 0}个关键问题`);
    return result;
  }

  async quickReview(stepKey, stepData) {
    this.log(`快速审查: ${stepKey}`);

    const quickPrompt = `用1-2句话评价以下${stepKey}步骤的输出质量，指出最关键的一个问题：\n\n${JSON.stringify(stepData).slice(0, 2000)}`;

    const response = await this._callLLM([
      { role: 'system', content: '你是剧本质量检查员，只指出最关键的问题。' },
      { role: 'user', content: quickPrompt },
    ], { temperature: 0.3, maxTokens: 500 });

    return response.content;
  }
}

const READTHROUGH_SYSTEM_PROMPT = `你是沉浸式阅读体验设计师，将场景列表转化为"通读脚本"——让编剧像观众一样体验故事。

通读脚本要求：
1. 按时间线排列，场景间用"---"分隔
2. 动作用（括号）标注
3. 对白用角色名：格式
4. 关键转折处加【导演注】
5. 情绪变化处加【情绪标记】

输出严格JSON：
{
  "readThroughScript": "完整通读脚本文本",
  "totalDuration": "预估总时长",
  "actBreaks": [{ "position": "场景X后", "label": "第一幕结束" }],
  "emotionalPeaks": [{ "sceneIndex": 5, "intensity": 9, "note": "主角发现真相" }],
  "pacingNotes": "节奏评价和建议"
}`;

export class ReadThroughAgent extends BaseAgent {
  constructor() {
    super('ReadThroughAgent', { temperature: 0.6, maxTokens: 8000 });
  }

  async execute(input) {
    const { scenes, characters, outline, episodeWriting } = input;

    const hasFullScripts = episodeWriting?.episodes?.length > 0;

    this.log(`通读体验: ${hasFullScripts ? `${episodeWriting.episodes.length}集完整剧本` : `${scenes?.scenes?.length || 0}个场景`}`);

    const scenesDetail = hasFullScripts
      ? episodeWriting.episodes.map((ep, i) => {
          return `--- 第${ep.episodeNumber}集: ${ep.title || '未命名'} ---
钩子: ${ep.hook?.type || '无'} - ${ep.hook?.description || ''}
悬念: ${ep.cliffhanger?.type || '无'} - ${ep.cliffhanger?.description || ''}
${ep.isPaywall ? '【付费卡点】' : ''}
情绪: ${ep.emotionArc?.start || '?'}→${ep.emotionArc?.peak || '?'}→${ep.emotionArc?.end || '?'}

${ep.script || '（无剧本内容）'}`
        }).join('\n\n')
      : (scenes?.scenes || []).map((s, i) => {
      const dialogue = (s.dialogue || []).map(d =>
        `${d.character}: ${d.line} ${d.direction ? `(${d.direction})` : ''}`
      ).join('\n');

      return `--- 场景${i + 1}: ${s.title || '未命名'} ---
地点: ${s.interiorExterior || '?'}景 ${s.location || '?'} | ${s.timeOfDay || '?'}
目的: ${s.purpose || '未定义'}
过渡: ${s.transition || '直接切'}

${s.action || '无动作描写'}

${dialogue || '（无对白）'}

情绪: ${s.emotionTone || '?'} (${s.emotionIntensity || '?'}/10)
音效: ${s.soundCue || '无'}
预估: ${s.durationEstimate || '?'}秒`;
    }).join('\n\n');

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: READTHROUGH_SYSTEM_PROMPT },
        { role: 'user', content: `将以下内容转化为通读脚本：

${scenesDetail}

角色:
${(characters?.characters || []).map(c => `${c.name}(${c.role}): ${c.arc?.voice?.speechPattern || '无声音定义'}`).join('\n')}

${outline ? `大纲: ${(outline.mainPlot || []).map(b => b.beatName).join(' → ')}` : ''}

[必须] 通读脚本要让人读起来像在看剧，不是看文档
[建议] 幕结束处标注【幕间】，情绪高峰标注【高潮点】` },
      ], { temperature: 0.6 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.readThroughScript) {
        throw new Error('通读脚本生成失败');
      }
      return parsed;
    });

    this.log(`通读完成: 预估${result.totalDuration || '未知'}`);
    return result;
  }
}

const FINALIZE_SYSTEM_PROMPT = `你是剧本终审编辑，整合所有创作成果为最终剧本文档。

如果有逐集写作的完整剧本，直接使用其script字段，不要重写或缩写。

输出严格JSON：
{
  "title": "剧名",
  "metadata": { "genre": "类型", "structure": "结构模板", "totalEpisodes": 0, "totalScenes": 0, "estimatedDuration": "预估时长", "createdAt": "日期" },
  "summary": { "concept": "概念", "logline": "logline", "theme": "核心主题" },
  "worldSetting": {},
  "characterProfiles": [],
  "script": "完整剧本文本（markdown格式，按集编排）",
  "episodeList": [{ "episodeNumber": 1, "title": "集标题", "wordCount": "字数", "hook": "钩子描述", "cliffhanger": "悬念描述", "isPaywall": false }],
  "appendix": { "keyProps": [], "emotionCurveData": [], "reviewScore": 0 }
}`;

export class FinalizeAgent extends BaseAgent {
  constructor() {
    super('FinalizeAgent', { temperature: 0.3, maxTokens: 10000 });
  }

  async execute(input) {
    const { scenes, characters, worldbuilding, outline, breakdownOption, concept, reviewResult, readThroughNotes, style, structure, genreType, episodeWriting } = input;

    this.log(`剧本终本: 整合所有创作成果${episodeWriting?.episodes?.length ? `（含${episodeWriting.episodes.length}集完整剧本）` : ''}`);

    const hasFullScripts = episodeWriting?.episodes?.length > 0;

    const episodesContent = hasFullScripts
      ? episodeWriting.episodes.map(ep => {
          return `--- 第${ep.episodeNumber}集: ${ep.title || '未命名'} ---
${ep.hook ? `【钩子】${ep.hook.type}: ${ep.hook.description}` : ''}
${ep.cliffhanger ? `【悬念】${ep.cliffhanger.type}: ${ep.cliffhanger.description}` : ''}
${ep.isPaywall ? '【付费卡点】' : ''}
${ep.script || ''}`
        }).join('\n\n')
      : null;

    const episodeListContent = hasFullScripts
      ? episodeWriting.episodes.map(ep =>
          `第${ep.episodeNumber}集《${ep.title || '未命名'}》| ${ep.wordCount || ep.script?.length || '?'}字 | 钩子:${ep.hook?.type || '无'} | 悬念:${ep.cliffhanger?.type || '无'}${ep.isPaywall ? ' | [付费卡点]' : ''}`
        ).join('\n')
      : null;

    const result = await this._callWithRetry(async () => {
      const response = await this._callLLM([
        { role: 'system', content: FINALIZE_SYSTEM_PROMPT },
        { role: 'user', content: `整合以下成果为最终剧本文档：

概念: ${concept || '未定义'}
类型: ${genreType || '未定义'}
结构: ${structure || '未定义'}
${style ? `风格: ${style.visualStyle || '未定'}` : ''}
${breakdownOption ? `剧名: ${breakdownOption.title}\nLogline: ${breakdownOption.logline}` : ''}

${worldbuilding ? `世界观: ${worldbuilding.timeline}, ${worldbuilding.geography}\n规则: ${worldbuilding.keyRules?.join('、')}` : ''}

${characters ? `角色:\n${characters.characters.map(c =>
  `${c.name}(${c.role}): ${c.arc?.type || '?'} | 缺陷-${c.arc?.fatalFlaw || '?'} | 声音-${c.arc?.voice?.speechPattern || '?'}`
).join('\n')}` : ''}

${outline ? `大纲:\n${outline.mainPlot.map((b, i) => `${i + 1}.[${b.beatName}] ${b.content?.slice(0, 80)}`).join('\n')}` : ''}

${hasFullScripts ? `
=== 逐集完整剧本（直接使用，不要缩写或重写） ===
${episodesContent}

=== 集数概览 ===
${episodeListContent}
` : `
${scenes ? `场景列表（无完整剧本，请基于场景生成剧本文本）:\n${scenes.scenes.map((s, i) =>
  `${i + 1}. ${s.title} | ${s.location} | ${s.emotionTone}(${s.emotionIntensity}/10)`
).join('\n')}` : ''}
`}

${reviewResult ? `自审: 总分${reviewResult.overallScore}` : ''}
${readThroughNotes ? `通读: ${readThroughNotes.pacingNotes || '无'}` : ''}

[必须] ${hasFullScripts ? 'script字段直接使用上面的逐集剧本原文' : '基于场景生成完整剧本文本'}
[必须] episodeList列出每集标题、字数、钩子、悬念、是否付费卡点` },
      ], { temperature: 0.3, maxTokens: hasFullScripts ? 16000 : 10000 });

      const parsed = this.parseJSON(response.content);
      if (!parsed?.script) {
        throw new Error('终本生成失败');
      }
      return parsed;
    });

    this.log(`终本完成: ${result.title || '未命名'}, ${result.metadata?.totalEpisodes || result.metadata?.totalScenes || 0}${hasFullScripts ? '集' : '个场景'}`);
    return result;
  }
}
