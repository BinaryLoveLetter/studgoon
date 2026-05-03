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
  hitShortDrama: {
    key: 'hitShortDrama',
    name: '红果爆款短剧',
    icon: '🔥',
    desc: '2-3分钟/集，60-100集，每集钩子+付费卡点',
    defaultParams: {
      episodes: { min: 60, max: 100, suggested: 80, presets: [60, 80, 100] },
      durationPerEpisode: '120s-180s',
      structure: 'hookMachine',
      pace: 'extreme',
      targetAudience: '下沉市场/碎片化消费',
      reversalFrequency: '每15秒一个钩子',
      hookRule: '前3秒必须抓住观众',
      cliffhangerStrategy: '每集结尾断崖悬念',
      paywallStrategy: '第5-8集/第20-25集/第40-45集设置付费卡点',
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

export const HIT_DRAMA_SUBGENRES = [
  { key: 'revenge', name: '复仇爽剧', icon: '⚔️', desc: '被背叛→蛰伏→步步为营→绝地反击', hookPattern: '开场即受辱，观众立刻共情' },
  { key: 'ceoRomance', name: '霸总甜宠', icon: '💎', desc: '误会→契约→心动→身份反转', hookPattern: '第一次相遇必须有身体接触或误会' },
  { key: 'rebirth', name: '重生逆袭', icon: '🔄', desc: '前世惨死→重生→改命→真相大白', hookPattern: '开场就是死亡画面，然后倒计时重生' },
  { key: 'hiddenIdentity', name: '隐藏身份', icon: '🎭', desc: '大佬装弱→被欺负→层层揭露→震惊全场', hookPattern: '每3集一个小揭露，每10集一个大揭露' },
  { key: 'familyFeud', name: '豪门恩怨', icon: '🏰', desc: '争产→阴谋→联盟→终极对决', hookPattern: '遗嘱/秘密/私生子，任何一个都能开局' },
  { key: 'superPower', name: '超能觉醒', icon: '🌟', desc: '平凡→异变→失控→掌控→守护', hookPattern: '第一集必须展示超能力的震撼场面' },
];

export const PAYWALL_STRATEGIES = [
  {
    key: 'early5',
    name: '5集卡',
    episodes: 80,
    paywallAt: [5, 20, 40],
    desc: '第5集首次付费（观众已上瘾），第20集大反转后，第40集灵魂黑夜最深处',
    rationale: '5集卡是红果最常见策略，观众在"爽点"前被截断',
  },
  {
    key: 'early8',
    name: '8集卡',
    episodes: 80,
    paywallAt: [8, 25, 45],
    desc: '第8集首次付费（给更多免费集培养粘性），第25集大反转后，第45集危机最深处',
    rationale: '8集卡给观众更多体验空间，适合口碑型爆款',
  },
  {
    key: 'deep10',
    name: '10集卡',
    episodes: 100,
    paywallAt: [10, 30, 55],
    desc: '第10集首次付费（充分建立世界观），第30集大反转后，第55集危机爆发',
    rationale: '100集长线用10集卡，给足铺垫空间',
  },
];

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
    suitableFor: ['featureFilm', 'microDrama', 'hitShortDrama'],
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
    suitableFor: ['microDrama', 'hitShortDrama'],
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
  hookMachine: {
    key: 'hookMachine',
    name: '钩子引擎',
    icon: '🪝',
    origin: '红果/九洲爆款短剧方法论',
    desc: '每集3秒钩子+断崖悬念，60-100集付费卡点结构',
    beats: [
      { name: '开局炸裂', position: 0, pct: '0-3%', desc: '前3集必须有一个震撼开场（死亡/背叛/重生/身份揭露）' },
      { name: '第一卷·身份初现', position: 3, pct: '3-25%', desc: '主角身份/秘密/势力初现，每2集一个小反转' },
      { name: '第一次付费墙', position: 5, pct: '5-8%', desc: '在观众上瘾的爽点前设置付费卡点', isPaywall: true },
      { name: '第二卷·真相剥开', position: 25, pct: '25-50%', desc: '层层揭露真相，盟友变敌人，敌人变盟友' },
      { name: '中段大反转', position: 40, pct: '40%', desc: '颠覆观众认知的超级反转', isMegaTwist: true },
      { name: '第二次付费墙', position: 20, pct: '20-25%', desc: '大反转后观众最想知道后续时设置付费', isPaywall: true },
      { name: '第三卷·危机爆发', position: 50, pct: '50-75%', desc: '一切失控，主角跌入最低谷' },
      { name: '灵魂黑夜', position: 65, pct: '65-70%', desc: '主角失去一切，观众心疼到极点' },
      { name: '第三次付费墙', position: 40, pct: '40-45%', desc: '灵魂黑夜最深处，观众必须看到主角翻身', isPaywall: true },
      { name: '第四卷·终极逆袭', position: 75, pct: '75-95%', desc: '主角觉醒/反击/揭露终极真相' },
      { name: '终极对决', position: 90, pct: '90-95%', desc: '所有线索收束，终极对抗' },
      { name: '爽感收尾', position: 100, pct: '95-100%', desc: '主角站在巅峰，所有委屈得到补偿' },
    ],
    suitableFor: ['hitShortDrama'],
    episodeStructure: {
      hook: { position: 0, duration: '0-3s', desc: '黄金钩子：必须在前3秒抓住观众（悬念/冲突/震撼画面）' },
      recap: { position: 3, duration: '3-30s', desc: '上一集悬念的快速回应（不超过30秒）' },
      escalation: { position: 30, duration: '30-90s', desc: '冲突升级：新信息/新反转/新角色介入' },
      peak: { position: 90, duration: '90-150s', desc: '情绪高峰：本集最爽/最虐/最震撼的时刻' },
      cliffhanger: { position: 150, duration: '150-180s', desc: '断崖式结尾悬念：让观众必须点下一集' },
    },
    volumeStrategy: {
      60: [
        { name: '第一卷·崛起', episodes: '1-15', milestone: '身份初现+第一次付费墙' },
        { name: '第二卷·反转', episodes: '16-35', milestone: '中段大反转+第二次付费墙' },
        { name: '第三卷·深渊', episodes: '36-50', milestone: '灵魂黑夜+第三次付费墙' },
        { name: '第四卷·逆袭', episodes: '51-60', milestone: '终极对决+爽感收尾' },
      ],
      80: [
        { name: '第一卷·崛起', episodes: '1-20', milestone: '身份初现+第一次付费墙' },
        { name: '第二卷·反转', episodes: '21-40', milestone: '中段大反转+第二次付费墙' },
        { name: '第三卷·深渊', episodes: '41-60', milestone: '灵魂黑夜+第三次付费墙' },
        { name: '第四卷·逆袭', episodes: '61-80', milestone: '终极对决+爽感收尾' },
      ],
      100: [
        { name: '第一卷·崛起', episodes: '1-25', milestone: '身份初现+第一次付费墙' },
        { name: '第二卷·反转', episodes: '26-50', milestone: '中段大反转+第二次付费墙' },
        { name: '第三卷·深渊', episodes: '51-75', milestone: '灵魂黑夜+第三次付费墙' },
        { name: '第四卷·逆袭', episodes: '76-100', milestone: '终极对决+爽感收尾' },
      ],
    },
  },
};

export const ARC_TYPES = [
  { key: 'redemption', name: '救赎型', icon: '🕊️', desc: '从坏到好，角色获得救赎' },
  { key: 'tragedy', name: '悲剧型', icon: '💔', desc: '从好到坏，角色走向毁灭' },
  { key: 'growth', name: '成长型', icon: '🌱', desc: '从弱到强，角色获得成长' },
  { key: 'fall', name: '堕落型', icon: '🔥', desc: '从强到弱，角色走向堕落' },
  { key: 'corruption', name: '腐蚀型', icon: '🌑', desc: '从好到坏再回好，循环挣扎' },
  { key: 'flat', name: '稳定型', icon: '⚖️', desc: '角色不变，但改变周围的人' },
  { key: 'revenge', name: '复仇型', icon: '⚔️', desc: '被压迫→蛰伏→绝地反击，爆款首选' },
  { key: 'rebirth', name: '重生型', icon: '🔄', desc: '前世惨死→重生→改写命运' },
  { key: 'hiddenPower', name: '扮猪吃虎', icon: '🎭', desc: '隐藏实力→被轻视→震惊全场' },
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
  { key: 'shortDrama', name: '短剧质感', icon: '📱', color: '#ff4757' },
];

export const TEXT_STYLES = [
  { key: 'literary', name: '文艺腔', desc: '诗意、含蓄、意象丰富' },
  { key: 'internet', name: '网感语言', desc: '短句、流行梗、快节奏' },
  { key: 'serious', name: '严肃文学', desc: '厚重、深刻、长句' },
  { key: 'light_novel', name: '轻小说', desc: '轻松、对话多、内心独白' },
  { key: 'documentary', name: '纪实风格', desc: '客观、冷静、数据驱动' },
  { key: 'hitDrama', name: '爆款体', desc: '短句+感叹+反转+情绪拉满，每句都是钩子' },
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

export function createHitDramaEpisodePlan(overrides = {}) {
  return {
    totalEpisodes: 80,
    episodePreset: '80',
    volumes: [],
    episodeSummaries: [],
    paywallPositions: [5, 20, 40],
    paywallStrategy: 'early5',
    cliffhangerPlan: [],
    hookPlan: [],
    reversalSchedule: [],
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
  { key: 'episodePlan', label: '集数规划', icon: '📺', number: '4.5', conditional: true, condition: ['longSeries', 'hitShortDrama'] },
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
      if (step.key === 'episodePlan') {
        return ['longSeries', 'hitShortDrama'].includes(genreKey);
      }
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
  episodePlan: {
    name: '集数规划检查',
    checks: [
      { id: 'paywall_position', label: '付费卡点位置是否合理？', severity: 'error' },
      { id: 'cliffhanger_rate', label: '每集结尾是否有断崖悬念？', severity: 'warning' },
      { id: 'hook_density', label: '钩子密度是否足够？', severity: 'warning' },
      { id: 'reversal_frequency', label: '反转频率是否达标？', severity: 'warning' },
    ],
  },
};
