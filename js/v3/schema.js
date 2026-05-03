export const GENRE_TYPES = {
  microDrama: {
    key: 'microDrama',
    name: '微短剧',
    icon: '⚡',
    desc: '1-3分钟/集，快节奏强反转',
    defaultParams: {
      episodes: { min: 20, max: 50, suggested: 30 },
      durationPerEpisode: '90s-180s',
      structure: 'danHarmon8',
      pace: 'fast',
      targetAudience: 'Z世代',
      reversalFrequency: '每30秒一个反转',
    },
  },
  documentary: {
    key: 'documentary',
    name: '纪录片',
    icon: '🎥',
    desc: '40-90分钟/集，深度调查叙事',
    defaultParams: {
      episodes: { min: 1, max: 6, suggested: 3 },
      durationPerEpisode: '45min-90min',
      structure: 'documentaryFourAct',
      pace: 'slow',
      targetAudience: '深度内容消费者',
    },
  },
  featureFilm: {
    key: 'featureFilm',
    name: '电影级长片',
    icon: '🎬',
    desc: '90-150分钟，完整英雄之旅',
    defaultParams: {
      episodes: 1,
      durationPerEpisode: '90min-150min',
      structure: 'saveTheCat15',
      pace: 'medium-slow',
      targetAudience: '院线/流媒体',
    },
  },
  longSeries: {
    key: 'longSeries',
    name: '100+集短剧',
    icon: '📺',
    desc: '15-20分钟/集，长线叙事',
    defaultParams: {
      episodes: { min: 100, max: 500, suggested: 120 },
      durationPerEpisode: '15min-20min',
      structure: 'kishotenketsu',
      pace: 'medium',
      targetAudience: '家庭观众',
      cliffhangerStrategy: '每集结尾留悬念',
    },
  },
};

export const STRUCTURE_TEMPLATES = {
  threeAct: {
    key: 'threeAct',
    name: '三幕式',
    icon: '📐',
    origin: '亚里士多德《诗学》',
    desc: '建置→对抗→结局，经典好莱坞结构',
    beats: [
      { name: '建置', position: 0, pct: '0-25%', desc: '介绍角色、世界、核心冲突' },
      { name: '第一转折', position: 25, pct: '25%', desc: '主角被迫离开舒适区' },
      { name: '对抗升级', position: 30, pct: '25-50%', desc: '障碍越来越大，盟友与敌人显现' },
      { name: '中点', position: 50, pct: '50%', desc: '重大揭示或假胜利/假失败' },
      { name: '危机加深', position: 60, pct: '50-75%', desc: '一切似乎失控' },
      { name: '灵魂黑夜', position: 75, pct: '75%', desc: '主角跌入最低谷' },
      { name: '第三幕转折', position: 80, pct: '80%', desc: '主角找到新力量/新认知' },
      { name: '高潮决战', position: 90, pct: '90-95%', desc: '最终对抗，解决核心冲突' },
      { name: '结局', position: 100, pct: '95-100%', desc: '新常态，角色已改变' },
    ],
    suitableFor: ['featureFilm', 'microDrama'],
  },
  heroJourney: {
    key: 'heroJourney',
    name: '英雄之旅',
    icon: '⚔️',
    origin: 'Joseph Campbell',
    desc: '12阶段神话结构，适合成长型故事',
    beats: [
      { name: '日常世界', position: 0, pct: '0-10%' },
      { name: '冒险召唤', position: 10, pct: '10%' },
      { name: '拒绝召唤', position: 15, pct: '15%' },
      { name: '遇见导师', position: 20, pct: '20%' },
      { name: '跨越门槛', position: 25, pct: '25%' },
      { name: '考验/盟友/敌人', position: 30, pct: '30-50%' },
      { name: '接近最深处', position: 50, pct: '50%' },
      { name: '严峻考验', position: 60, pct: '60%' },
      { name: '获得奖赏', position: 70, pct: '70%' },
      { name: '返回之路', position: 75, pct: '75%' },
      { name: '复活', position: 85, pct: '85%' },
      { name: '携万灵丹归来', position: 100, pct: '100%' },
    ],
    suitableFor: ['featureFilm'],
  },
  saveTheCat: {
    key: 'saveTheCat',
    name: '救猫咪法',
    icon: '🐱',
    origin: 'Blake Snyder',
    desc: '15拍节拍表，商业剧本黄金标准',
    beats: [
      { name: '开场画面', position: 0, pct: '0-1%' },
      { name: '主题陈述', position: 5, pct: '5%' },
      { name: '铺陈', position: 10, pct: '1-10%' },
      { name: '催化剂', position: 10, pct: '10%' },
      { name: '争辩', position: 15, pct: '10-20%' },
      { name: '第二幕衔接', position: 20, pct: '20%' },
      { name: 'B故事', position: 22, pct: '22%' },
      { name: '游戏时间', position: 25, pct: '20-50%' },
      { name: '中点', position: 50, pct: '50%' },
      { name: '坏人逼近', position: 55, pct: '50-75%' },
      { name: '一切尽失', position: 75, pct: '75%' },
      { name: '灵魂黑夜', position: 78, pct: '75-80%' },
      { name: '第三幕衔接', position: 80, pct: '80%' },
      { name: '终局', position: 85, pct: '80-99%' },
      { name: '终场画面', position: 100, pct: '99-100%' },
    ],
    suitableFor: ['featureFilm', 'microDrama'],
  },
  danHarmon8: {
    key: 'danHarmon8',
    name: 'Dan Harmon 8圈',
    icon: '🔄',
    origin: 'Dan Harmon (《瑞克和莫蒂》)',
    desc: '8步故事圈，短剧快节奏首选',
    beats: [
      { name: '你', position: 0, pct: '0-12%' },
      { name: '需要', position: 12, pct: '12%' },
      { name: '去', position: 25, pct: '25%' },
      { name: '寻找', position: 37, pct: '25-50%' },
      { name: '找到', position: 50, pct: '50%' },
      { name: '付出代价', position: 62, pct: '50-75%' },
      { name: '回归', position: 75, pct: '75%' },
      { name: '改变', position: 100, pct: '100%' },
    ],
    suitableFor: ['microDrama'],
  },
  kishotenketsu: {
    key: 'kishotenketsu',
    name: '起承转合',
    icon: '🏯',
    origin: '日本/中国古典叙事',
    desc: '无对抗型叙事，适合日常/情感向',
    beats: [
      { name: '起 (Introduction)', position: 0, pct: '0-25%' },
      { name: '承 (Development)', position: 25, pct: '25-50%' },
      { name: '转 (Twist)', position: 50, pct: '50-75%' },
      { name: '合 (Conclusion)', position: 75, pct: '75-100%' },
    ],
    suitableFor: ['longSeries'],
  },
  documentaryFourAct: {
    key: 'documentaryFourAct',
    name: '纪录片四段式',
    icon: '🔍',
    origin: '纪录片标准结构',
    desc: '问题→调查→发现→反思',
    beats: [
      { name: '提出问题', position: 0, pct: '0-20%' },
      { name: '深入调查', position: 20, pct: '20-50%' },
      { name: '关键发现', position: 50, pct: '50-75%' },
      { name: '反思与展望', position: 75, pct: '75-100%' },
    ],
    suitableFor: ['documentary'],
  },
};

export const ARC_TYPES = [
  { key: 'redemption', name: '救赎型', icon: '🕊️', desc: '从坏到好，角色获得救赎' },
  { key: 'tragedy', name: '悲剧型', icon: '💔', desc: '从好到坏，角色走向毁灭' },
  { key: 'growth', name: '成长型', icon: '🌱', desc: '从弱到强，角色获得成长' },
  { key: 'fall', name: '堕落型', icon: '🔥', desc: '从强到弱，角色走向堕落' },
  { key: 'corruption', name: '腐蚀型', icon: '🌑', desc: '从好到坏再回好，循环挣扎' },
  { key: 'flat', name: '稳定型', icon: '⚖️', desc: '角色不变，但改变周围的人' },
];

export const FATAL_FLAWS = [
  { key: 'arrogance', name: '傲慢', desc: '过度自信导致失败' },
  { key: 'fear', name: '恐惧', desc: '害怕改变或面对真相' },
  { key: 'greed', name: '贪婪', desc: '对权力/金钱/爱的过度追求' },
  { key: 'jealousy', name: '嫉妒', desc: '对他人的成就/关系不满' },
  { key: 'self_doubt', name: '自我怀疑', desc: '不相信自己值得被爱/成功' },
  { key: 'trust_issues', name: '信任问题', desc: '无法信任他人' },
  { key: 'perfectionism', name: '完美主义', desc: '无法接受不完美' },
  { key: 'obsession', name: '执念', desc: '对过去/某人的无法放手' },
];

export const SEEDING_METHODS = [
  { key: 'dialogue', name: '对白暗示', icon: '💬', desc: '角色不经意提到过去的事' },
  { key: 'visual', name: '视觉线索', icon: '👁️', desc: '场景中的细节暗示历史' },
  { key: 'prop', name: '道具隐喻', icon: '🔮', desc: '特定物品承载象征意义' },
  { key: 'behavior', name: '角色行为', icon: '🧠', desc: '下意识的动作暴露过去' },
  { key: 'environment', name: '环境细节', icon: '🏚️', desc: '场景陈设反映历史痕迹' },
  { key: 'sound', name: '声音暗示', icon: '🔊', desc: '背景音/音乐暗示情绪' },
];

export const VISUAL_STYLES = [
  { key: 'cyberpunk', name: '赛博朋克', icon: '🌆', color: '#00f0ff' },
  { key: 'watercolor', name: '水彩风', icon: '🎨', color: '#a8d8ea' },
  { key: 'realistic', name: '写实风', icon: '📷', color: '#8d99ae' },
  { key: 'anime', name: '动漫风', icon: '✨', color: '#ff6b6b' },
  { key: 'noir', name: '黑色电影', icon: '🎩', color: '#2d3436' },
  { key: 'bw_comic', name: '黑白漫画', icon: '📰', color: '#636e72' },
  { key: 'oil_painting', name: '油画风', icon: '🖼️', color: '#e17055' },
  { key: 'minimalist', name: '极简风', icon: '◻️', color: '#dfe6e9' },
];

export const TEXT_STYLES = [
  { key: 'literary', name: '文艺腔', desc: '诗意、含蓄、意象丰富' },
  { key: 'internet', name: '网感语言', desc: '短句、流行梗、快节奏' },
  { key: 'serious', name: '严肃文学', desc: '厚重、深刻、长句' },
  { key: 'light_novel', name: '轻小说', desc: '轻松、对话多、内心独白' },
  { key: 'documentary', name: '纪实风格', desc: '客观、冷静、数据驱动' },
];

export function createStyleDefinition(overrides = {}) {
  return {
    visualStyle: null,
    textStyle: null,
    colorTone: null,
    referenceWorks: '',
    moodKeywords: [],
    moodBoardImages: [],
    ...overrides,
  };
}

export function createCharacterVoice(overrides = {}) {
  return {
    speechPattern: '',
    catchphrase: '',
    educationLevel: '',
    dialect: '',
    emotionalExpression: '',
    tabooTopics: [],
    vocabularyLevel: 'normal',
    sentenceLength: 'medium',
    humorStyle: '',
    ...overrides,
  };
}

export function createKeyProp(overrides = {}) {
  return {
    name: '',
    type: 'narrative',
    appearance: '',
    symbolicMeaning: '',
    appearingScenes: [],
    evolution: '',
    visualReference: null,
    ...overrides,
  };
}

export function createEpisodePlan(overrides = {}) {
  return {
    totalEpisodes: 0,
    volumes: [],
    episodeSummaries: [],
    mainMilestones: [],
    characterAppearanceSchedule: [],
    cliffhangerPlan: [],
    ...overrides,
  };
}

export function createBreakdownOption(overrides = {}) {
  return {
    label: 'A',
    title: '',
    logline: '',
    innerConflict: '',
    outerConflict: '',
    targetEmotions: [],
    styleTags: [],
    mainCharacters: [],
    emotionCurve: [],
    ...overrides,
  };
}

export function createWorldBuilding(overrides = {}) {
  return {
    timeline: '',
    geography: '',
    techLevel: '',
    socialClasses: [],
    keyRules: [],
    backstoryEvents: [],
    seedingStrategy: [],
    ...overrides,
  };
}

export function createCharacterArc(overrides = {}) {
  return {
    type: 'growth',
    initialState: '',
    midTurning: '',
    finalState: '',
    innerDesire: '',
    outerGoal: '',
    fatalFlaw: '',
    ghostWound: '',
    controlPoints: [
      { position: 0, emotionValue: 30, label: '起点' },
      { position: 25, emotionValue: 50, label: '第一转折' },
      { position: 50, emotionValue: 40, label: '中点' },
      { position: 75, emotionValue: 15, label: '灵魂黑夜' },
      { position: 100, emotionValue: 85, label: '高潮' },
    ],
    relationships: [],
    voice: createCharacterVoice(),
    keyProps: [],
    ...overrides,
  };
}

export const V3_STEP_CONFIG = [
  { key: 'concept', label: '概念输入', icon: '💡', number: 1 },
  { key: 'breakdown', label: '破题', icon: '🎭', number: 2 },
  { key: 'style', label: '风格定义', icon: '🎨', number: '2.5', conditional: false },
  { key: 'structure', label: '结构选型', icon: '🏗️', number: 3 },
  { key: 'outline', label: '剧本大纲', icon: '📝', number: 4 },
  { key: 'episodePlan', label: '集数规划', icon: '📺', number: '4.5', conditional: true, condition: 'longSeries' },
  { key: 'worldbuilding', label: '前史与世界观', icon: '🌍', number: 5 },
  { key: 'characterArc', label: '人物弧光', icon: '👤', number: 6 },
  { key: 'sceneWorkshop', label: '场景工坊', icon: '🎬', number: 7 },
  { key: 'review', label: '全面自审', icon: '🏥', number: 8 },
  { key: 'readThrough', label: '通读体验', icon: '📖', number: 9 },
  { key: 'finalize', label: '剧本终本', icon: '📋', number: 10 },
];

export function getStepsForGenre(genreKey) {
  return V3_STEP_CONFIG.filter(step => {
    if (step.conditional) {
      if (step.key === 'episodePlan') return genreKey === 'longSeries';
      return true;
    }
    return true;
  });
}

export const LIGHT_REVIEW_CHECKS = {
  breakdown: {
    name: '破题检查',
    checks: [
      { id: 'differentiation', label: '3个方案差异化是否足够？', severity: 'warning' },
      { id: 'conflict_clarity', label: '核心冲突是否清晰？', severity: 'error' },
    ],
  },
  outline: {
    name: '大纲检查',
    checks: [
      { id: 'structure_coverage', label: '是否覆盖结构模板的每个拍？', severity: 'warning' },
      { id: 'subplot_closure', label: '副线是否有收束？', severity: 'warning' },
    ],
  },
  worldbuilding: {
    name: '世界观检查',
    checks: [
      { id: 'rule_consistency', label: '世界规则是否有矛盾？', severity: 'error' },
      { id: 'seeding_balance', label: '前史散落是否均匀？', severity: 'warning' },
    ],
  },
  characterArc: {
    name: '角色检查',
    checks: [
      { id: 'arc_valley', label: '弧光是否有低谷？', severity: 'error' },
      { id: 'voice_distinct', label: '角色声音是否可区分？', severity: 'warning' },
      { id: 'flaw_visible', label: '致命缺陷是否在剧情中体现？', severity: 'warning' },
    ],
  },
  sceneWorkshop: {
    name: '场景检查',
    checks: [
      { id: 'scene_logic', label: '场景依赖是否有逻辑漏洞？', severity: 'error' },
      { id: 'show_dont_tell', label: '是否有Show Don\'t Tell违规？', severity: 'warning' },
      { id: 'emotion_continuity', label: '情绪衔接是否连贯？', severity: 'warning' },
    ],
  },
};
