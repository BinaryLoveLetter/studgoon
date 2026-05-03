import { describe, it, expect } from 'vitest';
import {
  createCharacterTemplate,
  validateCharacterTemplate,
  checkAppearanceConsistency,
  extractTemplateFromCharacter,
  generateAppearancePrompt,
  mergeTemplatesWithPrecedence,
} from '../js/utils/characterTemplate';

describe('createCharacterTemplate', () => {
  it('应该创建包含默认值的模板', () => {
    const template = createCharacterTemplate();
    
    expect(template).toBeDefined();
    expect(template.basic.name).toBe('');
    expect(template.basic.role).toBe('');
    expect(template.appearance.face_shape).toBe('');
    expect(template.visual_identity.color_palette.primary).toBe('');
    expect(template._version).toBe('2.0');
    expect(template._createdAt).toBeDefined();
    expect(template._updatedAt).toBeDefined();
  });

  it('应该接受基本信息的初始化参数', () => {
    const template = createCharacterTemplate({
      name: '测试角色',
      role: '主角',
      gender: 'male',
    });

    expect(template.basic.name).toBe('测试角色');
    expect(template.basic.role).toBe('主角');
    expect(template.basic.gender).toBe('male');
  });

  it('应该创建独立的副本（不共享引用）', () => {
    const t1 = createCharacterTemplate();
    const t2 = createCharacterTemplate();
    
    t1.basic.name = 'A';
    t2.basic.name = 'B';
    
    expect(t1.basic.name).not.toBe(t2.basic.name);
  });
});

describe('validateCharacterTemplate', () => {
  it('应该验证有效的模板', () => {
    const template = createCharacterTemplate({ name: '有效角色' });
    template.appearance.face_shape = '圆形脸';
    template.visual_identity.color_palette.primary = '#FF0000';
    template.appearance.distinctive_features = ['疤痕'];

    const result = validateCharacterTemplate(template);

    expect(result.valid).toBe(true);
    expect(result.errors.length).toBe(0);
  });

  it('应该检测缺少名称的错误', () => {
    const template = createCharacterTemplate();
    const result = validateCharacterTemplate(template);

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('角色名称不能为空');
  });

  it('应该生成缺失可选字段的警告', () => {
    const template = createCharacterTemplate({ name: '测试' });
    const result = validateCharacterTemplate(template);

    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings.some(w => w.includes('脸型'))).toBe(true);
  });
});

describe('checkAppearanceConsistency', () => {
  it('应该为相同模板返回100%一致性', () => {
    const template = createCharacterTemplate({ name: '测试' });
    template.appearance.face_shape = '圆形脸';
    template.appearance.hair_color = '黑色';
    template.appearance.skin_tone = '白皙';
    template.appearance.eye_color = '棕色';
    template.appearance.hair_style = '长发';
    template.appearance.distinctive_features = ['左眼角有痣'];

    const result = checkAppearanceConsistency(template, template);

    expect(result.score).toBe(100);
    expect(result.isConsistent).toBe(true);
    expect(result.threshold).toBe(80);
  });

  it('应该检测外貌差异并返回低分', () => {
    const t1 = createCharacterTemplate({ name: '角色1' });
    t1.appearance.face_shape = '圆形脸';
    t1.appearance.hair_color = '黑色';
    t1.appearance.skin_tone = '白皙';
    t1.appearance.distinctive_features = ['疤痕'];

    const t2 = createCharacterTemplate({ name: '角色2' });
    t2.appearance.face_shape = '方形脸';
    t2.appearance.hair_color = '金色';
    t2.appearance.skin_tone = '小麦色';
    t2.appearance.distinctive_features = ['胎记'];

    const result = checkAppearanceConsistency(t1, t2);

    expect(result.score).toBeLessThan(80);
    expect(result.isConsistent).toBe(false);
    expect(result.details.length).toBeGreaterThan(0);
  });

  it('应该处理空或null输入', () => {
    const result1 = checkAppearanceConsistency(null, null);
    expect(result1.score).toBe(0);
    expect(result1.isConsistent).toBe(false);

    const result2 = checkAppearanceConsistency(undefined, {});
    expect(result2.score).toBe(0);
  });
  
  it('应该生成详细的对比报告', () => {
    const t1 = createCharacterTemplate({ name: 'A' });
    t1.appearance.face_shape = '圆脸';
    t1.appearance.hair_color = '黑发';

    const t2 = createCharacterTemplate({ name: 'B' });
    t2.appearance.face_shape = '方脸';
    t2.appearance.hair_color = '金发';

    const result = checkAppearanceConsistency(t1, t2);

    expect(result.details).toBeDefined();
    expect(Array.isArray(result.details)).toBe(true);
    expect(result.details[0]).toHaveProperty('field');
    expect(result.details[0]).toHaveProperty('label');
    expect(result.details[0]).toHaveProperty('match');
    expect(result.details[0]).toHaveProperty('values');
    expect(result.details[0]).toHaveProperty('weight');
  });
});

describe('extractTemplateFromCharacter', () => {
  it('应该从角色数据提取模板', () => {
    const charData = {
      id: 'char-1',
      name: '李明',
      character_tag: '男主角',
      role: 'protagonist',
      appearance: '英俊的年轻男子，黑色短发',
      color_primary: '#3498db',
      color_secondary: '#2980b9',
      color_accent: '#e74c3c',
      personality: '勇敢、正义',
      ai_prompt: 'handsome young man, black short hair',
      referenceImages: ['img1.jpg', 'img2.jpg'],
    };

    const template = extractTemplateFromCharacter(charData);

    expect(template.basic.name).toBe('李明');
    expect(template.basic.role).toBe('protagonist');
    expect(template.appearance.face_shape).toBe('英俊的年轻男子，黑色短发');
    expect(template.visual_identity.color_palette.primary).toBe('#3498db');
    expect(template.personality.traits).toContain('勇敢、正义');
    expect(template.reference_images.front_view).toBe('img1.jpg');
    expect(template.reference_images.side_view).toBe('img2.jpg');
  });

  it('应该处理空的角色数据', () => {
    const template = extractTemplateFromCharacter(null);
    expect(template).toBeDefined();
    expect(template._version).toBe('2.0');

    const template2 = extractTemplateFromCharacter(undefined);
    expect(template2).toBeDefined();
  });
});

describe('generateAppearancePrompt', () => {
  it('应该生成完整的一致性提示词', () => {
    const template = createCharacterTemplate({ name: 'Sarah' });
    template.appearance.face_shape = 'oval face';
    template.appearance.eye_color = 'blue eyes';
    template.appearance.hair_color = 'blonde hair';
    template.appearance.hair_style = 'wavy bob cut';
    template.appearance.skin_tone = 'fair skin';
    template.clothing.primary_outfit.description = 'red dress';
    template.clothing.primary_outfit.colors = ['red', 'gold'];
    template.visual_identity.color_palette.primary = '#e74c3c';

    const prompt = generateAppearancePrompt(template);

    expect(prompt).toContain('Sarah');
    expect(prompt).toContain('oval face');
    expect(prompt).toContain('blue eyes');
    expect(prompt).toContain('blonde hair');
    expect(prompt).toContain('red dress');
    expect(prompt).toContain('#e74c3c');
  });

  it('应该处理空模板', () => {
    const prompt = generateAppearancePrompt({});
    expect(prompt).toBe('');
  });
});

describe('mergeTemplatesWithPrecedence', () => {
  it('应该合并两个模板，后者优先', () => {
    const base = createCharacterTemplate({ name: '基础' });
    base.appearance.face_shape = '圆脸';
    base.visual_identity.color_palette.primary = '#000000';

    const override = { appearance: { hair_color: '黑发' }, visual_identity: { color_palette: { primary: '#FFFFFF' } } };

    const merged = mergeTemplatesWithPrecedence(base, override);

    expect(merged.basic.name).toBe('基础');
    expect(merged.appearance.face_shape).toBe('圆脸');
    expect(merged.appearance.hair_color).toBe('黑发');
    expect(merged.visual_identity.color_palette.primary).toBe('#FFFFFF');
  });

  it('应该处理null的基础模板', () => {
    const override = { basic: { name: 'Override' } };
    const merged = mergeTemplatesWithPrecedence(null, override);
    expect(merged.basic.name).toBe('Override');
  });

  it('应该处理null的覆盖模板', () => {
    const base = createCharacterTemplate({ name: 'Base' });
    const merged = mergeTemplatesWithPrecedence(base, null);
    expect(merged.basic.name).toBe('Base');
  });
});
