import { describe, expect, it } from 'vitest';
import {
  markShowcaseAsPortfolioCase,
  setShowcasePortfolioCase,
  isShowcasePortfolioCase,
  getPortfolioCases,
  filterPortfolioCases,
  getPortfolioFilterOptions,
  buildPortfolioCaseGalleryHtml,
  buildPortfolioCaseExportHtml,
  buildPortfolioCaseSnapshot,
  renderPortfolioCaseSnapshotCanvas,
  renderPortfolioCaseSnapshotMarkdown,
} from '../js/product/ProductPortfolioCase.js';

function makeShowcase(overrides = {}) {
  return {
    id: 'sc-001',
    productName: '测试商品',
    category: '护肤品',
    categoryTemplateId: 'skincare',
    platformId: 'xiaohongshu',
    sellingPoints: '高保湿, 修护屏障, 清爽不黏腻',
    serviceTitle: 'AI护肤品商品图定制',
    serviceSubtitle: '主图、种草图一站式出图',
    serviceDeliverables: '白底主图, 小红书种草图, 海报',
    imageModel: 'imge-2',
    shots: [
      {
        id: 'shot-a', title: '白底主图', status: 'completed',
        imageUrl: 'https://example.com/img1.png',
        prompt: 'test prompt skincare', typeId: 'marketplace_main',
        visualStylePresetId: 'commercial_photo_clean',
      },
      {
        id: 'shot-b', title: '海报', status: 'completed',
        imageUrl: 'https://example.com/img2.png',
        prompt: 'test prompt poster', typeId: 'poster_vertical',
        visualStylePresetId: 'cinematic_shadow',
      },
    ],
    updatedAt: Date.now(),
    ...overrides,
  };
}

function makeProject(overrides = {}) {
  return {
    id: 'proj-001',
    showcase: makeShowcase(overrides),
  };
}

describe('ProductPortfolioCase', () => {
  describe('markShowcaseAsPortfolioCase', () => {
    it('marks an unmarked showcase', () => {
      const sc = makeShowcase();
      const result = markShowcaseAsPortfolioCase(sc);
      expect(result.marked).toBe(true);
      expect(result.wasAlreadyMarked).toBe(false);
      expect(sc.portfolioCaseMarked).toBe(true);
      expect(typeof sc.portfolioCaseMarkedAt).toBe('number');
    });

    it('unmarks an already marked showcase', () => {
      const sc = makeShowcase({ portfolioCaseMarked: true, portfolioCaseMarkedAt: Date.now() });
      const result = markShowcaseAsPortfolioCase(sc);
      expect(result.marked).toBe(false);
      expect(result.wasAlreadyMarked).toBe(true);
      expect(sc.portfolioCaseMarked).toBe(false);
      expect(sc.portfolioCaseMarkedAt).toBeUndefined();
    });

    it('returns error for null/undefined', () => {
      expect(markShowcaseAsPortfolioCase(null).marked).toBe(false);
      expect(markShowcaseAsPortfolioCase(undefined).marked).toBe(false);
    });
  });

  describe('setShowcasePortfolioCase', () => {
    it('sets a showcase to the requested marked state idempotently', () => {
      const sc = makeShowcase({ portfolioCaseMarked: true, portfolioCaseMarkedAt: 123 });
      const result = setShowcasePortfolioCase(sc, true);
      expect(result.marked).toBe(true);
      expect(result.wasAlreadyMarked).toBe(true);
      expect(sc.portfolioCaseMarkedAt).toBe(123);

      const off = setShowcasePortfolioCase(sc, false);
      expect(off.marked).toBe(false);
      expect(off.wasAlreadyMarked).toBe(true);
      expect(sc.portfolioCaseMarkedAt).toBeUndefined();
    });
  });

  describe('isShowcasePortfolioCase', () => {
    it('detects marked showcase', () => {
      expect(isShowcasePortfolioCase(makeShowcase({ portfolioCaseMarked: true }))).toBe(true);
    });

    it('detects unmarked showcase', () => {
      expect(isShowcasePortfolioCase(makeShowcase())).toBe(false);
    });

    it('handles null', () => {
      expect(isShowcasePortfolioCase(null)).toBe(false);
    });
  });

  describe('getPortfolioCases', () => {
    it('returns empty for no marked cases', () => {
      const result = getPortfolioCases([makeProject()]);
      expect(result).toHaveLength(0);
    });

    it('returns marked cases', () => {
      const result = getPortfolioCases([
        makeProject({ portfolioCaseMarked: true, portfolioCaseMarkedAt: Date.now() }),
      ]);
      expect(result).toHaveLength(1);
      expect(result[0].productName).toBe('测试商品');
      expect(result[0].category).toBe('护肤品');
      expect(result[0].totalShots).toBe(2);
    });

    it('includes cover image from best shot', () => {
      const result = getPortfolioCases([
        makeProject({ portfolioCaseMarked: true, portfolioCaseMarkedAt: Date.now() }),
      ]);
      expect(result[0].coverImageUrl).toBeTruthy();
      expect(result[0].coverPrompt).toBeTruthy();
    });
  });

  describe('filterPortfolioCases', () => {
    const cases = getPortfolioCases([
      makeProject({ portfolioCaseMarked: true, portfolioCaseMarkedAt: Date.now() }),
    ]);
    if (!cases.length) return;

    it('filters by category', () => {
      const filtered = filterPortfolioCases(cases, { category: '护肤品' });
      expect(filtered).toHaveLength(1);
    });

    it('returns empty for non-matching category', () => {
      const filtered = filterPortfolioCases(cases, { category: '数码电子' });
      expect(filtered).toHaveLength(0);
    });

    it('filters by search keyword', () => {
      const filtered = filterPortfolioCases(cases, { search: '修护' });
      expect(filtered).toHaveLength(1);
    });

    it('returns empty for non-matching search', () => {
      const filtered = filterPortfolioCases(cases, { search: 'zzz_not_exist' });
      expect(filtered).toHaveLength(0);
    });
  });

  describe('getPortfolioFilterOptions', () => {
    it('returns filter options for cases', () => {
      const sc = makeShowcase({ portfolioCaseMarked: true });
      const cases = getPortfolioCases([{ id: 'p1', showcase: sc }]);
      if (!cases.length) return;
      const options = getPortfolioFilterOptions(cases);
      expect(options.categories).toBeTruthy();
      expect(options.styles).toBeTruthy();
      expect(options.purposes).toBeTruthy();
    });
  });

  describe('buildPortfolioCaseGalleryHtml', () => {
    it('returns empty state HTML when no cases', () => {
      const html = buildPortfolioCaseGalleryHtml([]);
      expect(html).toContain('还没有标记任何案例');
    });

    it('returns gallery HTML with cases', () => {
      const sc = makeShowcase({ portfolioCaseMarked: true, portfolioCaseMarkedAt: Date.now() });
      const cases = getPortfolioCases([{ id: 'p1', showcase: sc }]);
      if (!cases.length) return;
      const html = buildPortfolioCaseGalleryHtml(cases);
      expect(html).toContain('精选案例主页');
      expect(html).toContain('测试商品');
      expect(html).toContain('portfolio-case-id');
      expect(html).toContain('btnPortfolioExportSnapshotPack');
      expect(html).toContain('btnPortfolioDownloadSnapshotPng');
    });

    it('applies category, purpose, style and search filters before rendering cards', () => {
      const skincare = getPortfolioCases([{ id: 'p1', showcase: makeShowcase({ portfolioCaseMarked: true, portfolioCaseMarkedAt: 200 }) }])[0];
      const electronics = getPortfolioCases([{
        id: 'p2',
        showcase: makeShowcase({
          id: 'sc-002',
          productName: '测试耳机',
          category: '数码电子',
          categoryTemplateId: 'electronics',
          sellingPoints: '降噪, 续航',
          portfolioCaseMarked: true,
          portfolioCaseMarkedAt: 100,
        }),
      }])[0];
      const html = buildPortfolioCaseGalleryHtml([skincare, electronics], {
        category: '护肤品',
        purpose: '高保湿',
        search: '测试商品',
      });
      expect(html).toContain('测试商品');
      expect(html).not.toContain('测试耳机');
      expect(html).toContain('当前显示 1/2 个案例');
    });
  });

  describe('buildPortfolioCaseExportHtml', () => {
    it('generates standalone HTML page', () => {
      const html = buildPortfolioCaseExportHtml([]);
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('我的商品图案例作品集');
    });

    it('includes case data', () => {
      const sc = makeShowcase({ portfolioCaseMarked: true, portfolioCaseMarkedAt: Date.now() });
      const cases = getPortfolioCases([{ id: 'p1', showcase: sc }]);
      if (!cases.length) return;
      const html = buildPortfolioCaseExportHtml(cases);
      expect(html).toContain('测试商品');
      expect(html).toContain('高保湿');
    });
  });

  describe('case snapshot export', () => {
    it('builds a reusable snapshot model for a marked case', () => {
      const sc = makeShowcase({ portfolioCaseMarked: true, portfolioCaseMarkedAt: Date.now() });
      const [caseItem] = getPortfolioCases([{ id: 'p1', showcase: sc }]);
      const snapshot = buildPortfolioCaseSnapshot(caseItem);

      expect(snapshot.productName).toBe('测试商品');
      expect(snapshot.sellingPoints).toEqual(expect.arrayContaining(['高保湿', '修护屏障']));
      expect(snapshot.deliverables).toEqual(expect.arrayContaining(['白底主图', '小红书种草图']));
      expect(snapshot.stats.map(item => item.label)).toEqual(expect.arrayContaining(['成图数', '质量分', '模型', '状态']));
      expect(snapshot.markdownFileName).toContain('案例截图说明.md');
      expect(snapshot.imageFileName).toContain('案例首图.png');
    });

    it('renders snapshot markdown without leaking internal scripts', () => {
      const sc = makeShowcase({ portfolioCaseMarked: true, portfolioCaseMarkedAt: Date.now() });
      const [caseItem] = getPortfolioCases([{ id: 'p1', showcase: sc }]);
      const markdown = renderPortfolioCaseSnapshotMarkdown(caseItem);

      expect(markdown).toContain('# 测试商品｜案例截图说明');
      expect(markdown).toContain('## 卖点');
      expect(markdown).toContain('高保湿');
      expect(markdown).not.toMatch(/api[_-]?key|Bearer|sk-/i);
    });

    it('renders snapshot canvas with fixed poster dimensions', () => {
      const sc = makeShowcase({ portfolioCaseMarked: true, portfolioCaseMarkedAt: Date.now() });
      const [caseItem] = getPortfolioCases([{ id: 'p1', showcase: sc }]);
      const canvas = renderPortfolioCaseSnapshotCanvas(caseItem);

      expect(canvas.width).toBe(1080);
      expect(canvas.height).toBe(1350);
    });
  });
});
