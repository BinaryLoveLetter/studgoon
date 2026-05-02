import { buildSystemPrompt } from '../prompts/index.js';

const CRITIQUE_CONFIG = {
  maxRounds: 2,
  scoreThreshold: 7,
  dimensions: ['hook', 'dialogue', 'structure', 'character', 'ai_smell'],
};

const CRITIQUE_PROMPT = `## 自批评评审（Self-Critique）

你是一个严苛的短剧内容评审员。你需要对以下生成内容进行打分和批评。

评分维度（1-10分）：
1. **hook（钩子）**：开场是否有冲击力？结尾是否有留存钩子？
2. **dialogue（对白）**：是否口语化？角色是否有辨识度？是否有AI味？
3. **structure（结构）**：节奏是否紧凑？是否有水戏？卡点是否到位？
4. **character（角色）**：角色动机是否清晰？是否有同质化？
5. **ai_smell（AI味检测）**：是否有"综上所述"、"值得注意的是"等AI味？是否有空洞修辞？

输出格式（严格JSON）：
\`\`\`json
{
  "scores": { "hook": 0, "dialogue": 0, "structure": 0, "character": 0, "ai_smell": 0 },
  "average": 0,
  "passes": true,
  "critiques": ["具体问题1", "具体问题2"],
  "suggestions": ["具体修改建议1", "具体修改建议2"]
}
\`\`\`

评分标准：
- 8-10分：优秀，可直接使用
- 6-7分：及格，需要微调
- 4-5分：不及格，需要重写部分
- 1-3分：严重问题，需要重新生成

passes 判断：average >= 7 且所有维度 >= 5 才为 true

重要：
- 必须严格评分，不要给面子分
- critiques 必须具体到某句台词或某个场景
- suggestions 必须可操作，不能说"提升质量"这种废话
- ai_smell 维度反向计分：AI味越重分数越低`;

const REVISION_PROMPT = `## 修订指令（Revision）

根据以下批评意见，修订你的输出内容。修订规则：

1. 只修改被批评的部分，不要改动已经通过的部分
2. 每条 critique 必须有对应的修改
3. 修改后不能引入新的AI味
4. 如果对白被批评，重写时必须先读出来确认不别嘴
5. 如果钩子被批评，必须用 Few-shot 示例中的钩子模式重写

批评意见：
{critiques}

修改建议：
{suggestions}

请输出修订后的完整内容（JSON格式与原始输出相同）。`;

const STYLE_CONSISTENCY_PROMPT = `## 风格一致性检查（Style Consistency Check）

检查以下内容是否在风格上保持一致：

1. **视觉风格**：所有分镜 prompt 是否使用了统一的视觉风格词？（如都是"cinematic"或都是"anime"）
2. **角色描述**：同一角色在不同镜头中的外观描述是否一致？（发型、服装、体型）
3. **色调氛围**：灯光描述是否与情绪匹配？是否有矛盾？（如悲伤场景用了明亮灯光）
4. **镜头语言**：景别变化是否有逻辑？是否避免了连续3个相同景别？

输出格式（严格JSON）：
\`\`\`json
{
  "consistent": true,
  "issues": ["具体不一致1", "具体不一致2"],
  "fixes": ["具体修复建议1", "具体修复建议2"]
}
\`\`\`

如果 consistent 为 false，fixes 必须包含每条 issue 的具体修复方案。`;

export function getCritiqueConfig() { return CRITIQUE_CONFIG; }

export function buildCritiquePrompt(content, contentType = 'script') {
  return `${CRITIQUE_PROMPT}\n\n待评审内容类型：${contentType}\n\n待评审内容：\n${content}`;
}

export function buildRevisionPrompt(content, critiqueResult) {
  const critiques = (critiqueResult.critiques || []).map((c, i) => `${i + 1}. ${c}`).join('\n');
  const suggestions = (critiqueResult.suggestions || []).map((s, i) => `${i + 1}. ${s}`).join('\n');

  return `${REVISION_PROMPT.replace('{critiques}', critiques).replace('{suggestions}', suggestions)}\n\n原始内容：\n${content}`;
}

export function buildStyleConsistencyPrompt(panels) {
  const panelDescs = panels.map((p, i) => `[镜头${i + 1}] ${p.prompt || p.description || ''}`).join('\n');
  return `${STYLE_CONSISTENCY_PROMPT}\n\n分镜列表：\n${panelDescs}`;
}

export function parseCritiqueResult(text) {
  if (!text) return null;
  try {
    const jsonMatch = text.match(/```json\s*([\s\S]*?)```/) || text.match(/\{[\s\S]*"scores"[\s\S]*\}/);
    if (!jsonMatch) return null;
    const raw = jsonMatch[1] || jsonMatch[0];
    const result = JSON.parse(raw);
    if (!result.scores) return null;

    const scores = result.scores;
    const avg = Object.values(scores).reduce((a, b) => a + b, 0) / Object.values(scores).length;
    const allAboveThreshold = Object.values(scores).every(s => s >= 5);

    return {
      scores,
      average: Math.round(avg * 10) / 10,
      passes: avg >= CRITIQUE_CONFIG.scoreThreshold && allAboveThreshold,
      critiques: result.critiques || [],
      suggestions: result.suggestions || [],
    };
  } catch {
    return null;
  }
}

export function parseStyleConsistencyResult(text) {
  if (!text) return null;
  try {
    const jsonMatch = text.match(/```json\s*([\s\S]*?)```/) || text.match(/\{[\s\S]*"consistent"[\s\S]*\}/);
    if (!jsonMatch) return null;
    const raw = jsonMatch[1] || jsonMatch[0];
    const result = JSON.parse(raw);
    return {
      consistent: !!result.consistent,
      issues: result.issues || [],
      fixes: result.fixes || [],
    };
  } catch {
    return null;
  }
}

export async function runSelfCritiqueLoop(generateFn, critiqueFn, input, maxRounds = CRITIQUE_CONFIG.maxRounds) {
  let currentContent = null;
  let critiqueResult = null;
  const history = [];

  for (let round = 0; round <= maxRounds; round++) {
    if (round === 0) {
      currentContent = await generateFn(input);
    } else {
      currentContent = await generateFn(buildRevisionPrompt(currentContent, critiqueResult));
    }

    critiqueResult = await critiqueFn(currentContent);
    if (!critiqueResult) {
      history.push({ round, content: currentContent, critique: null, passed: true });
      break;
    }

    history.push({
      round,
      content: currentContent,
      critique: critiqueResult,
      passed: critiqueResult.passes,
    });

    if (critiqueResult.passes) break;
  }

  return {
    finalContent: currentContent,
    critiqueHistory: history,
    totalRounds: history.length,
    passed: critiqueResult?.passes ?? true,
    finalScore: critiqueResult?.average ?? null,
  };
}

export async function critiquePanels(panels, llmChatFn) {
  if (!panels?.length || !llmChatFn) return null;
  const panelDescs = panels.map((p, i) => {
    const desc = p.description || p.prompt || '';
    const chars = (p.characterIds || []).join(',');
    return `[镜头${i + 1}] 景别:${p.shotType || p.cameraAngle || '中景'} 运镜:${p.cameraMove || '固定'} 角色:${chars} 描述:${desc}`;
  }).join('\n');

  const prompt = buildCritiquePrompt(panelDescs, 'storyboard');
  const result = await llmChatFn(prompt);
  return parseCritiqueResult(result);
}

export async function checkPanelStyleConsistency(panels, llmChatFn) {
  if (!panels?.length || !llmChatFn) return null;
  const prompt = buildStyleConsistencyPrompt(panels);
  const result = await llmChatFn(prompt);
  return parseStyleConsistencyResult(result);
}

export async function critiqueWithAutoFix(panels, llmChatFn, maxRounds = 1) {
  let currentPanels = [...panels];
  const history = [];

  for (let round = 0; round <= maxRounds; round++) {
    const critique = await critiquePanels(currentPanels, llmChatFn);
    const styleCheck = await checkPanelStyleConsistency(currentPanels, llmChatFn);

    history.push({
      round,
      critique,
      styleCheck,
      passed: (critique?.passes ?? true) && (styleCheck?.consistent ?? true),
    });

    if ((critique?.passes ?? true) && (styleCheck?.consistent ?? true)) break;

    if (styleCheck && !styleCheck.consistent && styleCheck.fixes?.length > 0) {
      for (const fix of styleCheck.fixes) {
        const match = fix.match(/镜头(\d+)/);
        if (match) {
          const idx = parseInt(match[1]) - 1;
          if (idx >= 0 && idx < currentPanels.length) {
            if (!currentPanels[idx]._styleNotes) currentPanels[idx]._styleNotes = [];
            currentPanels[idx]._styleNotes.push(fix);
          }
        }
      }
    }
  }

  return {
    panels: currentPanels,
    history,
    totalRounds: history.length,
    passed: history[history.length - 1]?.passed ?? true,
    finalScore: history[history.length - 1]?.critique?.average ?? null,
  };
}
