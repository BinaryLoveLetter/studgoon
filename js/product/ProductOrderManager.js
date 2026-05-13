import { ensureProductShowcase } from './ProductImageWorkflow.js';

export const PRODUCT_ORDER_STATUSES = {
  inquiry: { label: '询价中', order: 1, color: 'bg-gray-500', textColor: 'text-gray-300' },
  quoted: { label: '已报价', order: 2, color: 'bg-blue-500', textColor: 'text-blue-300' },
  accepted: { label: '已接单', order: 3, color: 'bg-emerald-500', textColor: 'text-emerald-300' },
  in_progress: { label: '进行中', order: 4, color: 'bg-amber-500', textColor: 'text-amber-300' },
  delivered: { label: '已交付', order: 5, color: 'bg-violet-500', textColor: 'text-violet-300' },
  completed: { label: '已完成', order: 6, color: 'bg-emerald-600', textColor: 'text-emerald-400' },
  cancelled: { label: '已取消', order: 0, color: 'bg-rose-500', textColor: 'text-rose-300' },
};

export const ORDER_STATUS_FLOW = [
  { from: 'inquiry', to: 'quoted', label: '报价' },
  { from: 'inquiry', to: 'cancelled', label: '取消' },
  { from: 'quoted', to: 'accepted', label: '接单' },
  { from: 'quoted', to: 'cancelled', label: '取消' },
  { from: 'accepted', to: 'in_progress', label: '开始制作' },
  { from: 'accepted', to: 'cancelled', label: '取消' },
  { from: 'in_progress', to: 'delivered', label: '交付' },
  { from: 'delivered', to: 'completed', label: '确认完成' },
  { from: 'delivered', to: 'in_progress', label: '客户要求修改' },
];

export const ORDER_TIMEOUT_CONFIG = {
  inquiry: { warnDays: 3, urgentDays: 7, label: '询价中' },
  quoted: { warnDays: 2, urgentDays: 5, label: '已报价' },
  accepted: { warnDays: 3, urgentDays: 7, label: '已接单' },
  in_progress: { warnDays: 5, urgentDays: 10, label: '进行中' },
  delivered: { warnDays: 3, urgentDays: 7, label: '已交付' },
  completed: { warnDays: 0, urgentDays: 0, label: '已完成' },
  cancelled: { warnDays: 0, urgentDays: 0, label: '已取消' },
};

function toText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function ensureOrderFields(project = {}) {
  const showcase = ensureProductShowcase(project);
  if (!showcase.orderStatus) showcase.orderStatus = 'inquiry';
  if (!showcase.orderCreatedAt) showcase.orderCreatedAt = Date.now();
  if (!Array.isArray(showcase.orderTimeline)) showcase.orderTimeline = [];
  if (showcase.orderTimeline.length === 0) {
    showcase.orderTimeline.push({
      status: 'inquiry',
      timestamp: showcase.orderCreatedAt,
      note: '订单创建',
    });
  }
  return showcase;
}

export function getOrderStatus(project = {}) {
  const showcase = ensureProductShowcase(project);
  const status = showcase.orderStatus || 'inquiry';
  return PRODUCT_ORDER_STATUSES[status] || PRODUCT_ORDER_STATUSES.inquiry;
}

export function updateOrderStatus(project = {}, newStatus, note = '') {
  const showcase = ensureOrderFields(project);
  const currentStatus = showcase.orderStatus || 'inquiry';
  if (currentStatus === newStatus) return false;

  const valid = ORDER_STATUS_FLOW.some(
    flow => flow.from === currentStatus && flow.to === newStatus
  );
  if (!valid) return false;

  showcase.orderStatus = newStatus;
  showcase.orderTimeline.push({
    status: newStatus,
    timestamp: Date.now(),
    note: note || ORDER_STATUS_FLOW.find(f => f.from === currentStatus && f.to === newStatus)?.label || '',
  });
  return true;
}

export function setOrderClient(project = {}, clientName = '', clientContact = '') {
  const showcase = ensureProductShowcase(project);
  if (clientName) showcase.orderClientName = clientName;
  if (clientContact) showcase.orderClientContact = clientContact;
}

export function setOrderQuote(project = {}, amount = 0) {
  const showcase = ensureProductShowcase(project);
  showcase.orderQuoteAmount = Math.max(0, Number(amount) || 0);
}

export function addOrderNote(project = {}, note = '') {
  if (!toText(note)) return;
  const showcase = ensureProductShowcase(project);
  if (!Array.isArray(showcase.orderNotes)) showcase.orderNotes = [];
  showcase.orderNotes.push({
    text: note,
    timestamp: Date.now(),
  });
}

export function getOrderSummary(project = {}) {
  const showcase = ensureProductShowcase(project);
  const shots = showcase.shots || [];
  const completed = shots.filter(s => s.status === 'completed' && s.imageUrl).length;
  const total = shots.length;
  const status = getOrderStatus(project);
  const timeline = showcase.orderTimeline || [];
  const lastUpdate = timeline.length ? timeline[timeline.length - 1] : null;

  const daysSinceCreated = Math.round(
    (Date.now() - (showcase.orderCreatedAt || Date.now())) / (1000 * 60 * 60 * 24)
  );

  return {
    orderStatus: status.label,
    orderStatusKey: showcase.orderStatus || 'inquiry',
    clientName: toText(showcase.orderClientName) || '未填写',
    clientContact: toText(showcase.orderClientContact) || '未填写',
    orderCreatedAt: showcase.orderCreatedAt,
    daysSinceCreated,
    quoteAmount: showcase.orderQuoteAmount || 0,
    completedShots: completed,
    totalShots: total,
    shotProgress: total ? Math.round((completed / total) * 100) : 0,
    timeline: [...timeline],
    lastUpdate,
    notes: [...(showcase.orderNotes || [])],
    productName: toText(showcase.productName) || '商品图',
    deliverableCount: completed,
  };
}

function getNextSteps(currentStatus) {
  const steps = [];
  for (const flow of ORDER_STATUS_FLOW) {
    if (flow.from === currentStatus) {
      steps.push({ targetStatus: flow.to, label: flow.label });
    }
  }
  return steps;
}

export function getOrderTimeoutWarnings(project = {}, now = Date.now()) {
  const showcase = ensureProductShowcase(project);
  const status = showcase.orderStatus || 'inquiry';
  const config = ORDER_TIMEOUT_CONFIG[status];
  if (!config || config.warnDays === 0) return [];

  const timeline = showcase.orderTimeline || [];
  const lastEntry = timeline.length ? timeline[timeline.length - 1] : null;
  if (!lastEntry) return [];

  const daysSinceLastUpdate = (now - lastEntry.timestamp) / (1000 * 60 * 60 * 24);
  const warnings = [];

  if (config.urgentDays > 0 && daysSinceLastUpdate >= config.urgentDays) {
    warnings.push({
      level: 'urgent',
      status,
      statusLabel: config.label,
      daysSinceLastUpdate: Math.round(daysSinceLastUpdate),
      threshold: config.urgentDays,
      message: `${config.label}已停留 ${Math.round(daysSinceLastUpdate)} 天（超时阈值 ${config.urgentDays} 天），请尽快处理`,
      suggestion: getNextStepSuggestion(status),
    });
  } else if (config.warnDays > 0 && daysSinceLastUpdate >= config.warnDays) {
    warnings.push({
      level: 'warn',
      status,
      statusLabel: config.label,
      daysSinceLastUpdate: Math.round(daysSinceLastUpdate),
      threshold: config.warnDays,
      message: `${config.label}已停留 ${Math.round(daysSinceLastUpdate)} 天（提醒阈值 ${config.warnDays} 天），建议推进`,
      suggestion: getNextStepSuggestion(status),
    });
  }

  return warnings;
}

function getNextStepSuggestion(currentStatus) {
  const suggestions = {
    inquiry: '尽快报价或取消无效询价',
    quoted: '跟进客户确认接单，或调整报价策略',
    accepted: '开始制作，避免客户等待过久',
    in_progress: '加快出图进度，或与客户沟通调整交付时间',
    delivered: '跟进客户确认完成，或处理修改要求',
  };
  return suggestions[currentStatus] || '推进到下一状态';
}

export function buildOrderManagementHtml(project = {}) {
  const summary = getOrderSummary(project);
  const status = getOrderStatus(project);
  const nextSteps = getNextSteps(summary.orderStatusKey);
  const timeoutWarnings = getOrderTimeoutWarnings(project);

  const statusSteps = Object.entries(PRODUCT_ORDER_STATUSES)
    .filter(([, s]) => s.order > 0)
    .sort((a, b) => a[1].order - b[1].order)
    .map(([key, s]) => {
      const isCurrent = key === summary.orderStatusKey;
      const isPassed = s.order < (PRODUCT_ORDER_STATUSES[summary.orderStatusKey]?.order || 0);
      return `
        <div class="flex items-center gap-1.5">
          <div class="w-2 h-2 rounded-full ${isCurrent ? s.color + ' ring-2 ring-' + s.color + '/40' : isPassed ? 'bg-emerald-500/50' : 'bg-gray-600'}"></div>
          <span class="text-[9px] ${isCurrent ? s.textColor + ' font-semibold' : isPassed ? 'text-gray-400' : 'text-gray-600'}">${s.label}</span>
        </div>
      `;
    }).join('');

  const timelineRows = summary.timeline.slice(-8).map((entry, idx) => {
    const statusInfo = PRODUCT_ORDER_STATUSES[entry.status] || { label: entry.status, textColor: 'text-gray-400' };
    const time = new Date(entry.timestamp).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    return `
      <div class="flex items-start gap-2 text-[10px]">
        <span class="${statusInfo.textColor} shrink-0 mr-1">●</span>
        <div class="min-w-0">
          <span class="text-gray-300">${statusInfo.label || entry.status}</span>
          ${entry.note ? `<span class="text-gray-500 ml-1">· ${entry.note}</span>` : ''}
          <div class="text-[9px] text-gray-600">${time}</div>
        </div>
      </div>
    `;
  }).join('');

  const noteRows = summary.notes.slice(-5).map(note => `
    <div class="text-[10px] text-gray-400 leading-relaxed">
      <span class="text-gray-600">${new Date(note.timestamp).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
      &nbsp;${note.text}
    </div>
  `).join('');

  const nextStepButtons = nextSteps.map(step => `
    <button class="product-order-transition px-2.5 py-1 rounded-lg bg-accent/10 hover:bg-accent/20 border border-accent/25 text-[10px] text-accent transition" data-order-action="${step.targetStatus}">${step.label}</button>
  `).join('');

  return `
    <div class="rounded-lg border border-line/60 bg-bg-900/35 p-3 text-[11px] space-y-3">
      <div class="flex items-center justify-between">
        <div class="font-semibold text-gray-200">订单管理</div>
        <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold ${status.textColor} bg-${status.color}/15 border border-${status.color}/30">${status.label}</span>
      </div>

      <div class="flex items-center gap-4 text-[10px]">
        <div><span class="text-gray-500">客户：</span><span class="text-gray-200">${summary.clientName}</span></div>
        ${summary.clientContact !== '未填写' ? `<div><span class="text-gray-500">联系：</span><span class="text-gray-300">${summary.clientContact}</span></div>` : ''}
        <div><span class="text-gray-500">创建：</span><span class="text-gray-300">${summary.daysSinceCreated} 天前</span></div>
      </div>

      <div class="flex flex-wrap items-center gap-3">${statusSteps}</div>

      <div class="grid grid-cols-4 gap-2">
        <div class="rounded bg-bg-800 px-2 py-1.5 text-center">
          <div class="text-[9px] text-gray-500">方案数</div>
          <div class="text-xs font-semibold text-gray-200">${summary.totalShots}</div>
        </div>
        <div class="rounded bg-bg-800 px-2 py-1.5 text-center">
          <div class="text-[9px] text-gray-500">成图</div>
          <div class="text-xs font-semibold text-emerald-400">${summary.completedShots}</div>
        </div>
        <div class="rounded bg-bg-800 px-2 py-1.5 text-center">
          <div class="text-[9px] text-gray-500">进度</div>
          <div class="text-xs font-semibold text-gray-200">${summary.shotProgress}%</div>
        </div>
        <div class="rounded bg-bg-800 px-2 py-1.5 text-center">
          <div class="text-[9px] text-gray-500">报价</div>
          <div class="text-xs font-semibold text-amber-400">${summary.quoteAmount ? '¥' + summary.quoteAmount : '-'}</div>
        </div>
      </div>

      ${nextStepButtons ? `<div class="flex flex-wrap gap-1.5">${nextStepButtons}</div>` : ''}

      ${timeoutWarnings.length ? `
        <div data-product-order-timeout class="rounded-lg border ${timeoutWarnings.some(w => w.level === 'urgent') ? 'border-rose-500/30 bg-rose-500/5' : 'border-amber-500/30 bg-amber-500/5'} p-2.5 space-y-1.5">
          ${timeoutWarnings.map(w => `
            <div class="flex items-start gap-2 text-[10px]">
              <span class="${w.level === 'urgent' ? 'text-rose-400' : 'text-amber-400'} shrink-0">${w.level === 'urgent' ? '🔴' : '🟡'}</span>
              <div class="min-w-0">
                <div class="${w.level === 'urgent' ? 'text-rose-300' : 'text-amber-300'} font-medium">${w.message}</div>
                <div class="text-gray-500 mt-0.5">💡 ${w.suggestion}</div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <div class="border-t border-line/40 pt-2">
        <div class="flex items-center justify-between mb-1.5">
          <span class="text-[10px] font-semibold text-gray-400">操作记录</span>
        </div>
        <div class="space-y-1">${timelineRows || '<div class="text-[10px] text-gray-600">暂无记录</div>'}</div>
      </div>

      ${noteRows ? `
        <div class="border-t border-line/40 pt-2">
          <div class="flex items-center justify-between mb-1.5">
            <span class="text-[10px] font-semibold text-gray-400">备注</span>
          </div>
          <div class="space-y-0.5">${noteRows}</div>
        </div>
      ` : ''}

      <div class="flex gap-1.5">
        <input id="product-order-client-name-input" class="flex-1 bg-bg-800 border border-line rounded px-2 py-1 text-[10px] text-gray-200 focus:outline-none focus:border-accent" placeholder="客户名称" value="${summary.clientName !== '未填写' ? summary.clientName : ''}" />
        <input id="product-order-quote-input" class="w-24 bg-bg-800 border border-line rounded px-2 py-1 text-[10px] text-gray-200 focus:outline-none focus:border-accent" placeholder="报价 ¥" value="${summary.quoteAmount || ''}" type="number" min="0" />
        <button id="btnProductOrderSaveInfo" class="px-2.5 py-1 rounded bg-accent/15 hover:bg-accent/25 border border-accent/30 text-[10px] text-accent transition">保存</button>
      </div>

      <div class="flex gap-1.5">
        <input id="product-order-note-input" class="flex-1 bg-bg-800 border border-line rounded px-2 py-1 text-[10px] text-gray-200 focus:outline-none focus:border-accent" placeholder="添加备注" />
        <button id="btnProductOrderAddNote" class="px-2.5 py-1 rounded bg-bg-800 hover:bg-bg-700 border border-line text-[10px] text-gray-300 transition">添加</button>
      </div>
    </div>
  `;
}