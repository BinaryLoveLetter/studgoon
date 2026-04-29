import { setView } from '../state.js';

const ONBOARDING_KEY = 'studgoon_onboarding_done';
const ONBOARDING_STEP_KEY = 'studgoon_onboarding_step';

const STEPS = [
  {
    target: '#conceptInput',
    title: '输入你的故事概念',
    desc: '用一句话描述你想创作的短剧，AI 会帮你优化成专业概念',
    position: 'bottom',
    icon: '💡',
  },
  {
    target: '.nav-tab[data-view="workflow"]',
    title: '全流程工作台',
    desc: '从概念→剧本→角色→分镜，一键走完全流程',
    position: 'bottom',
    icon: '⚡',
  },
  {
    target: '.nav-tab[data-view="comic"]',
    title: '漫剧编辑器',
    desc: '将分镜转换为漫画分格布局，添加字幕/旁白，导出高清 PNG/PDF',
    position: 'bottom',
    icon: '🖼',
  },
  {
    target: '.nav-tab[data-view="assets"]',
    title: '资产管理',
    desc: '管理角色设定、场景图片、AI 生成的视觉资产',
    position: 'bottom',
    icon: '📦',
  },
  {
    target: '#btnSettings',
    title: '配置 AI 服务',
    desc: '在这里配置你的 LLM API Key，支持 DeepSeek、GLM、Qwen 等多种模型',
    position: 'left',
    icon: '⚙️',
  },
];

let currentStep = 0;
let overlay = null;
let tooltip = null;

export function isOnboardingDone() {
  return localStorage.getItem(ONBOARDING_KEY) === 'true';
}

export function startOnboarding() {
  if (isOnboardingDone()) return;
  currentStep = parseInt(localStorage.getItem(ONBOARDING_STEP_KEY) || '0', 10);
  if (currentStep === 0) {
    setView('workflow');
  }
  setTimeout(() => showStep(currentStep), 300);
}

export function resetOnboarding() {
  localStorage.removeItem(ONBOARDING_KEY);
  localStorage.removeItem(ONBOARDING_STEP_KEY);
  currentStep = 0;
  showStep(0);
}

function showStep(index) {
  if (index >= STEPS.length) {
    finishOnboarding();
    return;
  }

  removeOnboarding();

  const step = STEPS[index];
  const target = document.querySelector(step.target);

  overlay = document.createElement('div');
  overlay.id = 'onboardingOverlay';
  overlay.innerHTML = `
    <div class="fixed inset-0 z-[9998] bg-black/50 backdrop-blur-[2px] animate-fade-in" id="onboardingBackdrop"></div>
  `;
  document.body.appendChild(overlay);

  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const rect = target.getBoundingClientRect();
    const highlight = document.createElement('div');
    highlight.id = 'onboardingHighlight';
    highlight.style.cssText = `
      position: fixed;
      top: ${rect.top - 4}px;
      left: ${rect.left - 4}px;
      width: ${rect.width + 8}px;
      height: ${rect.height + 8}px;
      z-index: 9999;
      border-radius: 8px;
      box-shadow: 0 0 0 4px rgba(220, 38, 38, 0.4), 0 0 20px rgba(220, 38, 38, 0.15);
      pointer-events: none;
      transition: all 0.3s ease;
    `;
    document.body.appendChild(highlight);

    const tooltipTop = step.position === 'bottom' ? rect.bottom + 12 : step.position === 'top' ? rect.top - 12 : rect.top;
    const tooltipLeft = step.position === 'left' ? rect.left - 12 : step.position === 'right' ? rect.right + 12 : rect.left;

    tooltip = document.createElement('div');
    tooltip.id = 'onboardingTooltip';
    tooltip.className = 'animate-fade-in-up';
    tooltip.style.cssText = `
      position: fixed;
      top: ${step.position === 'bottom' ? tooltipTop : tooltipTop}px;
      left: ${Math.max(12, Math.min(tooltipLeft, window.innerWidth - 320))}px;
      z-index: 10000;
      max-width: 300px;
    `;
    tooltip.innerHTML = `
      <div class="glass rounded-xl p-4 border border-accent/30 shadow-xl">
        <div class="flex items-center gap-2 mb-2">
          <span class="text-lg">${step.icon}</span>
          <span class="text-sm font-bold text-white">${step.title}</span>
          <span class="ml-auto text-[10px] text-gray-500">${index + 1}/${STEPS.length}</span>
        </div>
        <p class="text-xs text-gray-400 leading-relaxed mb-3">${step.desc}</p>
        <div class="flex items-center justify-between">
          <button id="onboardingSkip" class="text-[11px] text-gray-500 hover:text-gray-300 transition">跳过引导</button>
          <div class="flex gap-2">
            ${index > 0 ? '<button id="onboardingPrev" class="px-3 py-1 rounded text-xs bg-bg-700 hover:bg-bg-600 text-gray-300 transition">上一步</button>' : ''}
            <button id="onboardingNext" class="px-3 py-1 rounded text-xs bg-accent hover:bg-accent-hover text-white font-medium transition">${index < STEPS.length - 1 ? '下一步' : '开始使用'}</button>
          </div>
        </div>
        <div class="flex gap-1 mt-3 justify-center">
          ${STEPS.map((_, i) => `<div class="w-1.5 h-1.5 rounded-full ${i === index ? 'bg-accent' : i < index ? 'bg-accent/40' : 'bg-gray-700'}"></div>`).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(tooltip);

    document.getElementById('onboardingNext')?.addEventListener('click', () => {
      currentStep = index + 1;
      localStorage.setItem(ONBOARDING_STEP_KEY, String(currentStep));
      showStep(currentStep);
    });

    document.getElementById('onboardingPrev')?.addEventListener('click', () => {
      currentStep = Math.max(0, index - 1);
      showStep(currentStep);
    });

    document.getElementById('onboardingSkip')?.addEventListener('click', () => {
      finishOnboarding();
    });
  } else {
    currentStep = index + 1;
    setTimeout(() => showStep(currentStep), 100);
  }
}

function removeOnboarding() {
  document.getElementById('onboardingOverlay')?.remove();
  document.getElementById('onboardingHighlight')?.remove();
  document.getElementById('onboardingTooltip')?.remove();
  overlay = null;
  tooltip = null;
}

function finishOnboarding() {
  removeOnboarding();
  localStorage.setItem(ONBOARDING_KEY, 'true');
  localStorage.removeItem(ONBOARDING_STEP_KEY);
}

export function getOnboardingStatus() {
  return {
    done: isOnboardingDone(),
    step: parseInt(localStorage.getItem(ONBOARDING_STEP_KEY) || '0', 10),
    total: STEPS.length,
  };
}
