export function renderSkeleton(type = 'card', count = 3) {
  switch (type) {
    case 'card':
      return Array.from({ length: count }, () => `
        <div class="glass rounded-xl p-4 animate-fade-in">
          <div class="skeleton skeleton-text" style="width:40%"></div>
          <div class="skeleton skeleton-text" style="width:80%"></div>
          <div class="skeleton skeleton-text" style="width:60%"></div>
          <div class="skeleton skeleton-card mt-3"></div>
        </div>
      `).join('');

    case 'list':
      return Array.from({ length: count }, () => `
        <div class="glass rounded-lg p-3 flex items-center gap-3 animate-fade-in">
          <div class="skeleton skeleton-circle flex-shrink-0"></div>
          <div class="flex-1">
            <div class="skeleton skeleton-text" style="width:50%"></div>
            <div class="skeleton skeleton-text" style="width:80%"></div>
          </div>
        </div>
      `).join('');

    case 'comic-panel':
      return Array.from({ length: count }, () => `
        <div class="skeleton rounded-lg" style="aspect-ratio:3/4"></div>
      `).join('');

    case 'storyboard':
      return Array.from({ length: count }, (_, i) => `
        <div class="glass rounded-xl overflow-hidden animate-fade-in" style="animation-delay:${i * 60}ms">
          <div class="skeleton" style="height:180px"></div>
          <div class="p-3">
            <div class="skeleton skeleton-text" style="width:30%"></div>
            <div class="skeleton skeleton-text" style="width:70%"></div>
            <div class="skeleton skeleton-text" style="width:50%"></div>
          </div>
        </div>
      `).join('');

    case 'script':
      return `
        <div class="glass rounded-xl p-4 animate-fade-in">
          <div class="flex items-center gap-3 mb-4">
            <div class="skeleton skeleton-circle"></div>
            <div class="flex-1">
              <div class="skeleton skeleton-text" style="width:40%"></div>
              <div class="skeleton skeleton-text" style="width:25%"></div>
            </div>
          </div>
          <div class="space-y-3">
            ${Array.from({ length: 5 }, () => `
              <div class="flex gap-3">
                <div class="skeleton skeleton-text" style="width:60px; flex-shrink:0"></div>
                <div class="flex-1">
                  <div class="skeleton skeleton-text" style="width:90%"></div>
                  <div class="skeleton skeleton-text" style="width:70%"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

    default:
      return '';
  }
}

export function renderLoadingOverlay(message = '加载中...') {
  return `
    <div id="globalLoadingOverlay" class="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in" onclick="if(window.__dismissLoading)window.__dismissLoading()">
      <div class="glass rounded-xl p-6 flex flex-col items-center gap-3">
        <div class="loading-spinner" style="width:28px;height:28px;border-width:3px"></div>
        <span class="text-sm text-gray-300">${message}</span>
        <button class="text-xs text-gray-500 hover:text-gray-300 transition mt-1" onclick="if(window.__dismissLoading)window.__dismissLoading()">点击关闭</button>
      </div>
    </div>
  `;
}

export function setupLoadingDismiss() {
  window.__dismissLoading = () => {
    const overlay = document.getElementById('globalLoadingOverlay');
    if (overlay) overlay.remove();
  };
  setTimeout(() => {
    window.__dismissLoading = null;
  }, 30000);
}

export function renderInlineLoading(message = '处理中...') {
  return `<span class="inline-flex items-center gap-2 text-sm text-gray-400"><span class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>${message}</span>`;
}

export function renderProgressSteps(steps, currentStep) {
  return `
    <div class="flex items-center gap-1 py-2">
      ${steps.map((step, i) => {
        const isActive = i === currentStep;
        const isDone = i < currentStep;
        const icon = isDone ? '✓' : isActive ? '<span class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>' : (i + 1);
        const colorClass = isDone ? 'text-emerald-400' : isActive ? 'text-accent' : 'text-gray-600';
        return `
          <div class="flex items-center gap-1 ${colorClass}">
            <span class="flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold ${isDone ? 'bg-emerald-500/20' : isActive ? 'bg-accent/20' : 'bg-bg-700'}">${icon}</span>
            <span class="text-[11px] ${isActive ? 'font-medium' : ''}">${step}</span>
          </div>
          ${i < steps.length - 1 ? '<span class="text-gray-700 text-xs">→</span>' : ''}
        `;
      }).join('')}
    </div>
  `;
}

export function showLoading(message) {
  let overlay = document.getElementById('globalLoadingOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'globalLoadingOverlay';
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = renderLoadingOverlay(message);
  overlay.style.display = '';
}

export function hideLoading() {
  const overlay = document.getElementById('globalLoadingOverlay');
  if (overlay) overlay.style.display = 'none';
}
