import { describe, expect, it } from 'vitest';
import {
  PROMO_HERO_IDENTITIES,
  PROMO_HERO_STYLES,
  buildPromoHeroConfig,
  getPromoHeroIdentity,
  getPromoHeroStyle,
  renderPromoHeroToCanvas,
} from '../js/product/ProductPromoHero.js';

describe('ProductPromoHero', () => {
  describe('Data definitions', () => {
    it('has 5 identity options', () => {
      expect(PROMO_HERO_IDENTITIES).toHaveLength(5);
      const ids = PROMO_HERO_IDENTITIES.map(i => i.id);
      expect(ids).toContain('product_service');
      expect(ids).toContain('taobao_main');
      expect(ids).toContain('xiaohongshu_cover');
      expect(ids).toContain('poster_design');
      expect(ids).toContain('ai_outsource');
    });

    it('has 5 visual style options', () => {
      expect(PROMO_HERO_STYLES).toHaveLength(5);
      const ids = PROMO_HERO_STYLES.map(s => s.id);
      expect(ids).toContain('clean_business');
      expect(ids).toContain('xianyu_freelancer');
      expect(ids).toContain('taobao_service');
      expect(ids).toContain('xhs_planting');
      expect(ids).toContain('design_studio');
    });

    it('each identity has required fields', () => {
      for (const identity of PROMO_HERO_IDENTITIES) {
        expect(identity.id).toBeTruthy();
        expect(identity.name).toBeTruthy();
        expect(identity.defaultTitle).toBeTruthy();
        expect(identity.defaultSubtitle).toBeTruthy();
        expect(identity.deliverableHint).toBeTruthy();
        expect(identity.processHint).toBeTruthy();
        expect(identity.cta).toBeTruthy();
      }
    });

    it('each style has color scheme fields', () => {
      for (const style of PROMO_HERO_STYLES) {
        expect(style.background).toBeTruthy();
        expect(style.accent).toBeTruthy();
        expect(style.gradient).toHaveLength(3);
      }
    });
  });

  describe('getPromoHeroIdentity', () => {
    it('returns matching identity', () => {
      expect(getPromoHeroIdentity('taobao_main').name).toBe('淘宝主图');
    });

    it('falls back to first for unknown id', () => {
      expect(getPromoHeroIdentity('nonexistent').id).toBe('product_service');
    });
  });

  describe('getPromoHeroStyle', () => {
    it('returns matching style', () => {
      expect(getPromoHeroStyle('xhs_planting').name).toBe('小红书种草');
    });

    it('falls back to first for unknown id', () => {
      expect(getPromoHeroStyle('nonexistent').id).toBe('clean_business');
    });
  });

  describe('buildPromoHeroConfig', () => {
    it('builds config with default texts for each identity', () => {
      for (const identity of PROMO_HERO_IDENTITIES) {
        const config = buildPromoHeroConfig(identity.id, 'clean_business', {});
        expect(config.title).toBe(identity.defaultTitle);
        expect(config.subtitle).toBe(identity.defaultSubtitle);
        expect(config.deliverables.length).toBeGreaterThan(0);
        expect(config.process).toHaveLength(4);
        expect(config.cta).toBeTruthy();
        expect(config.style.id).toBe('clean_business');
      }
    });

    it('uses custom title and subtitle from showcase', () => {
      const showcase = {
        serviceTitle: '我的定制服务',
        serviceSubtitle: '高品质商品图快速交付',
        category: '护肤品',
        productName: '精华液',
      };
      const config = buildPromoHeroConfig('product_service', 'clean_business', showcase);
      expect(config.title).toBe('我的定制服务');
      expect(config.subtitle).toBe('高品质商品图快速交付');
      expect(config.productLine).toBe('护肤品 · 精华液');
    });

    it('handles empty showcase gracefully', () => {
      const config = buildPromoHeroConfig('ai_outsource', 'design_studio', {});
      expect(config.title).toBe('AI 图像生成代做');
      expect(config.productLine).toBe('全品类商品图');
      expect(config.backgroundImageUrl).toBe('');
    });

    it('includes background image URL from showcase shots', () => {
      const showcase = {
        shots: [
          { id: 'a', imageUrl: 'https://example.com/test.png', status: 'completed' },
        ],
      };
      const config = buildPromoHeroConfig('product_service', 'clean_business', showcase);
      expect(config.backgroundImageUrl).toBe('https://example.com/test.png');
    });

    it('ignores placeholder images and falls back to reference image', () => {
      const showcase = {
        referenceImageUrl: 'data:image/png;base64,abc',
        shots: [
          { id: 'a', imageUrl: 'https://placehold.co/512x512', status: 'completed' },
        ],
      };
      const config = buildPromoHeroConfig('product_service', 'clean_business', showcase);
      expect(config.backgroundImageUrl).toBe('data:image/png;base64,abc');
    });
  });

  describe('renderPromoHeroToCanvas', () => {
    it('returns a canvas element with correct dimensions', () => {
      const config = buildPromoHeroConfig('product_service', 'clean_business', {});
      const canvas = renderPromoHeroToCanvas(config, {});
      expect(canvas.tagName).toBe('CANVAS');
      expect(canvas.width).toBe(1200);
      expect(canvas.height).toBe(630);
    });

    it('renders all 25 identity × style combinations without error', () => {
      for (const identity of PROMO_HERO_IDENTITIES) {
        for (const style of PROMO_HERO_STYLES) {
          const config = buildPromoHeroConfig(identity.id, style.id, {});
          const canvas = renderPromoHeroToCanvas(config, {});
          expect(canvas.width).toBe(1200);
          expect(canvas.height).toBe(630);
        }
      }
    }, 15000);
  });
});
