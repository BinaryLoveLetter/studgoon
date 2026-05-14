const CHARACTER_TEMPLATE = {
  basic: {
    name: '',
    role: '',
    age_range: '',
    gender: '',
  },
  appearance: {
    face_shape: '',
    eye_color: '',
    hair_color: '',
    hair_style: '',
    skin_tone: '',
    height_build: '',
    distinctive_features: [],
  },
  clothing: {
    primary_outfit: {
      description: '',
      colors: [],
      accessories: [],
    },
    secondary_outfit: {
      description: '',
      colors: [],
      occasion: '',
    },
  },
  personality: {
    traits: [],
    mannerisms: [],
    speech_pattern: '',
  },
  visual_identity: {
    color_palette: {
      primary: '',
      secondary: '',
      accent: '',
    },
    symbolic_elements: [],
    consistency_anchors: [],
  },
  reference_images: {
    front_view: null,
    side_view: null,
    expression_neutral: null,
    expression_happy: null,
    expression_angry: null,
    full_body: null,
  },
};

const APPEARANCE_CHECKLIST = [
  { field: 'face_shape', label: '脸型', weight: 1.0 },
  { field: 'eye_color', label: '眼睛颜色', weight: 0.9 },
  { field: 'hair_color', label: '头发颜色', weight: 0.95 },
  { field: 'hair_style', label: '发型', weight: 0.8 },
  { field: 'skin_tone', label: '肤色', weight: 0.95 },
  { field: 'distinctive_features', label: '特征标记', weight: 1.0 },
];

function validateTemplate(template) {
  const errors = [];
  const warnings = [];

  if (!template.basic?.name?.trim()) {
    errors.push('角色名称不能为空');
  }

  if (!template.appearance?.face_shape?.trim()) {
    warnings.push('未定义脸型，可能影响生成一致性');
  }

  if (!template.visual_identity?.color_palette?.primary?.trim()) {
    warnings.push('未设置主色调，建议为角色定义标志性颜色');
  }

  if (template.appearance?.distinctive_features?.length === 0) {
    warnings.push('没有特征标记，建议添加至少1个独特特征（如疤痕、胎记等）');
  }

  if (template.reference_images && Object.values(template.reference_images).filter(Boolean).length < 2) {
    warnings.push('参考图片不足2张，建议添加多角度参考图以提高一致性');
  }

  return { valid: errors.length === 0, errors, warnings };
}

function generateConsistencyPrompt(template) {
  const parts = [];

  if (template.basic?.name) {
    parts.push(`character: ${template.basic.name}`);
  }

  if (template.appearance) {
    const app = template.appearance;
    const appParts = [];

    if (app.face_shape) appParts.push(`${app.face_shape} face`);
    if (app.eye_color) appParts.push(`${app.eye_color} eyes`);
    if (app.hair_color) appParts.push(`${app.hair_color} hair`);
    if (app.hair_style) appParts.push(app.hair_style);
    if (app.skin_tone) appParts.push(`${app.skin_tone} skin`);

    if (app.distinctive_features?.length > 0) {
      appParts.push(app.distinctive_features.join(', '));
    }

    if (appParts.length > 0) {
      parts.push(`appearance: ${appParts.join(', ')}`);
    }
  }

  if (template.clothing?.primary_outfit?.description) {
    parts.push(`wearing: ${template.clothing.primary_outfit.description}`);

    if (template.clothing.primary_outfit.colors?.length > 0) {
      parts.push(`outfit colors: ${template.clothing.primary_outfit.colors.join(', ')}`);
    }
  }

  if (template.visual_identity?.color_palette?.primary) {
    parts.push(`character color theme: ${template.visual_identity.color_palette.primary}`);
  }

  if (template.visual_identity?.consistency_anchors?.length > 0) {
    parts.push(`visual anchors: ${template.visual_identity.consistency_anchors.join('; ')}`);
  }

  return parts.join(', ');
}

function calculateAppearanceScore(template1, template2) {
  if (!template1 || !template2) return 0;

  let totalWeight = 0;
  let matchedWeight = 0;

  for (const item of APPEARANCE_CHECKLIST) {
    const val1 = getNestedValue(template1.appearance, item.field);
    const val2 = getNestedValue(template2.appearance, item.field);

    totalWeight += item.weight;

    if (val1 && val2) {
      if (Array.isArray(val1) && Array.isArray(val2)) {
        const overlap = val1.filter(v => val2.includes(v)).length;
        const similarity = overlap / Math.max(val1.length, val2.length);
        matchedWeight += item.weight * similarity;
      } else if (typeof val1 === 'string' && typeof val2 === 'string') {
        const similarity = calculateStringSimilarity(val1.toLowerCase(), val2.toLowerCase());
        matchedWeight += item.weight * similarity;
      } else if (val1 === val2) {
        matchedWeight += item.weight;
      }
    }
  }

  return totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0;
}

function calculateStringSimilarity(str1, str2) {
  if (str1 === str2) return 1;
  if (!str1 || !str2) return 0;

  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;

  if (longer.length === 0) return 1;

  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

function levenshteinDistance(s1, s2) {
  const matrix = [];
  for (let i = 0; i <= s2.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= s1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[s2.length][s1.length];
}

function getNestedValue(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

export function createCharacterTemplate(basicInfo = {}) {
  return {
    ...structuredClone(CHARACTER_TEMPLATE),
    basic: {
      ...CHARACTER_TEMPLATE.basic,
      ...basicInfo,
    },
    _version: '2.0',
    _createdAt: Date.now(),
    _updatedAt: Date.now(),
  };
}

export function updateCharacterTemplate(template, updates) {
  if (!template) return createCharacterTemplate(updates);

  const updated = structuredClone(template);

  for (const [key, value] of Object.entries(updates)) {
    if (key in updated) {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        updated[key] = { ...updated[key], ...value };
      } else {
        updated[key] = value;
      }
    }
  }

  updated._updatedAt = Date.now();
  return updated;
}

export function validateCharacterTemplate(template) {
  return validateTemplate(template);
}

export function generateAppearancePrompt(template) {
  return generateConsistencyPrompt(template);
}

export function checkAppearanceConsistency(template1, template2) {
  const score = calculateAppearanceScore(template1, template2);
  const details = [];

  for (const item of APPEARANCE_CHECKLIST) {
    const val1 = getNestedValue(template1?.appearance, item.field);
    const val2 = getNestedValue(template2?.appearance, item.field);

    if (val1 && val2) {
      let match = false;
      if (Array.isArray(val1) && Array.isArray(val2)) {
        match = val1.some(v => val2.includes(v));
      } else if (typeof val1 === 'string' && typeof val2 === 'string') {
        match = calculateStringSimilarity(val1.toLowerCase(), val2.toLowerCase()) > 0.6;
      } else {
        match = val1 === val2;
      }

      details.push({
        field: item.field,
        label: item.label,
        match,
        values: [val1, val2],
        weight: item.weight,
      });
    }
  }

  return {
    score,
    isConsistent: score >= 80,
    threshold: 80,
    details,
    suggestion: score >= 90
      ? '角色外观高度一致'
      : score >= 80
        ? '基本一致，建议微调'
        : score >= 60
          ? '存在差异，需要修正'
          : '严重不一致，必须重新设计',
  };
}

// Parse Chinese free-text appearance into structured fields (Phase 9 Step 1)
function _parseChineseAppearance(text) {
  if (!text) return {};
  const result = {};

  // Hair color: 黑色/金色/棕色/红色/白色/银色/蓝色/紫色 + 色/发/头发/长发/短发
  const hairMatch = text.match(/(黑|金|棕|红|白|银|蓝|紫|粉|灰|褐)(?:色)?(?:的)?(?:长|短|中长|卷|直)?(?:发|头发)/);
  if (hairMatch) {
    const colorMap = { '黑': '黑色', '金': '金色', '棕': '棕色', '红': '红色', '白': '白色', '银': '银色', '蓝': '蓝色', '紫': '紫色', '粉': '粉色', '灰': '灰色', '褐': '棕色' };
    result.hair_color = colorMap[hairMatch[1]] || hairMatch[1] + '色';
  }

  // Hair style: 长发/短发/卷发/直发/马尾/丸子头/双马尾/波波头
  const styleMatch = text.match(/(长发|短发|中长发|卷发|直发|马尾|丸子头|双马尾|波波头|刘海|盘发|编发|寸头)/);
  if (styleMatch) result.hair_style = styleMatch[1];

  // Face shape: 圆脸/瓜子脸/鹅蛋脸/方脸/长脸/心形脸/菱形脸
  const faceMatch = text.match(/(圆脸|瓜子脸|鹅蛋脸|方脸|长脸|心形脸|菱形脸|国字脸)/);
  if (faceMatch) result.face_shape = faceMatch[1];

  // Eyes: 大眼睛/丹凤眼/桃花眼/杏眼/凤眼/双眼皮
  const eyeMatch = text.match(/(大眼|小眼|丹凤眼|桃花眼|杏眼|凤眼|双眼皮|单眼皮|圆眼|细长眼)/);
  if (eyeMatch) result.eye_color = eyeMatch[1]; // Store as feature if no color
  // Eye color: 蓝眼/绿眼/棕色眼/黑眼/灰色眼/金色眼
  const eyeColorMatch = text.match(/(蓝|绿|棕|黑|灰|金|红|紫|褐)(?:色)?(?:的)?(?:眼|瞳|眼睛|眼眸)/);
  if (eyeColorMatch) {
    const eyeColorMap = { '蓝': '蓝色', '绿': '绿色', '棕': '棕色', '黑': '黑色', '灰': '灰色', '金': '金色', '红': '红色', '紫': '紫色', '褐': '棕色' };
    result.eye_color = eyeColorMap[eyeColorMatch[1]] || eyeColorMatch[1] + '色';
  }

  // Skin tone: 白皙/小麦色/古铜色/黝黑/红润/苍白
  const skinMatch = text.match(/(白皙|小麦色|古铜色|黝黑|红润|苍白|蜜色|健康色)/);
  if (skinMatch) result.skin_tone = skinMatch[1];

  // Height/build: 高挑/娇小/中等身材/魁梧/瘦削/丰满/苗条
  const buildMatch = text.match(/(高挑|娇小|中等身材|魁梧|瘦削|丰满|苗条|修长|纤细|健壮)/);
  if (buildMatch) result.height_build = buildMatch[1];

  // Distinctive features: 疤痕/痣/酒窝/眼镜/耳环/纹身/雀斑/虎牙
  const features = [];
  const featurePatterns = [/疤痕/, /胎记/, /痣/, /酒窝/, /眼镜/, /耳环/, /纹身/, /雀斑/, /虎牙/, /梨涡/, /美人痣/, /泪痣/];
  for (const pat of featurePatterns) {
    if (pat.test(text)) features.push(text.match(pat)[0]);
  }
  if (features.length) result.distinctive_features = features;

  return result;
}

export function extractTemplateFromCharacter(charData) {
  if (!charData) return createCharacterTemplate();

  const template = createCharacterTemplate({
    name: charData.name || charData.character_tag || '',
    role: charData.role || '',
  });

  // Parse Chinese appearance text into structured fields
  const rawAppearance = charData.appearance || '';
  const parsed = _parseChineseAppearance(rawAppearance);

  // Apply parsed appearance fields
  if (parsed.face_shape) template.appearance.face_shape = parsed.face_shape;
  if (parsed.eye_color) template.appearance.eye_color = parsed.eye_color;
  if (parsed.hair_color) template.appearance.hair_color = parsed.hair_color;
  if (parsed.hair_style) template.appearance.hair_style = parsed.hair_style;
  if (parsed.skin_tone) template.appearance.skin_tone = parsed.skin_tone;
  if (parsed.height_build) template.appearance.height_build = parsed.height_build;
  if (parsed.distinctive_features?.length) {
    template.appearance.distinctive_features = parsed.distinctive_features;
  }

  // Store full appearance text as consistency anchor
  if (rawAppearance) {
    template.visual_identity.consistency_anchors.push(rawAppearance);
  }

  // Bible data (from project context) overrides parsed fields
  const bible = charData.bible || {};
  if (bible.faceShape) template.appearance.face_shape = bible.faceShape;
  if (bible.eyeColor) template.appearance.eye_color = bible.eyeColor;
  if (bible.hairColor) template.appearance.hair_color = bible.hairColor;
  if (bible.hairStyle) template.appearance.hair_style = bible.hairStyle;
  if (bible.skinTone) template.appearance.skin_tone = bible.skinTone;
  if (bible.heightBuild) template.appearance.height_build = bible.heightBuild;
  if (bible.distinctiveFeatures?.length) {
    template.appearance.distinctive_features = bible.distinctiveFeatures;
  }
  if (bible.consistencyAnchor) {
    template.visual_identity.consistency_anchors.push(bible.consistencyAnchor);
  }
  if (bible.appearance && !rawAppearance) {
    template.visual_identity.consistency_anchors.push(bible.appearance);
  }

  // Clothing from bible
  if (bible.primaryOutfit) {
    template.clothing.primary_outfit.description = bible.primaryOutfit.description || template.clothing.primary_outfit.description;
    if (bible.primaryOutfit.colors?.length) template.clothing.primary_outfit.colors = bible.primaryOutfit.colors;
  }

  // Color palette
  if (charData.color_primary) template.visual_identity.color_palette.primary = charData.color_primary;
  if (charData.color_secondary) template.visual_identity.color_palette.secondary = charData.color_secondary;
  if (charData.color_accent) template.visual_identity.color_palette.accent = charData.color_accent;

  // Personality
  if (charData.personality) {
    const traits = typeof charData.personality === 'string'
      ? charData.personality.split(/[,，、\s]+/).filter(Boolean)
      : Array.isArray(charData.personality) ? charData.personality : [charData.personality];
    template.personality.traits = traits;
  }
  if (charData.traits) {
    const extraTraits = typeof charData.traits === 'string'
      ? charData.traits.split(/[,，、\s]+/).filter(Boolean)
      : Array.isArray(charData.traits) ? charData.traits : [charData.traits];
    template.personality.traits = [...new Set([...template.personality.traits, ...extraTraits])];
  }

  // AI prompt and reference images
  if (charData.ai_prompt) {
    template.visual_identity.consistency_anchors.push(charData.ai_prompt);
  }
  if (charData.referenceImages?.length > 0) {
    template.reference_images.front_view = charData.referenceImages[0];
    if (charData.referenceImages[1]) template.reference_images.side_view = charData.referenceImages[1];
  }
  if (charData.reference_image) {
    template.reference_images.front_view = charData.reference_image;
  }

  return template;
}

export function mergeTemplatesWithPrecedence(base, override) {
  if (!base) return override ? structuredClone(override) : createCharacterTemplate();
  if (!override) return structuredClone(base);

  const merged = structuredClone(base);

  const deepMerge = (target, source) => {
    for (const [key, value] of Object.entries(source)) {
      if (value !== null && value !== undefined) {
        if (typeof value === 'object' && !Array.isArray(value)) {
          target[key] = target[key] || {};
          deepMerge(target[key], value);
        } else {
          target[key] = value;
        }
      }
    }
  };

  deepMerge(merged, override);
  merged._updatedAt = Date.now();
  return merged;
}
