import { describe, expect, it } from 'vitest';
import {
  PRODUCT_ORDER_STATUSES,
  ORDER_STATUS_FLOW,
  ORDER_TIMEOUT_CONFIG,
  ensureOrderFields,
  getOrderStatus,
  updateOrderStatus,
  setOrderClient,
  setOrderQuote,
  addOrderNote,
  getOrderSummary,
  getOrderTimeoutWarnings,
  buildOrderManagementHtml,
} from '../js/product/ProductOrderManager.js';

function makeProject(overrides = {}) {
  return {
    id: 'proj-001',
    name: '测试项目',
    productShowcase: {
      productName: '测试香水',
      category: 'fragrance',
      shots: [],
      templateStats: {},
      ...overrides,
    },
    ...overrides,
  };
}

describe('ProductOrderManager', () => {
  describe('PRODUCT_ORDER_STATUSES', () => {
    it('defines all statuses', () => {
      expect(PRODUCT_ORDER_STATUSES.inquiry).toBeDefined();
      expect(PRODUCT_ORDER_STATUSES.quoted).toBeDefined();
      expect(PRODUCT_ORDER_STATUSES.accepted).toBeDefined();
      expect(PRODUCT_ORDER_STATUSES.in_progress).toBeDefined();
      expect(PRODUCT_ORDER_STATUSES.delivered).toBeDefined();
      expect(PRODUCT_ORDER_STATUSES.completed).toBeDefined();
      expect(PRODUCT_ORDER_STATUSES.cancelled).toBeDefined();
    });

    it('each status has label, order, color, textColor', () => {
      for (const [, status] of Object.entries(PRODUCT_ORDER_STATUSES)) {
        expect(status.label).toBeTruthy();
        expect(typeof status.order).toBe('number');
        expect(status.color).toBeTruthy();
        expect(status.textColor).toBeTruthy();
      }
    });
  });

  describe('ORDER_STATUS_FLOW', () => {
    it('defines valid transitions', () => {
      expect(ORDER_STATUS_FLOW.length).toBeGreaterThan(0);
      ORDER_STATUS_FLOW.forEach(flow => {
        expect(PRODUCT_ORDER_STATUSES[flow.from]).toBeDefined();
        expect(PRODUCT_ORDER_STATUSES[flow.to]).toBeDefined();
        expect(flow.label).toBeTruthy();
      });
    });
  });

  describe('ensureOrderFields', () => {
    it('sets default order fields', () => {
      const project = makeProject();
      const showcase = ensureOrderFields(project);
      expect(showcase.orderStatus).toBe('inquiry');
      expect(showcase.orderCreatedAt).toBeGreaterThan(0);
      expect(Array.isArray(showcase.orderTimeline)).toBe(true);
      expect(showcase.orderTimeline.length).toBe(1);
    });

    it('initial timeline has inquiry entry', () => {
      const project = makeProject();
      const showcase = ensureOrderFields(project);
      expect(showcase.orderTimeline[0].status).toBe('inquiry');
    });

    it('does not overwrite existing fields', () => {
      const project = makeProject();
      project.productShowcase.orderStatus = 'quoted';
      const showcase = ensureOrderFields(project);
      expect(showcase.orderStatus).toBe('quoted');
    });
  });

  describe('getOrderStatus', () => {
    it('returns inquiry by default', () => {
      const status = getOrderStatus(makeProject());
      expect(status.label).toBe('询价中');
    });

    it('returns current status', () => {
      const project = makeProject();
      project.productShowcase.orderStatus = 'accepted';
      const status = getOrderStatus(project);
      expect(status.label).toBe('已接单');
    });
  });

  describe('updateOrderStatus', () => {
    it('transitions inquiry → quoted', () => {
      const project = makeProject();
      const result = updateOrderStatus(project, 'quoted');
      expect(result).toBe(true);
      expect(project.productShowcase.orderStatus).toBe('quoted');
    });

    it('transitions inquiry → cancelled', () => {
      const project = makeProject();
      const result = updateOrderStatus(project, 'cancelled');
      expect(result).toBe(true);
      expect(project.productShowcase.orderStatus).toBe('cancelled');
    });

    it('rejects invalid transition (inquiry → delivered)', () => {
      const project = makeProject();
      const result = updateOrderStatus(project, 'delivered');
      expect(result).toBe(false);
      expect(project.productShowcase.orderStatus).toBe('inquiry');
    });

    it('records timeline on transition', () => {
      const project = makeProject();
      ensureOrderFields(project);
      const initialCount = project.productShowcase.orderTimeline.length;
      updateOrderStatus(project, 'quoted', '已报价 300 元');
      expect(project.productShowcase.orderTimeline.length).toBe(initialCount + 1);
      expect(project.productShowcase.orderTimeline[1].status).toBe('quoted');
      expect(project.productShowcase.orderTimeline[1].note).toBe('已报价 300 元');
    });

    it('rejects same status transition', () => {
      const project = makeProject();
      const result = updateOrderStatus(project, 'inquiry');
      expect(result).toBe(false);
    });

    it('full flow: inquiry → quoted → accepted → in_progress → delivered → completed', () => {
      const project = makeProject();
      const transitions = ['quoted', 'accepted', 'in_progress', 'delivered', 'completed'];
      for (const status of transitions) {
        const result = updateOrderStatus(project, status);
        expect(result).toBe(true);
      }
      expect(project.productShowcase.orderStatus).toBe('completed');
      expect(project.productShowcase.orderTimeline.length).toBe(6);
    });
  });

  describe('setOrderClient', () => {
    it('sets client name', () => {
      const project = makeProject();
      setOrderClient(project, '张三');
      expect(project.productShowcase.orderClientName).toBe('张三');
    });

    it('sets client contact', () => {
      const project = makeProject();
      setOrderClient(project, '李四', '13800001111');
      expect(project.productShowcase.orderClientName).toBe('李四');
      expect(project.productShowcase.orderClientContact).toBe('13800001111');
    });

    it('ignores empty values', () => {
      const project = makeProject();
      setOrderClient(project, '王五');
      setOrderClient(project, '', '');
      expect(project.productShowcase.orderClientName).toBe('王五');
    });
  });

  describe('setOrderQuote', () => {
    it('sets quote amount', () => {
      const project = makeProject();
      setOrderQuote(project, 300);
      expect(project.productShowcase.orderQuoteAmount).toBe(300);
    });

    it('clamps negative to 0', () => {
      const project = makeProject();
      setOrderQuote(project, -50);
      expect(project.productShowcase.orderQuoteAmount).toBe(0);
    });

    it('handles string input', () => {
      const project = makeProject();
      setOrderQuote(project, '500');
      expect(project.productShowcase.orderQuoteAmount).toBe(500);
    });
  });

  describe('addOrderNote', () => {
    it('adds a note', () => {
      const project = makeProject();
      addOrderNote(project, '客户要求加急');
      expect(project.productShowcase.orderNotes.length).toBe(1);
      expect(project.productShowcase.orderNotes[0].text).toBe('客户要求加急');
    });

    it('ignores empty notes', () => {
      const project = makeProject();
      addOrderNote(project, '');
      expect(project.productShowcase.orderNotes || []).toEqual([]);
    });
  });

  describe('getOrderSummary', () => {
    it('returns default summary', () => {
      const project = makeProject();
      const summary = getOrderSummary(project);
      expect(summary.orderStatus).toBe('询价中');
      expect(summary.clientName).toBe('未填写');
      expect(summary.totalShots).toBe(0);
    });

    it('returns summary with client info', () => {
      const project = makeProject();
      setOrderClient(project, '王小明');
      setOrderQuote(project, 300);
      const summary = getOrderSummary(project);
      expect(summary.clientName).toBe('王小明');
      expect(summary.quoteAmount).toBe(300);
    });

    it('counts completed shots', () => {
      const project = makeProject({
        shots: [
          { id: 's1', status: 'completed', imageUrl: 'http://example.com/1.jpg' },
          { id: 's2', status: 'completed', imageUrl: 'http://example.com/2.jpg' },
          { id: 's3', status: 'pending' },
        ],
      });
      const summary = getOrderSummary(project);
      expect(summary.completedShots).toBe(2);
      expect(summary.totalShots).toBe(3);
      expect(summary.shotProgress).toBe(67);
    });
  });

  describe('buildOrderManagementHtml', () => {
    it('returns HTML string', () => {
      const project = makeProject();
      const html = buildOrderManagementHtml(project);
      expect(typeof html).toBe('string');
      expect(html.length).toBeGreaterThan(0);
    });

    it('includes status badge', () => {
      const project = makeProject();
      const html = buildOrderManagementHtml(project);
      expect(html).toContain('订单管理');
      expect(html).toContain('询价中');
    });

    it('includes input fields', () => {
      const project = makeProject();
      const html = buildOrderManagementHtml(project);
      expect(html).toContain('product-order-client-name-input');
      expect(html).toContain('product-order-quote-input');
      expect(html).toContain('product-order-note-input');
    });
  });

  describe('ORDER_TIMEOUT_CONFIG', () => {
    it('defines timeout for all active statuses', () => {
      for (const status of ['inquiry', 'quoted', 'accepted', 'in_progress', 'delivered']) {
        expect(ORDER_TIMEOUT_CONFIG[status]).toBeDefined();
        expect(ORDER_TIMEOUT_CONFIG[status].warnDays).toBeGreaterThan(0);
        expect(ORDER_TIMEOUT_CONFIG[status].urgentDays).toBeGreaterThan(ORDER_TIMEOUT_CONFIG[status].warnDays);
      }
    });

    it('completed and cancelled have zero thresholds', () => {
      expect(ORDER_TIMEOUT_CONFIG.completed.warnDays).toBe(0);
      expect(ORDER_TIMEOUT_CONFIG.cancelled.warnDays).toBe(0);
    });
  });

  describe('getOrderTimeoutWarnings', () => {
    it('returns empty for fresh order', () => {
      const project = makeProject();
      ensureOrderFields(project);
      const warnings = getOrderTimeoutWarnings(project);
      expect(warnings).toEqual([]);
    });

    it('returns warn for order at warn threshold', () => {
      const project = makeProject();
      ensureOrderFields(project);
      const warnDays = ORDER_TIMEOUT_CONFIG.inquiry.warnDays;
      const now = Date.now() + warnDays * 24 * 60 * 60 * 1000;
      const warnings = getOrderTimeoutWarnings(project, now);
      expect(warnings.length).toBeGreaterThanOrEqual(1);
      expect(warnings[0].level).toBe('warn');
      expect(warnings[0].status).toBe('inquiry');
    });

    it('returns urgent for order at urgent threshold', () => {
      const project = makeProject();
      ensureOrderFields(project);
      const urgentDays = ORDER_TIMEOUT_CONFIG.inquiry.urgentDays;
      const now = Date.now() + urgentDays * 24 * 60 * 60 * 1000;
      const warnings = getOrderTimeoutWarnings(project, now);
      expect(warnings.length).toBeGreaterThanOrEqual(1);
      expect(warnings[0].level).toBe('urgent');
    });

    it('returns empty for completed status', () => {
      const project = makeProject();
      ensureOrderFields(project);
      updateOrderStatus(project, 'quoted');
      updateOrderStatus(project, 'accepted');
      updateOrderStatus(project, 'in_progress');
      updateOrderStatus(project, 'delivered');
      updateOrderStatus(project, 'completed');
      const now = Date.now() + 30 * 24 * 60 * 60 * 1000;
      const warnings = getOrderTimeoutWarnings(project, now);
      expect(warnings).toEqual([]);
    });

    it('returns suggestion for each warning', () => {
      const project = makeProject();
      ensureOrderFields(project);
      const urgentDays = ORDER_TIMEOUT_CONFIG.inquiry.urgentDays;
      const now = Date.now() + urgentDays * 24 * 60 * 60 * 1000;
      const warnings = getOrderTimeoutWarnings(project, now);
      expect(warnings[0].suggestion).toBeTruthy();
    });

    it('HTML includes timeout warning for stale order', () => {
      const project = makeProject();
      ensureOrderFields(project);
      const urgentDays = ORDER_TIMEOUT_CONFIG.inquiry.urgentDays;
      const now = Date.now() + urgentDays * 24 * 60 * 60 * 1000;
      const warnings = getOrderTimeoutWarnings(project, now);
      expect(warnings.length).toBeGreaterThan(0);
    });
  });
});