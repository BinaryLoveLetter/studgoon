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

export const PAYWALL_CONVERSION_MODEL = {
  factors: [
    { key: 'emotional_investment', name: '情感投入度', weight: 0.3, desc: '前N集中主角受辱/受挫的累积强度' },
    { key: 'curiosity_gap', name: '好奇心缺口', weight: 0.25, desc: '未解答的悬念数量和强度' },
    { key: 'anticipation_build', name: '期待值积累', weight: 0.25, desc: '爽点预告/暗示的密度' },
    { key: 'character_bond', name: '角色羁绊', weight: 0.2, desc: '观众对主角的共情程度' },
  ],
  optimalFreeRatio: {
    '5集卡': { freeEpisodes: 5, conversionWindow: '4-6集', expectedRate: '8-15%' },
    '8集卡': { freeEpisodes: 8, conversionWindow: '7-9集', expectedRate: '12-20%' },
    '10集卡': { freeEpisodes: 10, conversionWindow: '9-11集', expectedRate: '15-25%' },
  },
};

export const SHORT_DRAMA_FORMAT_SPEC = {
  durationToWordCount: {
    '1min': '200-250字',
    '2min': '400-500字',
    '3min': '600-750字',
    '5min': '1000-1250字',
    '10min': '2000-2500字',
  },
  verticalVideo: {
    aspectRatio: '9:16',
    subtitlePosition: '底部1/3区域',
    safeZone: '上下各留10%，左右各留15%',
    preferredShot: '特写为主',
    multiPersonLimit: '竖屏双人镜头空间有限，优先单人镜头',
  },
  contentRedLines: [
    '政治敏感内容：禁止',
    '暴力色情超尺度：禁止',
    '未成年人不当内容：禁止',
    '种族歧视/宗教极端：禁止',
    '美化犯罪/教唆违法：禁止',
    '虚假宣传/误导消费：禁止',
    '侮辱诽谤真实人物：禁止',
    '宣扬封建迷信：限制',
  ],
  scriptFormat: {
    sceneHeading: '第{集号}集 | 场景{号}',
    actionLine: '（客观描述，每句≤50字）',
    dialogue: '角色名：台词（每句≤20字）',
    emotionTag: '[情绪:强度/10]',
    cameraNote: '【景别·运镜】',
    transition: '→{转场方式}',
  },
};

export const EXTENDED_SUBGENRES = [
  { key: 'timeLoop', name: '时间循环', icon: '⏰', desc: '重复同一天→发现规律→打破循环', hookPattern: '开场就是"又是这一天"的绝望感', pacingRule: '每次循环必须比上次多揭示一个新信息' },
  { key: 'contract', name: '契约婚姻', icon: '💍', desc: '假结婚→日久生情→身份暴露→真在一起', hookPattern: '契约的条款本身就是戏剧张力来源', pacingRule: '每5集一个"差点暴露"的危机' },
  { key: 'switchBody', name: '灵魂互换', icon: '🔄', desc: '意外互换→体验对方人生→理解→换回', hookPattern: '互换后的第一个反应必须有喜剧效果', pacingRule: '互换后3集内必须完成"适应期"' },
  { key: 'amnesia', name: '失忆寻真', icon: '🧩', desc: '失去记忆→碎片闪回→拼凑真相→震惊发现', hookPattern: '第一个闪回必须颠覆当前认知', pacingRule: '每3集一个新碎片，碎片之间必须有逻辑链' },
  { key: 'undercover', name: '卧底潜伏', icon: '🕵️', desc: '潜入组织→获得信任→发现更大阴谋→抉择', hookPattern: '第一次差点暴露身份的时刻', pacingRule: '信任等级每5集提升一级，每级有一次危机' },
  { key: 'ragsToRiches', name: '逆袭翻盘', icon: '📈', desc: '底层起步→抓住机遇→遭遇打压→绝地反击', hookPattern: '第一个被轻视的场景必须有"反转预告"', pacingRule: '每10集一个阶段性胜利，每次胜利后立即遇到更大困难' },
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
      { name: '第一次付费墙', position: 5, pct: '5-8%', desc: '在观众上瘾的爽点前设置付费卡点', isPaywall: true },
      { name: '第一卷·身份初现', position: 10, pct: '3-25%', desc: '主角身份/秘密/势力初现，每2集一个小反转' },
      { name: '第二次付费墙', position: 20, pct: '20-25%', desc: '身份初现后观众最想知道后续时设置付费', isPaywall: true },
      { name: '第二卷·真相剥开', position: 25, pct: '25-50%', desc: '层层揭露真相，盟友变敌人，敌人变盟友' },
      { name: '中段大反转', position: 40, pct: '40%', desc: '颠覆观众认知的超级反转', isMegaTwist: true },
      { name: '第三次付费墙', position: 45, pct: '40-45%', desc: '大反转后观众最想知道后续时设置付费', isPaywall: true },
      { name: '第三卷·危机爆发', position: 50, pct: '50-75%', desc: '一切失控，主角跌入最低谷' },
      { name: '灵魂黑夜', position: 65, pct: '65-70%', desc: '主角失去一切，观众心疼到极点' },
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
  unifiedBeatSheet: {
    key: 'unifiedBeatSheet',
    name: '三大学派融合节拍表',
    icon: '🎯',
    origin: 'Syd Field + Robert McKee + Blake Snyder 融合',
    desc: '整合三幕式、故事经济学、救猫咪法的统一框架',
    beats: [
      { name: '开场画面/价值起点', position: 0, pct: '0-1%', desc: '展示主角"之前"的状态，设定初始价值' },
      { name: '主题陈述', position: 5, pct: '5%', desc: '有人说出主题，但主角还没理解' },
      { name: '铺陈/救猫时刻', position: 8, pct: '1-10%', desc: '介绍主角世界、缺陷、需要；让主角做一件讨喜的事' },
      { name: '催化剂/触发事件', position: 10, pct: '10%', desc: '改变主角生活的事件，Gap产生' },
      { name: '争辩/犹豫', position: 15, pct: '10-20%', desc: '主角犹豫是否接受冒险，展示恐惧' },
      { name: '第一幕转折/主动选择', position: 20, pct: '20%', desc: '主角主动选择进入新世界，价值发生逆转' },
      { name: 'B故事/主题线', position: 22, pct: '22%', desc: '引入承载主题的副线（通常是感情线）' },
      { name: '游戏时间/承诺前提', position: 30, pct: '20-50%', desc: '展示高概念，最精彩的段落' },
      { name: '中点/假胜利或假失败', position: 50, pct: '50%', desc: '赌注从个人上升到公共，时钟开始倒计时' },
      { name: '坏人逼近/压力升级', position: 55, pct: '50-75%', desc: '外部压力增大+内部分裂+缺陷造成后果' },
      { name: '一切尽失/死亡信号', position: 75, pct: '75%', desc: '最黑暗时刻，有物理或象征性死亡' },
      { name: '灵魂黑夜/新认知', position: 78, pct: '75-80%', desc: '主角在绝望中反思，从想要转变为需要' },
      { name: '第二幕转折/重新出发', position: 80, pct: '80%', desc: '主角带着新认知重新出发，A/B故事交汇' },
      { name: '终局/三层胜利', position: 85, pct: '80-99%', desc: '用新认知解决旧问题，外在/人际/内在三层胜利' },
      { name: '终场画面/价值终点', position: 100, pct: '99-100%', desc: '与开场画面对比，展示角色已改变' },
    ],
    suitableFor: ['featureFilm', 'microDrama', 'hitShortDrama'],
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
    openingHook: '',
    innerConflict: '',
    outerConflict: '',
    targetEmotions: [],
    styleTags: [],
    mainCharacters: [],
    emotionCurve: [],
    themeStatement: '',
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
  { key: 'characterArc', label: '人物弧光', icon: '👤', number: 5 },
  { key: 'worldbuilding', label: '前史与世界观', icon: '🌍', number: 6 },
  { key: 'sceneWorkshop', label: '场景工坊', icon: '🎬', number: 7 },
  { key: 'episodeWriting', label: '逐集写作', icon: '✍️', number: '7.5' },
  { key: 'storyboard', label: '分镜生图', icon: '🖼️', number: '7.8' },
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
      if (Array.isArray(step.condition)) {
        return step.condition.includes(genreKey);
      }
      return genreKey === step.condition;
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
  episodeWriting: {
    name: '逐集写作检查',
    checks: [
      { id: 'script_completeness', label: '每集剧本是否完整（有开头、对白、动作、结尾）？', severity: 'error' },
      { id: 'dialogue_quality', label: '对白是否符合角色声音定义？', severity: 'warning' },
      { id: 'action_specificity', label: '动作描写是否具体可执行？', severity: 'warning' },
      { id: 'episode_hook', label: '每集是否有钩子开头？', severity: 'error' },
      { id: 'episode_cliffhanger', label: '每集是否有断崖悬念结尾？', severity: 'error' },
      { id: 'word_count_range', label: '每集字数是否在合理范围？', severity: 'warning' },
    ],
  },
  storyboard: {
    name: '分镜检查',
    checks: [
      { id: 'panel_completeness', label: '每集是否有对应的分镜面板？', severity: 'error' },
      { id: 'prompt_quality', label: '英文Prompt是否包含角色描述+场景+动作？', severity: 'warning' },
      { id: 'character_consistency', label: '同一角色的外观描述是否一致？', severity: 'warning' },
    ],
  },
};

export const CHARACTER_VIEW_ANGLES = [
  { key: 'front', name: '正面', angle: 0, desc: '角色正面全脸视图' },
  { key: 'three_quarter', name: '四分之三侧面', angle: 45, desc: '最常用角度，展示面部立体感' },
  { key: 'profile', name: '侧面', angle: 90, desc: '角色侧面轮廓' },
  { key: 'back', name: '背面', angle: 180, desc: '角色背面视图' },
];

export const KEYFRAME_MODES = {
  startEnd: {
    key: 'startEnd',
    name: '首尾帧模式',
    desc: '先生成起始帧和结束帧，再用视频模型插值',
    advantage: '精准控制运镜起止画面',
    providers: ['seedance', 'kling', 'veo', 'minimax'],
  },
  sceneRef: {
    key: 'sceneRef',
    name: '场景参考帧模式',
    desc: '用场景概念图+角色定妆照作为约束生成分镜',
    advantage: '场景光影统一，角色不变形',
    providers: ['midjourney', 'flux', 'dalle'],
  },
  universalSegment: {
    key: 'universalSegment',
    name: '全能片段模式',
    desc: '片段描述中用@图片N引用多张参考图',
    advantage: '支持多素材参考图一键提交',
    providers: ['volcengine_omni', 'kling_omni'],
  },
};

export const CAMERA_TRANSITIONS = [
  { key: 'hard_cut', name: '硬切', desc: '直接切换，节奏快', icon: '✂️' },
  { key: 'cross_dissolve', name: '交叉溶解', desc: '画面渐变过渡', icon: '🔄' },
  { key: 'j_cut', name: 'J-Cut', desc: '声音先于画面出现', icon: '🔊→👁️' },
  { key: 'l_cut', name: 'L-Cut', desc: '画面先于声音切换', icon: '👁️→🔊' },
  { key: 'match_cut', name: '匹配剪辑', desc: '形状/动作/颜色匹配转场', icon: '🎯' },
  { key: 'whip_pan', name: '甩镜头', desc: '快速水平移动转场', icon: '💨' },
  { key: 'smash_cut', name: '撞击剪辑', desc: '突然切换，制造冲击', icon: '💥' },
  { key: 'fade_in', name: '淡入', desc: '从黑屏渐显', icon: '🌅' },
  { key: 'fade_out', name: '淡出', desc: '渐隐至黑屏', icon: '🌇' },
  { key: 'iris_in', name: '圈入', desc: '从中心圆形展开', icon: '⭕' },
  { key: 'iris_out', name: '圈出', desc: '向中心圆形收缩', icon: '🔘' },
  { key: 'wipe', name: '擦除', desc: '新画面推掉旧画面', icon: '➡️' },
  { key: 'zoom_cut', name: '缩放剪辑', desc: '放大/缩小转场', icon: '🔍' },
  { key: 'freeze_frame', name: '定格转场', desc: '画面定格后切换', icon: '⏸️' },
];

export const CAMEO_VISION_CONFIG = {
  enabled: true,
  scoreThreshold: 75,
  maxRetries: 2,
  cwBoostOnRetry: [100, 125],
  scoringDimensions: [
    { key: 'face_match', name: '面部匹配', weight: 0.4 },
    { key: 'clothing_match', name: '服装匹配', weight: 0.2 },
    { key: 'style_match', name: '风格匹配', weight: 0.2 },
    { key: 'composition', name: '构图质量', weight: 0.2 },
  ],
};

export const WARDROBE_SYSTEM = {
  slots: [
    { key: 'daily', name: '日常装', desc: '角色默认造型' },
    { key: 'formal', name: '正式装', desc: '正装/礼服' },
    { key: 'combat', name: '战斗装', desc: '动作场景专用' },
    { key: 'injured', name: '受伤状态', desc: '带伤/血迹造型' },
    { key: 'flashback', name: '回忆造型', desc: '过去时间线造型' },
  ],
  consistencyRule: '所有造型共享同一Base Look（面部特征+体型+发色），仅更换服装/配饰',
};

export const COMPETITOR_KNOWLEDGE_BASE = {
  windComic: {
    name: 'Wind Comic',
    url: 'https://github.com/ChrisChen667788/wind-comic',
    techStack: 'Next.js 16 + React 19 + SQLite + Drizzle',
    coreAdvantage: 'Multi-Agent Pipeline + Cameo Vision自动评分重试',
    keyFeatures: [
      '5个专职Agent (Writer/Director/Cameo/Storyboard/Editor)',
      'Cameo Vision: 用GPT-4o Vision评分，低于75分自动重试+cw提升',
      '14种专业转场词汇表 (match-cut/j-cut/l-cut/whip-pan等)',
      'Polish Studio Pro: McKee+Field+Seger框架的剧本润色',
      '6-D Character Bible: 性别/年龄/肤色/体型/衣橱/性格',
      '3层一致性策略: 锁定脸(cw125)/主角(100)/配角(80)',
      'TTS/BGM弹性: TTS失败时静音mp3保时轴',
      '343个vitest测试',
    ],
    borrowable: ['Cameo Vision评分机制', '14种转场词汇', '3层cw策略', 'Polish Studio'],
  },
  aiComicBuilder: {
    name: 'AIComicBuilder',
    url: 'https://github.com/twwch/AIComicBuilder',
    techStack: 'Next.js 16 + React 19 + SQLite + Zustand',
    coreAdvantage: '角色四视图 + 首尾帧关键帧',
    keyFeatures: [
      '角色四视图 (正面/四分之三/侧面/背面)',
      '首尾帧模式: 先生成Start/End帧再插值',
      '场景参考帧模式: 用概念图约束',
      '分镜看板视图: 按生成进度自动分列',
      '分镜版本管理: 多版本对比迭代',
      '风格自适应: 自动识别动漫/写实',
      '视频比例统一: 16:9/9:16/1:1',
      '多语言: 中/英/日/韩',
    ],
    borrowable: ['角色四视图', '首尾帧关键帧', '分镜看板视图', '版本管理'],
  },
  localMiniDrama: {
    name: 'LocalMiniDrama',
    url: 'https://github.com/xuanyustudio/LocalMiniDrama',
    techStack: 'Vue 3 + Express + SQLite + Electron',
    coreAdvantage: '本地离线 + 一键流水线 + 多模型支持',
    keyFeatures: [
      '8步完整流程: 故事→剧本→角色→场景→道具→分镜→图片/视频→合成',
      '一键流水线: 失败自动重试3次',
      '补全并生成: 智能跳过已有内容',
      '全能模式: @图片N引用多参考图',
      '解说旁白: 独立于角色对白的narration轨',
      '视频历史记录: 保留历史版本可切换',
      '工程导出/导入: ZIP打包含所有素材',
      'AI并发生成: 图片/视频各3路',
    ],
    borrowable: ['一键流水线+智能补全', '解说旁白轨', '视频历史版本', '工程ZIP导出'],
  },
  bigBananaDirector: {
    name: 'BigBanana AI Director',
    url: 'https://github.com/shuyu-labs/BigBanana-AI-Director',
    techStack: 'React 19 + IndexedDB (纯前端)',
    coreAdvantage: 'Script→Asset→Keyframe 工业化工作流',
    keyFeatures: [
      '关键帧驱动: 先画后动，首尾帧插值',
      '衣橱系统: 多套造型共享Base Look',
      '场景概念图: 环境参考图确保光影统一',
      '导演工作台: 网格化分镜表+上下文感知',
      '纯前端IndexedDB存储: 无后端依赖',
    ],
    borrowable: ['衣橱系统', '关键帧驱动理念', '导演工作台网格视图'],
  },
};

export const HONGGUO_SCRIPT_STANDARD = {
  name: '红果短剧剧本规范',
  version: '2025',
  format: {
    sceneHeader: '场X-Y 地点 时间 内/外',
    actionSymbol: '△',
    innerThought: '角色 os：内心想法（不出声）',
    voiceOver: '角色 VO：画外音（人物不在画面中）',
    flashbackStart: '【闪回】',
    flashbackEnd: '【闪出】',
    episodeEnd: '（第X集完）',
    example: `第1集

场1-1 医院 日 内
人物：魏语娴 医生

△魏语娴拿着检查报告单

医生：魏语娴是吧？恭喜你啊，怀孕了，而且还是个双胞胎。

△魏语娴看着检查报告单不可置信

医生：我看你还是个学生，我需要打电话通知你的家人。

△医生拿起电话，魏语娴惊慌地按住医生的手

魏语娴：不能打！他们会要了我和孩子的命的。

【闪回】
（闪回一个月前）

场1-2 京都大学食堂 日 内
人物：魏语娴 学生们 食堂阿姨

魏语娴：阿姨，一个馒头，一碗白粥。

食堂阿姨：1块5。

△魏语娴刷饭卡

VO（卡机提示音）：余额不足

【闪出】

场1-3 医院 日 内
人物：魏语娴 医生

△跳转回现在

魏语娴 os：那天如果不是去食堂，我也不会推开那扇门...

（第1集完）`,
  },
  rhythm: {
    goldenRule: '3秒抓、10秒冲、30秒转、90秒环、结尾钩',
    perEpisode: {
      open_0_3s: '黄金3秒：直接冲突/强悬念/极致反差',
      hook_3_10s: '10秒入戏：抛出核心冲突+人物关系+主角目标',
      twist_30s: '30秒反转：第一次情绪高潮（压→爆→压→爆）',
      middle_50_80s: '中段50-80秒：每15-20秒一个小冲突/爽点/悬念',
      ending_10s: '结尾10秒：强钩子（悬念/危机/反转）',
    },
    fullSeries: {
      ep1_5: '极速建世界+立人设+抛主线+3集小爆',
      ep6_30: '三集一小爆、五集一大爆，爽点与虐点交替',
      ep31_60: '终极冲突+连环反转+最大爽点',
      ep61_90: '矛盾解决+剧情收尾+再次提速',
      ep91_100: '大结局+彩蛋+伏笔+续集钩子',
    },
  },
  paywall: {
    formula: '卡点 = 高潮时刻 + 悬念/未完成 + 强烈情绪',
    types: [
      { key: 'identity_reveal', name: '身份揭秘型', example: '"其实，你的亲生父亲是..."（戛然而止）' },
      { key: 'life_death', name: '生死悬念型', example: '女主遇险，画面定格黑屏' },
      { key: 'emotion_reverse', name: '情感逆转型', example: '"我爱的人，从来不是你。"' },
      { key: 'truth_reverse', name: '真相反转型', example: '"那晚的人，不是他。"' },
    ],
    placement: '每10集一个强力卡点，卡点位置通常在该段的第8-10集',
  },
  dialogue: {
    maxLinesPerSpeech: 2,
    rules: [
      '单行台词优先，不超过2行',
      '口语化，符合人物身份',
      '有潜台词，不说废话',
      '每句≤10字，说完就切',
      '多用短句、反问、命令句，少陈述句',
    ],
    badExample: '傅祁白：徐溺，我知道你现在心里一定很难受，但是我希望你能够理解我，我和她之间真的只是一场误会，我发誓我对你的感情是真的，你一定要相信我。',
    goodExample: `傅祁白：徐溺，我和她只是误会，我是真心爱你的。
徐溺：（冷笑）误会？我亲眼看见的也是误会？`,
  },
  visualWriting: {
    rules: [
      '每个场景都能想象出具体镜头',
      '人物动作具体可执行（演员能演）',
      '场景描述有视觉细节',
      '能用画面展示的，不用台词说',
      '多用动作、表情，少用抽象描述',
    ],
    badExample: '△徐溺很生气',
    goodExample: '△徐溺攥紧拳头，指甲陷入掌心，眼眶通红\n△徐溺猛地转身，摔门而出',
  },
  qualityChecklist: [
    '每集≥500字，推荐600-800字',
    '开篇3集有爆点',
    '每集至少1个冲突/爽点',
    '台词≤2行',
    '有台词人设≤20个',
    '每10集有一个强力卡点',
    '主要角色前10集全部登场',
    '核心矛盾前5集建立',
    '避免连续3个静态对话场景',
  ],
  hitGenres: [
    { key: 'revenge', name: '复仇打脸', tags: ['真假千金', '渣男被虐', '逆袭翻盘'], heat: 5 },
    { key: 'sweet_pet', name: '甜宠霸总', tags: ['契约婚姻', '先婚后爱', '独宠'], heat: 5 },
    { key: 'rebirth', name: '重生逆袭', tags: ['重生复仇', '前世记忆', '改命'], heat: 4 },
    { key: 'time_travel', name: '穿越古言', tags: ['穿书', '宫斗', '种田'], heat: 4 },
    { key: 'urban_fantasy', name: '都市玄幻', tags: ['赘婿', '神医', '战神归来'], heat: 4 },
    { key: 'suspense', name: '悬疑推理', tags: ['缉凶', '密室', '反转'], heat: 3 },
  ],
  openingHooks: [
    { type: 'extreme_crisis', name: '极致绝境', template: '断头台铡刀落下前3秒/丧尸破门倒计时/炸弹引爆前', example: '断头台铡刀落下前3秒，我突然想起——我穿成了被灭门的废柴嫡女' },
    { type: 'witness_betrayal', name: '亲眼撞见', template: '撞见出轨/撞见阴谋/撞见真面目', example: '推开包厢门的那一刻，我看见未婚夫正搂着我同父异母的姐姐' },
    { type: 'identity_shock', name: '身份震撼', template: 'DNA报告/亲子鉴定/遗书曝光', example: '管家递来一份DNA报告："小姐，您才是顾家真正的千金"' },
    { type: 'death_rebirth', name: '死亡重生', template: '前世惨死+重生到关键节点', example: '我被推进火海的那一刻，再睁眼——回到了被他求婚的那天' },
    { type: 'absurd_contrast', name: '荒诞反差', template: '上一秒天堂下一秒地狱', example: '婚礼进行到交换戒指，新郎却转身单膝跪向了伴娘' },
  ],
};
