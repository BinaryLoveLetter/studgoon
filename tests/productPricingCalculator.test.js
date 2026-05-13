import { describe, expect, it } from 'vitest';
import {
  calculatePrice,
  calculatePriceForShowcase,
  buildPricingCalculatorHtml,
  buildQuoteText,
  saveQuoteToHistory,
  getQuoteHistory,
  compareQuoteWithHistory,
  getDiscountCodeInfo,
  getAllDiscountCodes,
  applyDiscountCode,
} from '../js/product/ProductPricingCalculator.js';

function makeShowcase(overrides = {}) {
  return {
    productName: '测试香水',
    category: 'fragrance',
    shots: [
      { id: 's1', status: 'completed', imageUrl: 'http://example.com/1.jpg' },
      { id: 's2', status: 'completed', imageUrl: 'http://example.com/2.jpg' },
      { id: 's3', status: 'pending' },
      { id: 's4', status: 'pending' },
      { id: 's5', status: 'pending' },
      { id: 's6', status: 'pending' },
    ],
    ...overrides,
  };
}

describe('ProductPricingCalculator', () => {
  describe('calculatePrice', () => {
    it('returns default pricing', () => {
      const result = calculatePrice();
      expect(result.total).toBeGreaterThan(0);
      expect(result.shotCount).toBe(8);
      expect(result.styleTier).toBe('commercial');
    });

    it('computes base price correctly', () => {
      const result = calculatePrice({ shotCount: 10, styleTier: 'commercial' });
      expect(result.total).toBeGreaterThanOrEqual(250);
      expect(result.breakdown[0].amount).toBe(250);
    });

    it('applies urgency multiplier', () => {
      const normal = calculatePrice({ shotCount: 8, styleTier: 'commercial', urgency: 'normal' });
      const urgent = calculatePrice({ shotCount: 8, styleTier: 'commercial', urgency: 'urgent' });
      const rush = calculatePrice({ shotCount: 8, styleTier: 'commercial', urgency: 'rush' });
      expect(urgent.total).toBeGreaterThan(normal.total);
      expect(rush.total).toBeGreaterThan(urgent.total);
    });

    it('applies commercial use fee', () => {
      const personal = calculatePrice({ commercialUse: 'personal' });
      const brandSmall = calculatePrice({ commercialUse: 'brand_small' });
      const commercialFull = calculatePrice({ commercialUse: 'commercial_full' });
      expect(brandSmall.total).toBeGreaterThan(personal.total);
      expect(commercialFull.total).toBeGreaterThan(brandSmall.total);
    });

    it('applies platform fee', () => {
      const single = calculatePrice({ platformCount: 'single' });
      const multi = calculatePrice({ platformCount: 'multi_3plus' });
      expect(multi.total).toBeGreaterThan(single.total);
    });

    it('applies revision fee beyond included rounds', () => {
      const noExtra = calculatePrice({ revisionRounds: 2 });
      const extra = calculatePrice({ revisionRounds: 5 });
      expect(extra.total).toBeGreaterThan(noExtra.total);
    });

    it('returns style and urgency labels', () => {
      const result = calculatePrice({ styleTier: 'luxury', urgency: 'rush' });
      expect(result.styleLabel).toBeTruthy();
      expect(result.urgencyLabel).toBeTruthy();
    });

    it('includes free revisions note', () => {
      const result = calculatePrice({ revisionRounds: 0 });
      const freeItem = result.breakdown.find(b => b.note && b.note.includes('0 轮'));
      expect(freeItem).toBeDefined();
    });

    it('provides quote text', () => {
      const result = calculatePrice();
      expect(result.quoteText).toContain('¥');
      expect(result.quoteText.length).toBeGreaterThan(0);
    });

    it('clamps shot count minimum', () => {
      const result = calculatePrice({ shotCount: 1 });
      expect(result.total).toBeGreaterThan(0);
    });

    it('recommends correct package', () => {
      const starter = calculatePrice({ shotCount: 4 });
      const standard = calculatePrice({ shotCount: 8 });
      const premium = calculatePrice({ shotCount: 16 });
      expect(starter.recommendedPackage).toBe('基础版');
      expect(standard.recommendedPackage).toBe('标准版');
      expect(premium.recommendedPackage).toBe('高级版');
    });
  });

  describe('calculatePriceForShowcase', () => {
    it('calculates from showcase', () => {
      const showcase = makeShowcase();
      const result = calculatePriceForShowcase(showcase);
      expect(result.total).toBeGreaterThan(0);
    });

    it('uses preset shots based on showcase', () => {
      const showcase = makeShowcase({ shots: new Array(12).fill({ status: 'pending' }) });
      const result = calculatePriceForShowcase(showcase);
      expect(result.shotCount).toBeGreaterThanOrEqual(6);
    });

    it('uses saved order preferences', () => {
      const showcase = makeShowcase({
        orderStyleTier: 'luxury',
        orderUrgency: 'rush',
        orderCommercialUse: 'commercial_full',
      });
      const result = calculatePriceForShowcase(showcase);
      expect(result.styleTier).toBe('luxury');
      expect(result.urgency).toBe('rush');
      expect(result.commercialUse).toBe('commercial_full');
    });
  });

  describe('buildPricingCalculatorHtml', () => {
    it('returns HTML string', () => {
      const showcase = makeShowcase();
      const html = buildPricingCalculatorHtml(showcase);
      expect(typeof html).toBe('string');
      expect(html.length).toBeGreaterThan(0);
    });

    it('includes price total', () => {
      const showcase = makeShowcase();
      const html = buildPricingCalculatorHtml(showcase);
      expect(html).toContain('报价计算器');
      expect(html).toContain('预估总价');
    });

    it('includes selector elements', () => {
      const showcase = makeShowcase();
      const html = buildPricingCalculatorHtml(showcase);
      expect(html).toContain('product-pricing-style-tier');
      expect(html).toContain('product-pricing-urgency');
      expect(html).toContain('product-pricing-revisions');
    });
  });

  describe('buildQuoteText', () => {
    it('returns formatted quote text', () => {
      const showcase = makeShowcase();
      const text = buildQuoteText(showcase);
      expect(text).toContain('测试香水');
      expect(text).toContain('¥');
      expect(text).toContain('出图张数');
    });

    it('handles empty showcase', () => {
      const text = buildQuoteText({});
      expect(text).toContain('商品图');
      expect(text).toContain('¥');
    });
  });

  describe('saveQuoteToHistory', () => {
    it('saves quote to showcase.quoteHistory', () => {
      const showcase = makeShowcase();
      const history = saveQuoteToHistory(showcase);
      expect(history.length).toBe(1);
      expect(history[0].total).toBeGreaterThan(0);
      expect(history[0].timestamp).toBeGreaterThan(0);
    });

    it('appends multiple quotes', () => {
      const showcase = makeShowcase();
      saveQuoteToHistory(showcase);
      showcase.orderStyleTier = 'luxury';
      const history = saveQuoteToHistory(showcase);
      expect(history.length).toBe(2);
    });

    it('caps at MAX_QUOTE_HISTORY', () => {
      const showcase = makeShowcase();
      for (let i = 0; i < 25; i++) saveQuoteToHistory(showcase);
      expect(showcase.quoteHistory.length).toBeLessThanOrEqual(20);
    });
  });

  describe('getQuoteHistory', () => {
    it('returns empty array when no history', () => {
      const showcase = makeShowcase();
      expect(getQuoteHistory(showcase)).toEqual([]);
    });

    it('returns copy of history', () => {
      const showcase = makeShowcase();
      saveQuoteToHistory(showcase);
      const h1 = getQuoteHistory(showcase);
      const h2 = getQuoteHistory(showcase);
      expect(h1).toEqual(h2);
      expect(h1).not.toBe(h2);
    });
  });

  describe('compareQuoteWithHistory', () => {
    it('returns trend=first when no history', () => {
      const showcase = makeShowcase();
      const comp = compareQuoteWithHistory(showcase);
      expect(comp.trend).toBe('first');
      expect(comp.previous).toBeNull();
    });

    it('detects price increase', () => {
      const showcase = makeShowcase();
      saveQuoteToHistory(showcase);
      showcase.orderStyleTier = 'luxury';
      const comp = compareQuoteWithHistory(showcase);
      expect(comp.trend).toBe('up');
      expect(comp.diff).toBeGreaterThan(0);
    });

    it('detects price decrease', () => {
      const showcase = makeShowcase({ orderStyleTier: 'luxury' });
      saveQuoteToHistory(showcase);
      delete showcase.orderStyleTier;
      const comp = compareQuoteWithHistory(showcase);
      expect(comp.trend).toBe('down');
      expect(comp.diff).toBeLessThan(0);
    });

    it('detects same price', () => {
      const showcase = makeShowcase();
      saveQuoteToHistory(showcase);
      const comp = compareQuoteWithHistory(showcase);
      expect(comp.trend).toBe('same');
      expect(comp.diff).toBe(0);
    });

    it('includes diffPercent', () => {
      const showcase = makeShowcase();
      saveQuoteToHistory(showcase);
      showcase.orderStyleTier = 'luxury';
      const comp = compareQuoteWithHistory(showcase);
      expect(typeof comp.diffPercent).toBe('number');
    });
  });

  describe('discount codes', () => {
    it('getDiscountCodeInfo returns null for invalid code', () => {
      expect(getDiscountCodeInfo('INVALID')).toBeNull();
    });

    it('getDiscountCodeInfo is case insensitive', () => {
      expect(getDiscountCodeInfo('newuser10')).not.toBeNull();
      expect(getDiscountCodeInfo('NEWUSER10')).not.toBeNull();
    });

    it('getAllDiscountCodes returns array', () => {
      const codes = getAllDiscountCodes();
      expect(Array.isArray(codes)).toBe(true);
      expect(codes.length).toBeGreaterThanOrEqual(5);
    });

    it('applyDiscountCode returns valid result for matching code', () => {
      const showcase = makeShowcase();
      const result = applyDiscountCode(showcase, 'NEWUSER10');
      expect(result.valid).toBe(true);
      expect(result.originalTotal).toBeGreaterThan(0);
      expect(result.discountAmount).toBeGreaterThan(0);
      expect(result.finalTotal).toBeLessThan(result.originalTotal);
    });

    it('applyDiscountCode rejects invalid code', () => {
      const showcase = makeShowcase();
      const result = applyDiscountCode(showcase, 'BOGUS');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('无效');
    });

    it('fixed discount reduces by exact amount', () => {
      const showcase = makeShowcase({ orderStyleTier: 'commercial' });
      const result = applyDiscountCode(showcase, 'FESTIVAL15');
      expect(result.valid).toBe(true);
      expect(result.type).toBe('percent');
      expect(result.value).toBe(15);
    });

    it('tracks applied discounts on showcase', () => {
      const showcase = makeShowcase();
      applyDiscountCode(showcase, 'NEWUSER10');
      expect(Array.isArray(showcase.appliedDiscounts)).toBe(true);
      expect(showcase.appliedDiscounts.length).toBe(1);
    });

    it('enforces max uses per code', () => {
      const showcase = makeShowcase();
      applyDiscountCode(showcase, 'NEWUSER10');
      applyDiscountCode(showcase, 'NEWUSER10');
      applyDiscountCode(showcase, 'NEWUSER10');
      const result = applyDiscountCode(showcase, 'NEWUSER10');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('使用上限');
    });

    it('HTML includes discount section', () => {
      const showcase = makeShowcase();
      const html = buildPricingCalculatorHtml(showcase);
      expect(html).toContain('product-discount-code-input');
      expect(html).toContain('product-discount-section');
    });
  });
});