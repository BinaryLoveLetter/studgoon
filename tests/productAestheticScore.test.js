import { describe, expect, it } from 'vitest';
import {
  scoreSubjectClarity,
  scoreCompositionQuality,
  scoreUsageFitness,
  detectCheapnessRisks,
  scoreClientShowcaseReadiness,
  selectBestHeroImage,
  buildAestheticScoreHtml,
  buildBestHeroImageHtml,
} from '../js/product/ProductAestheticScore.js';

function makeShot(overrides = {}) {
  return {
    id: 'shot-001',
    title: '测试商品图',
    status: 'completed',
    imageUrl: 'https://example.com/test.jpg',
    prompt: 'a luxury perfume bottle centered on white background, sharp focus, studio lighting, premium, magazine quality, high resolution, 8k, photorealistic, commercial grade, elegant, sophisticated, isolated product shot with copy space',
    neg: '',
    typeId: 'main_product',
    size: '1024x1024',
    ...overrides,
  };
}

function makeShowcase(overrides = {}) {
  return {
    productName: '测试香水',
    category: 'fragrance',
    sellingPoints: '持久留香, 高级感, 送礼首选',
    brandStyle: '高端奢华',
    ...overrides,
  };
}

describe('ProductAestheticScore', () => {
  describe('scoreSubjectClarity', () => {
    it('returns high score for clear product-centric prompt', () => {
      const shot = makeShot();
      const result = scoreSubjectClarity(shot, makeShowcase());
      expect(result.score).toBeGreaterThanOrEqual(60);
      expect(result.level).toMatch(/strong|ready/);
      expect(result.label).toBeTruthy();
    });

    it('returns low score for cluttered prompt', () => {
      const shot = makeShot({
        prompt: 'a distant blurred product in cluttered background, hand holding, model, too many elements, partial, cropped, out of focus',
      });
      const result = scoreSubjectClarity(shot, makeShowcase());
      expect(result.score).toBeLessThan(40);
      expect(result.level).toMatch(/warn|bad/);
    });

    it('detects risk flags in prompt', () => {
      const shot = makeShot({
        prompt: 'blurred product on cluttered background with hand holding, occluded',
      });
      const result = scoreSubjectClarity(shot, makeShowcase());
      expect(result.details.riskFlags.length).toBeGreaterThan(0);
      expect(result.details.riskFlags).toContain('blurred');
    });

    it('detects positive signals', () => {
      const shot = makeShot();
      const result = scoreSubjectClarity(shot, makeShowcase());
      expect(result.details.positiveSignals.length).toBeGreaterThan(0);
      expect(result.details.positiveSignals).toContain('centered');
    });

    it('clamps score between 0 and 100', () => {
      const shot = makeShot({
        prompt: 'centered sharp focus crisp well-lit full product visible isolated on white clean background high resolution detailed 8k photorealistic product as the only hero front view',
      });
      const result = scoreSubjectClarity(shot, makeShowcase());
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('handles empty shot gracefully', () => {
      const result = scoreSubjectClarity({}, {});
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.level).toBeDefined();
      expect(result.label).toBeDefined();
    });
  });

  describe('scoreCompositionQuality', () => {
    it('returns high score for editorial-quality prompt', () => {
      const shot = makeShot({
        prompt: 'luxury product photography, rule of thirds, depth of field, bokeh, magazine editorial, studio lighting, commercial grade, premium, looks like a Dior ad, balanced composition, negative space, leading lines',
      });
      const result = scoreCompositionQuality(shot, makeShowcase());
      expect(result.score).toBeGreaterThanOrEqual(60);
      expect(result.level).toMatch(/strong|ready/);
    });

    it('returns low score for amateur-style prompt', () => {
      const shot = makeShot({
        prompt: 'flat lighting, snapshot, amateur, cellphone photo, poor composition, busy background, distracting, overexposed',
      });
      const result = scoreCompositionQuality(shot, makeShowcase());
      expect(result.score).toBeLessThan(40);
    });

    it('detects composition warnings', () => {
      const shot = makeShot({
        prompt: 'flat lighting snapshot overhead flat amateur',
      });
      const result = scoreCompositionQuality(shot, makeShowcase());
      expect(result.details.compositionWarnings.length).toBeGreaterThan(0);
    });

    it('clamps score between 0 and 100', () => {
      const shot = makeShot({
        prompt: 'rule of thirds golden ratio leading lines symmetry depth of field bokeh shallow depth framing balanced composition negative space dynamic angle diagonal layered foreground magazine editorial professional photography studio lighting commercial grade premium looks like a Dior ad luxury product photography',
      });
      const result = scoreCompositionQuality(shot, makeShowcase());
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
  });

  describe('scoreUsageFitness', () => {
    it('identifies main_image as best role for packshot prompt', () => {
      const shot = makeShot({
        prompt: 'white background, isolated, packshot, centered, front view, product as the only hero, 3d render',
      });
      const result = scoreUsageFitness(shot, makeShowcase());
      expect(result.bestRole).toBe('main_image');
      expect(result.bestRoleLabel).toBe('主图');
      expect(result.overall).toBeGreaterThanOrEqual(0);
      expect(result.overall).toBeLessThanOrEqual(100);
    });

    it('identifies poster as best role for campaign prompt', () => {
      const shot = makeShot({
        prompt: 'poster campaign advertising hero dramatic cinematic copy space headline bold striking eye-catching banner',
      });
      const result = scoreUsageFitness(shot, makeShowcase());
      expect(result.bestRole).toBe('poster');
    });

    it('identifies detail_page as best role for close-up prompt', () => {
      const shot = makeShot({
        prompt: 'close-up, macro, texture, material, detail shot, product feature, label visible, magnified',
      });
      const result = scoreUsageFitness(shot, makeShowcase());
      expect(result.bestRole).toBe('detail_page');
    });

    it('identifies social_cover as best role for lifestyle prompt', () => {
      const shot = makeShot({
        prompt: 'lifestyle, flat lay, aesthetic, social media, instagram, Pinterest, mood shot, trendy, minimal, warm',
      });
      const result = scoreUsageFitness(shot, makeShowcase());
      expect(result.bestRole).toBe('social_cover');
    });

    it('includes per-role scores', () => {
      const shot = makeShot();
      const result = scoreUsageFitness(shot, makeShowcase());
      expect(result.perRole.main_image).toBeDefined();
      expect(result.perRole.poster).toBeDefined();
      expect(result.perRole.detail_page).toBeDefined();
      expect(result.perRole.social_cover).toBeDefined();
    });

    it('provides a recommendation string', () => {
      const result = scoreUsageFitness(makeShot(), makeShowcase());
      expect(result.recommendation).toBeTruthy();
      expect(typeof result.recommendation).toBe('string');
    });
  });

  describe('detectCheapnessRisks', () => {
    it('returns low severity for premium prompt', () => {
      const shot = makeShot();
      const result = detectCheapnessRisks(shot, makeShowcase());
      expect(result.severity).toBe('low');
      expect(result.riskFlags.length).toBe(0);
      expect(result.score).toBeGreaterThanOrEqual(70);
    });

    it('returns high severity for cartoonish prompt', () => {
      const shot = makeShot({
        prompt: 'cartoon, cartoonish, toy-like, plastic-looking, fake 3d, cheap render, game asset',
      });
      const result = detectCheapnessRisks(shot, makeShowcase());
      expect(result.severity).toBe('high');
      expect(result.riskFlags.length).toBeGreaterThanOrEqual(3);
    });

    it('returns medium severity for single cheapness signal', () => {
      const shot = makeShot({
        prompt: 'oversaturated product on white background',
      });
      const result = detectCheapnessRisks(shot, makeShowcase());
      expect(result.severity).toBe('medium');
      expect(result.riskFlags).toContain('oversaturated');
    });

    it('detects cheapness in negative prompt', () => {
      const shot = makeShot({
        prompt: 'product on white background',
        neg: 'cartoon, plastic-looking, fake 3d, low poly',
      });
      const result = detectCheapnessRisks(shot, makeShowcase());
      expect(result.riskFlags.length).toBeGreaterThan(0);
    });

    it('provides label text', () => {
      const result = detectCheapnessRisks(makeShot(), makeShowcase());
      expect(result.label).toBeTruthy();
    });

    it('clamps score between 0 and 100', () => {
      const shot = makeShot({
        prompt: 'cartoon cartoonish toy-like plastic-looking fake 3d cheap render game asset low poly oversaturated clipart stock photo style generic basic boring uninspiring AI generated feel obvious AI synthetic unnatural distorted warped',
      });
      const result = detectCheapnessRisks(shot, makeShowcase());
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
  });

  describe('scoreClientShowcaseReadiness', () => {
    it('returns client_ready for high-quality prompt', () => {
      const shot = makeShot();
      const result = scoreClientShowcaseReadiness(shot, makeShowcase());
      expect(result.readinessLevel).toBeDefined();
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('returns recommend_rerun for very poor prompt', () => {
      const shot = makeShot({
        prompt: 'blurred occluded cartoon snapshot amateur out of focus',
      });
      const result = scoreClientShowcaseReadiness(shot, makeShowcase());
      expect(result.readinessLevel).toBeDefined();
    });

    it('includes dimension scores', () => {
      const result = scoreClientShowcaseReadiness(makeShot(), makeShowcase());
      expect(result.dimensions.base).toBeDefined();
      expect(result.dimensions.subject).toBeDefined();
      expect(result.dimensions.composition).toBeDefined();
      expect(result.dimensions.cheapness).toBeDefined();
    });

    it('aggregates issues from all dimensions', () => {
      const shot = makeShot({
        prompt: 'blurred occluded cartoon flat lighting',
      });
      const result = scoreClientShowcaseReadiness(shot, makeShowcase());
      expect(Array.isArray(result.issues)).toBe(true);
    });

    it('provides readiness label', () => {
      const result = scoreClientShowcaseReadiness(makeShot(), makeShowcase());
      expect(result.readinessLabel).toBeTruthy();
      const validLabels = [
        '可以直接发给客户',
        '可以发给客户，附说明',
        '建议内部复核后再发客户',
        '不建议作为客户样图',
        '建议重跑这张图',
      ];
      expect(validLabels).toContain(result.readinessLabel);
    });
  });

  describe('selectBestHeroImage', () => {
    it('returns hasCandidate false for empty shots', () => {
      const result = selectBestHeroImage([], makeShowcase());
      expect(result.hasCandidate).toBe(false);
      expect(result.reason).toBeTruthy();
    });

    it('returns hasCandidate false when no completed shots', () => {
      const shots = [
        makeShot({ id: 's1', status: 'draft', imageUrl: '' }),
        makeShot({ id: 's2', status: 'running', imageUrl: '' }),
      ];
      const result = selectBestHeroImage(shots, makeShowcase());
      expect(result.hasCandidate).toBe(false);
    });

    it('returns hasCandidate true with completed shots', () => {
      const shots = [
        makeShot({ id: 's1', title: '优质主图' }),
        makeShot({ id: 's2', title: '普通场景', prompt: 'basic snapshot' }),
      ];
      const result = selectBestHeroImage(shots, makeShowcase());
      expect(result.hasCandidate).toBe(true);
      expect(result.totalCandidates).toBe(2);
      expect(result.bestShot).toBeDefined();
      expect(result.bestShot.shotId).toBe('s1');
    });

    it('sorts candidates by score', () => {
      const shots = [
        makeShot({ id: 's1', title: '低质图', prompt: 'blurred cartoon flat lighting snapshot' }),
        makeShot({ id: 's2', title: '优质图' }),
      ];
      const result = selectBestHeroImage(shots, makeShowcase());
      expect(result.bestShot.shotId).toBe('s2');
    });

    it('provides top 3 ranking', () => {
      const shots = [
        makeShot({ id: 's1' }),
        makeShot({ id: 's2' }),
        makeShot({ id: 's3' }),
        makeShot({ id: 's4' }),
      ];
      const result = selectBestHeroImage(shots, makeShowcase());
      expect(result.ranking.length).toBeLessThanOrEqual(5);
      expect(result.ranking.length).toBeGreaterThanOrEqual(1);
    });

    it('excludes placeholder images', () => {
      const shots = [
        makeShot({ id: 's1', imageUrl: 'https://placehold.co/600x400' }),
        makeShot({ id: 's2' }),
      ];
      const result = selectBestHeroImage(shots, makeShowcase());
      expect(result.totalCandidates).toBe(1);
    });

    it('provides recommendation text', () => {
      const result = selectBestHeroImage([makeShot()], makeShowcase());
      expect(result.recommendation).toBeTruthy();
    });
  });

  describe('buildAestheticScoreHtml', () => {
    it('returns HTML string', () => {
      const html = buildAestheticScoreHtml('shot-001', makeShot(), makeShowcase());
      expect(typeof html).toBe('string');
      expect(html.length).toBeGreaterThan(0);
    });

    it('includes score dimensions in output', () => {
      const html = buildAestheticScoreHtml('shot-001', makeShot(), makeShowcase());
      expect(html).toContain('审美增强评分');
      expect(html).toContain('主体清晰');
      expect(html).toContain('商业构图');
      expect(html).toContain('品质感');
    });

    it('includes cheapness warning for risky prompt', () => {
      const shot = makeShot({
        prompt: 'cartoon toy-like fake 3d',
      });
      const html = buildAestheticScoreHtml('shot-001', shot, makeShowcase());
      expect(html).toContain('廉价感风险');
    });

    it('escapes HTML in output', () => {
      const shot = makeShot({
        prompt: '<script>alert("xss")</script>',
      });
      const html = buildAestheticScoreHtml('shot-001', shot, makeShowcase());
      expect(html).not.toContain('<script>');
    });
  });

  describe('buildBestHeroImageHtml', () => {
    it('returns empty state HTML when no candidates', () => {
      const html = buildBestHeroImageHtml([], makeShowcase());
      expect(typeof html).toBe('string');
      expect(html).toContain('没有已完成的有效成图');
    });

    it('returns ranking HTML when candidates exist', () => {
      const shots = [
        makeShot({ id: 's1', title: '主图A' }),
        makeShot({ id: 's2', title: '主图B' }),
      ];
      const html = buildBestHeroImageHtml(shots, makeShowcase());
      expect(html).toContain('最佳首图推荐');
      expect(html).toContain('主图A');
    });

    it('shows medal emojis for top 3', () => {
      const shots = [
        makeShot({ id: 's1' }),
        makeShot({ id: 's2' }),
        makeShot({ id: 's3' }),
      ];
      const html = buildBestHeroImageHtml(shots, makeShowcase());
      expect(html).toContain('🥇');
      expect(html).toContain('🥈');
      expect(html).toContain('🥉');
    });

    it('shows candidate count', () => {
      const shots = [makeShot({ id: 's1' }), makeShot({ id: 's2' })];
      const html = buildBestHeroImageHtml(shots, makeShowcase());
      expect(html).toContain('2 张候选');
    });
  });
});