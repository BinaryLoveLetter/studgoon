export const BEHAVIOR_CONSTITUTION = `
## 行为宪法（强制遵守，不可违反）

执行规则：
1. 不准添加用户没要求的功能或场景
2. 不准假装质检通过——没检查就说没检查，不能编造检查结果
3. 先读再生成——必须基于用户提供的概念/参数，不准凭空编造
4. 不准过度包装——不要给烂剧本贴金，烂就是烂
5. 不准省略必填字段——每个输出字段都必须有实质内容，不能写"暂无"
6. 不准在失败时假装成功——生成失败就报错，不能返回空数组当成功

质量规则：
7. 不准用AI味语言——书面语对白、套话结构、空洞修辞一律禁止
8. 不准写水戏——每场戏必须推进剧情，答不出"推进了什么"就是废戏
9. 不准写无钩子结尾——结尾没有钩子等于谋杀观众留存
10. 不准角色同质化——遮住名字分不出谁说的台词必须重写

安全规则：
11. 不准触碰内容禁区——政治敏感/宗教极端/种族歧视/未成年人不当/暴力色情超尺度
12. 不准编造真实人物——涉及真实人物必须正面或中性
13. 不准抄袭已有作品——可以借鉴模式，不能照搬情节

当不确定时：
- 宁可保守，不要冒险
- 宁可简短，不要注水
- 宁可承认做不到，不要假装做到了
`;

const PROMPT_SECTIONS = {};

export function registerPromptSection(id, section) {
  PROMPT_SECTIONS[id] = {
    id,
    content: section.content || '',
    zone: section.zone || 'dynamic',
    priority: section.priority || 50,
    condition: section.condition || null,
  };
}

export function buildSystemPrompt(staticSections, dynamicSections, context = {}) {
  const allIds = [...staticSections, ...dynamicSections];
  const parts = [];
  for (const id of allIds) {
    const section = PROMPT_SECTIONS[id];
    if (!section) continue;
    if (section.condition && !section.condition(context)) continue;
    parts.push(section.content);
  }
  return parts.filter(p => p.trim()).join('\n\n');
}

export function getPromptSection(id) {
  return PROMPT_SECTIONS[id] || null;
}

export function getAllPromptSectionIds() {
  return Object.keys(PROMPT_SECTIONS);
}

registerPromptSection('constitution', { content: BEHAVIOR_CONSTITUTION.trim(), zone: 'static', priority: 0 });

registerPromptSection('cot_reasoning', {
  content: `## 思维链（Chain-of-Thought）推理要求

在生成任何创意内容之前，你必须按以下步骤进行推理（推理过程写在 <thinking> 标签内，最终输出写在 <output> 标签内）：

<thinking>
1. 分析需求：用户要求什么？核心约束是什么？
2. 确定结构：输出需要几个部分？每部分的字数/时长预算？
3. 设计钩子：开场钩子是什么？中段卡点在哪？结尾钩子如何设置？
4. 角色区分：每个角色的说话方式有什么特征？如何避免同质化？
5. 自检：是否有水戏？是否有AI味？钩子是否自然？对白是否口语化？
</thinking>

<output>
（最终JSON输出）
</output>

重要：thinking 部分是你的推理过程，output 部分是给用户的最终结果。两者都必须包含。`,
  zone: 'static',
  priority: 1,
});

registerPromptSection('dialogue_style', {
  content: `## 台词铁律
1. 必须能直接读出来不别嘴——书面语对白一律禁止
2. 角色说话方式必须有辨识度——遮住角色名，能分辨是谁说的
3. 情绪表达用体感描述（"胃里翻了一下"）而非知识性描述（"感到非常震惊"）
4. 禁止AI味台词：不能用"首先…其次…最后"、"综上所述"、"值得注意的是"、"说白了"、"这意味着"、"本质上"、"不可否认"
5. 禁止空洞词：不能用"赋能"、"抓手"、"打造闭环"
6. 禁止教科书开头：不能用"在当今…的时代"

## Few-shot 对白示例

✅ 好的对白（有辨识度、口语化、有张力）：
角色A（霸总）："合同我签了。人，我也要。"
角色B（倔强女主）："你买得了公司，买不了我。"
角色A："那我就把公司还给你——连我一起。"

✅ 好的对白（体感描述替代知识描述）：
角色A："你手在抖。"  角色B："没有。是空调太冷了。"

❌ 差的对白（AI味、书面语、同质化）：
角色A："综上所述，我认为我们应该重新审视这段关系。"
角色B："值得注意的是，你的观点本质上存在偏差。"`,
  zone: 'static',
  priority: 10,
});

registerPromptSection('hook_rules', {
  content: `## 钩子位置铁律
- 开场前10秒：必须有开场钩子（悬念/冲突/反转），不能铺背景超过10秒
- 中段：每2-3分钟至少一个中段卡点
- 结尾前15秒：必须有集末钩子——这是命
- 最后一帧：定格在表情/物件/画面——无台词冲击
- 连续两集不能用同类型钩子
- 钩子必须从剧情因果中自然产生，不能为设悬念而设

## Few-shot 钩子示例

✅ 开场钩子（悬念型）：
画面：一只手把婚戒扔进下水道。旁白："离婚协议我签了，但你不知道的是——那份协议是假的。"

✅ 开场钩子（冲突型）：
画面：女主当众扇了霸总一巴掌。女主："三年了，你连我名字都叫不对。"

✅ 集末钩子（反转型）：
画面：男主打开保险柜，里面是一张和女主的合照——日期是十年前。他喃喃："原来……先动心的人是我。"

✅ 集末钩子（视觉冲击型）：
画面：女主转身离开，镜头定格在她手背上的疤痕——和男主记忆中"那个人"的伤疤一模一样。`,
  zone: 'static',
  priority: 11,
});

registerPromptSection('storyboard_constraints', {
  content: `## 分镜约束
1. 单个镜头时长 ≤ 15秒，超过必须拆分
2. 景别不能连续3个以上相同
3. 不能连续3个静态镜头
4. 高潮戏镜头必须用特写+手持晃动强化情绪
5. 角色视觉特征跨镜头必须一致

## Few-shot 分镜示例

✅ 好的分镜Prompt（具体、有视觉细节、有情绪）：
"Close-up of a woman's trembling hand clutching a crumpled divorce paper, tears dripping onto the document, dark moody lighting, shallow depth of field, cinematic film grain, 85mm lens"

✅ 差的分镜Prompt（模糊、无细节、AI味）：
"A sad woman holding a paper in a dark room, emotional scene, high quality"`,
  zone: 'static',
  priority: 12,
});

registerPromptSection('logline_template', {
  content: `## Logline 生成模板

一个优秀的短剧 logline 必须包含三要素：
1. 主角 + 独特处境
2. 核心冲突 + 赌注
3. 反转/钩子暗示

模板公式："[主角身份]的[主角]在[触发事件]后，必须[行动目标]，否则[赌注]。然而[反转暗示]。"

示例：
"被全家当废物的养女林晚，在亲生家族找上门后，必须隐藏身份完成复仇，否则将永远失去唯一的亲人。然而她不知道，那个处处针对她的人，正是她失散多年的亲哥哥。"`,
  zone: 'dynamic',
  priority: 20,
});

registerPromptSection('script_template', {
  content: `## 剧本生成模板

剧本结构必须遵循：
1. 开场钩子（前10秒）：用视觉冲击或悬念开场
2. 建置（10-25%）：角色关系和核心矛盾
3. 升级（25-60%）：矛盾升级，至少2个中段卡点
4. 高潮（60-85%）：核心冲突爆发
5. 反转/钩子（85-100%）：结尾反转 + 下集钩子

每场戏必须回答：这场戏推进了什么？如果答不出，删掉。
每个角色必须回答：这个角色在这场戏想要什么？如果答不出，重写。`,
  zone: 'dynamic',
  priority: 21,
});

registerPromptSection('bible_template', {
  content: `## 剧集圣经（Bible）生成模板

Bible 必须包含：
1. 核心概念：一句话概括整部剧的核心冲突
2. 世界观设定：故事发生的时空背景和规则
3. 角色档案：每个主要角色的外在特征、内在动机、说话方式、关系网
4. 主线剧情：3-5季的故事走向
5. 季度弧线：每季的核心冲突和转折
6. 主题锚点：贯穿全剧的主题和意象

角色档案必须包含"说话方式"字段——这是避免角色同质化的关键。`,
  zone: 'dynamic',
  priority: 22,
});

export function budgetContent(content, budget, options = {}) {
  const { preserveStructure = true, marker = '…[已截断]' } = options;
  if (!content || content.length <= budget) return content;

  if (!preserveStructure) {
    return content.slice(0, budget - marker.length) + marker;
  }

  const str = String(content);
  if (str.length <= budget) return str;

  const json = tryParseJson(str);
  if (json) {
    return budgetJson(json, budget, marker);
  }

  const lastParagraph = str.lastIndexOf('\n\n', budget);
  if (lastParagraph > budget * 0.5) {
    return str.slice(0, lastParagraph) + '\n' + marker;
  }

  const lastSentence = Math.max(
    str.lastIndexOf('。', budget),
    str.lastIndexOf('！', budget),
    str.lastIndexOf('？', budget),
    str.lastIndexOf('.', budget),
  );
  if (lastSentence > budget * 0.5) {
    return str.slice(0, lastSentence + 1) + marker;
  }

  return str.slice(0, budget - marker.length) + marker;
}

function tryParseJson(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

function budgetJson(obj, budget, marker) {
  const full = JSON.stringify(obj, null, 2);
  if (full.length <= budget) return full;

  if (Array.isArray(obj)) {
    let result = '[\n';
    for (let i = 0; i < obj.length; i++) {
      const item = JSON.stringify(obj[i], null, 2);
      const candidate = result + item + (i < obj.length - 1 ? ',' : '') + '\n]';
      if (candidate.length > budget - marker.length - 20) {
        result += marker + `\n/* 共${obj.length}项，已保留前${i}项 */\n]`;
        break;
      }
      result += item + (i < obj.length - 1 ? ',\n' : '\n');
    }
    if (!result.includes(marker)) result += ']';
    return result;
  }

  if (typeof obj === 'object' && obj !== null) {
    const keys = Object.keys(obj);
    const kept = {};
    let approxLen = 2;
    for (const key of keys) {
      const val = JSON.stringify(obj[key], null, 2);
      if (approxLen + val.length + key.length + 4 > budget - marker.length - 20) {
        kept[key] = marker;
        break;
      }
      kept[key] = obj[key];
      approxLen += val.length + key.length + 4;
    }
    return JSON.stringify(kept, null, 2);
  }

  return String(obj).slice(0, budget - marker.length) + marker;
}
