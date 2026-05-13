import { describe, expect, it } from 'vitest';
import {
  renderClientFacingDeliveryMarkdown,
  renderInternalReviewMarkdown,
  buildDeliveryPackExports,
  buildProductDeliveryZipBlob,
  buildProductDeliveryZipPlan,
  createZipBlob,
} from '../js/product/ProductDeliveryPack.js';

function makeShowcase(overrides = {}) {
  return {
    productName: '测试香水',
    category: 'fragrance',
    sellingPoints: '持久留香, 高级感, 送礼首选',
    brandStyle: '高端奢华',
    audience: '都市白领女性',
    colorPalette: '白色, 银色',
    packageDetails: '30ml 玻璃瓶',
    samplePackId: 'skincare_client_demo',
    imageModel: 'imge-2',
    shots: [
      {
        id: 'shot-001',
        title: '白底主图',
        typeId: 'main_product',
        styleId: 'clean_commercial',
        visualStylePresetId: 'commercial_photo_clean',
        prompt: 'luxury perfume bottle centered on white background, sharp focus, studio lighting, premium, magazine quality, high resolution, photorealistic',
        neg: '',
        status: 'completed',
        imageUrl: 'https://example.com/perfume_main.jpg',
        size: '1024x1024',
      },
      {
        id: 'shot-002',
        title: '生活方式场景',
        typeId: 'lifestyle_scene',
        styleId: 'lifestyle_warm',
        visualStylePresetId: 'lifestyle_cozy',
        prompt: 'perfume bottle on marble nightstand with rose petals, soft morning light, lifestyle, aesthetic, instagram',
        neg: '',
        status: 'completed',
        imageUrl: 'https://example.com/perfume_lifestyle.jpg',
        size: '1024x1024',
      },
      {
        id: 'shot-003',
        title: '淘宝海报',
        typeId: 'poster_campaign',
        styleId: 'dramatic_poster',
        visualStylePresetId: 'advertising_bold',
        prompt: 'dramatic perfume ad, cinematic, golden lighting, luxury, poster',
        neg: '',
        status: 'running',
        imageUrl: '',
        size: '1024x1024',
      },
    ],
    ...overrides,
  };
}

describe('ProductDeliveryPack', () => {
  describe('renderClientFacingDeliveryMarkdown', () => {
    it('returns a markdown string', () => {
      const result = renderClientFacingDeliveryMarkdown(makeShowcase());
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('includes product name in output', () => {
      const result = renderClientFacingDeliveryMarkdown(makeShowcase());
      expect(result).toContain('测试香水');
    });

    it('includes client-facing headers', () => {
      const result = renderClientFacingDeliveryMarkdown(makeShowcase());
      expect(result).toContain('交付说明');
      expect(result).toContain('交付内容');
      expect(result).toContain('服务与报价');
    });

    it('includes folder structure', () => {
      const result = renderClientFacingDeliveryMarkdown(makeShowcase());
      expect(result).toContain('文件夹结构');
      expect(result).toContain('01_商品图成品');
      expect(result).toContain('02_交付说明');
      expect(result).not.toContain('03_内部复盘');
    });

    it('includes completed image count', () => {
      const result = renderClientFacingDeliveryMarkdown(makeShowcase({
        shots: [
          {
            id: 's1', title: '图1', typeId: 'main_product', styleId: 'clean_commercial',
            visualStylePresetId: 'commercial_photo_clean', prompt: 'test', neg: '',
            status: 'completed', imageUrl: 'https://example.com/1.jpg', size: '1024x1024',
          },
          {
            id: 's2', title: '图2', typeId: 'main_product', styleId: 'clean_commercial',
            visualStylePresetId: 'commercial_photo_clean', prompt: 'test', neg: '',
            status: 'completed', imageUrl: 'https://example.com/2.jpg', size: '1024x1024',
          },
        ],
      }));
      expect(result).toContain('2 张');
    });

    it('does not include internal technical terms', () => {
      const result = renderClientFacingDeliveryMarkdown(makeShowcase());
      expect(result).not.toContain('imge-2');
      expect(result).not.toContain('gpt_image');
      expect(result).not.toContain('成本');
      expect(result).not.toContain('API');
      expect(result).not.toContain('模型');
    });

    it('handles empty showcase gracefully', () => {
      const result = renderClientFacingDeliveryMarkdown({
        shots: [],
      });
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('renderInternalReviewMarkdown', () => {
    it('returns a markdown string', () => {
      const result = renderInternalReviewMarkdown(makeShowcase());
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    it('includes internal warning header', () => {
      const result = renderInternalReviewMarkdown(makeShowcase());
      expect(result).toContain('内部使用');
      expect(result).toContain('不适合发给客户');
    });

    it('includes model information', () => {
      const result = renderInternalReviewMarkdown(makeShowcase());
      expect(result).toContain('出图模型');
    });

    it('includes quality statistics', () => {
      const result = renderInternalReviewMarkdown(makeShowcase());
      expect(result).toContain('出图统计');
      expect(result).toContain('已完成');
    });

    it('includes client perspective section', () => {
      const result = renderInternalReviewMarkdown(makeShowcase());
      expect(result).toContain('客户视角评估');
    });

    it('includes rerun plan section', () => {
      const result = renderInternalReviewMarkdown(makeShowcase());
      expect(result).toContain('重跑计划');
    });

    it('includes final checklist section', () => {
      const result = renderInternalReviewMarkdown(makeShowcase());
      expect(result).toContain('最终检查清单');
    });

    it('handles empty showcase gracefully', () => {
      const result = renderInternalReviewMarkdown({
        shots: [],
      });
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('buildDeliveryPackExports', () => {
    it('returns structured export data', () => {
      const result = buildDeliveryPackExports(makeShowcase());
      expect(result.folderName).toBeTruthy();
      expect(result.productName).toBe('测试香水');
      expect(result.deliverableCount).toBeGreaterThanOrEqual(0);
    });

    it('includes client-facing export', () => {
      const result = buildDeliveryPackExports(makeShowcase());
      expect(result.exports.client).toBeDefined();
      expect(result.exports.client.content).toBeTruthy();
      expect(result.exports.client.content).toContain('交付说明');
    });

    it('includes internal review export', () => {
      const result = buildDeliveryPackExports(makeShowcase());
      expect(result.exports.internal).toBeDefined();
      expect(result.exports.internal.content).toBeTruthy();
      expect(result.exports.internal.content).toContain('内部使用');
    });

    it('includes manifest export as JSON', () => {
      const result = buildDeliveryPackExports(makeShowcase());
      expect(result.exports.manifest).toBeDefined();
      expect(() => JSON.parse(result.exports.manifest.content)).not.toThrow();
    });

    it('includes technical data export as JSON', () => {
      const result = buildDeliveryPackExports(makeShowcase());
      expect(result.exports.technicalData).toBeDefined();
      expect(() => JSON.parse(result.exports.technicalData.content)).not.toThrow();
    });

    it('includes image files list', () => {
      const result = buildDeliveryPackExports(makeShowcase());
      expect(Array.isArray(result.imageFiles)).toBe(true);
    });

    it('includes folder structure', () => {
      const result = buildDeliveryPackExports(makeShowcase());
      expect(Array.isArray(result.structure)).toBe(true);
      expect(Array.isArray(result.clientStructure)).toBe(true);
      expect(result.structure.length).toBeGreaterThan(0);
    });

    it('folder structure includes correct sections', () => {
      const result = buildDeliveryPackExports(makeShowcase());
      const paths = result.structure.map(s => s.path);
      const hasProductFolder = paths.some(p => p.includes('01_商品图成品'));
      const hasDeliveryFolder = paths.some(p => p.includes('02_交付说明'));
      const hasReviewFolder = paths.some(p => p.includes('03_内部复盘'));
      expect(hasProductFolder).toBe(true);
      expect(hasDeliveryFolder).toBe(true);
      expect(hasReviewFolder).toBe(true);
    });

    it('client structure excludes internal review folder', () => {
      const result = buildDeliveryPackExports(makeShowcase());
      const clientPaths = result.clientStructure.map(s => s.path).join('\n');
      expect(clientPaths).toContain('01_商品图成品');
      expect(clientPaths).toContain('02_交付说明');
      expect(clientPaths).not.toContain('03_内部复盘');
    });

    it('handles empty showcase gracefully', () => {
      const result = buildDeliveryPackExports({
        shots: [],
      });
      expect(result.deliverableCount).toBe(0);
      expect(result.exports.client).toBeDefined();
    });
  });

  describe('delivery ZIP packaging', () => {
    it('builds a ZIP packaging plan with documents and image entries', () => {
      const plan = buildProductDeliveryZipPlan(makeShowcase());

      expect(plan.zipFileName).toContain('.zip');
      expect(plan.folderName).toContain('交付包');
      expect(plan.files.some(file => file.path.includes('README_先看我.md'))).toBe(true);
      expect(plan.files.some(file => file.path.includes('交付说明_客户版.md'))).toBe(true);
      expect(plan.files.some(file => file.path.includes('内部复盘版.md'))).toBe(true);
      expect(plan.files.some(file => file.path.includes('图片下载清单.md'))).toBe(true);
      expect(plan.imageEntries).toHaveLength(2);
      expect(plan.summary.totalPlannedFiles).toBe(plan.files.length + plan.imageEntries.length);
    });

    it('creates a valid ZIP blob for text entries without extra dependencies', async () => {
      const blob = createZipBlob([
        { path: 'demo/hello.txt', data: new TextEncoder().encode('hello') },
      ], { date: new Date('2026-05-13T00:00:00Z') });
      const bytes = new Uint8Array(await blob.arrayBuffer());

      expect(blob.type).toBe('application/zip');
      expect(bytes[0]).toBe(0x50);
      expect(bytes[1]).toBe(0x4b);
      expect(bytes[2]).toBe(0x03);
      expect(bytes[3]).toBe(0x04);
    });

    it('builds a delivery ZIP blob and records unfetchable images instead of failing', async () => {
      const plan = buildProductDeliveryZipPlan(makeShowcase());
      const result = await buildProductDeliveryZipBlob(makeShowcase(), { plan });
      const bytes = new Uint8Array(await result.blob.arrayBuffer());

      expect(result.blob.type).toBe('application/zip');
      expect(bytes[0]).toBe(0x50);
      expect(result.plan.zipFileName).toContain('.zip');
      expect(result.skippedImages.length).toBe(plan.imageEntries.length);
      expect(result.entries.some(entry => entry.path.includes('未打包图片.md'))).toBe(true);
      expect(JSON.stringify(result.plan)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
    });

    it('writes fetchable data URL images into the ZIP entries', async () => {
      const showcase = makeShowcase({
        shots: [
          {
            id: 'shot-data-url',
            title: '可打包图片',
            typeId: 'main_product',
            styleId: 'clean_commercial',
            visualStylePresetId: 'commercial_photo_clean',
            prompt: 'test image',
            neg: '',
            status: 'completed',
            imageUrl: 'data:image/png;base64,aGVsbG8=',
            size: '1024x1024',
          },
        ],
      });
      const plan = buildProductDeliveryZipPlan(showcase);
      const result = await buildProductDeliveryZipBlob(showcase, { plan });

      expect(result.skippedImages).toHaveLength(0);
      expect(result.entries.some(entry =>
        entry.path === plan.imageEntries[0].path && entry.data instanceof Uint8Array && entry.data.length > 0
      )).toBe(true);
      expect(result.entries.some(entry => entry.path.includes('未打包图片.md'))).toBe(false);
    });
  });
});
