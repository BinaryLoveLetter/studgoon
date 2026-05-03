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

export function extractTemplateFromCharacter(charData) {
  if (!charData) return createCharacterTemplate();

  const template = createCharacterTemplate({
    name: charData.name || charData.character_tag || '',
    role: charData.role || '',
  });

  if (charData.appearance) {
    template.appearance.face_shape = charData.appearance;
  }

  if (charData.color_primary) {
    template.visual_identity.color_palette.primary = charData.color_primary;
  }

  if (charData.color_secondary) {
    template.visual_identity.color_palette.secondary = charData.color_secondary;
  }

  if (charData.color_accent) {
    template.visual_identity.color_palette.accent = charData.color_accent;
  }

  if (charData.personality) {
    template.personality.traits = [charData.personality];
  }

  if (charData.ai_prompt) {
    template.visual_identity.consistency_anchors.push(charData.ai_prompt);
  }

  if (charData.referenceImages?.length > 0) {
    template.reference_images.front_view = charData.referenceImages[0];
    if (charData.referenceImages[1]) {
      template.reference_images.side_view = charData.referenceImages[1];
    }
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
