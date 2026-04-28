import { getCurrentProject } from './state.js';
import { submitTTSTask, getTTSConfig, submitVideoAndPoll, getVideoConfig } from './api.js';

const COMPOSE_STATE_KEY = 'studgoon_compose_state';

function createSilentWav(durationSeconds, sampleRate = 16000) {
  const totalSamples = Math.max(1, Math.floor(durationSeconds * sampleRate));
  const blockAlign = 2;
  const byteRate = sampleRate * blockAlign;
  const dataSize = totalSamples * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  return new Uint8Array(buffer);
}

function formatSrtTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function getComposeState() {
  try {
    const raw = localStorage.getItem(COMPOSE_STATE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {
    fps: 24,
    resolution: '1080x1920',
    transitionDuration: 0.5,
    bgMusicUrl: '',
    bgMusicVolume: 0.3,
    ttsProvider: 'browser',
    outputFormat: 'mp4',
    outputProfile: 'creator',
    creatorPreset: 'douyin_9_16',
    ttsVoice: '',
  };
}

export function saveComposeState(state) {
  localStorage.setItem(COMPOSE_STATE_KEY, JSON.stringify(state));
}

let ffmpegLoaded = false;
let ffmpegInstance = null;

async function loadFFmpeg() {
  if (ffmpegLoaded && ffmpegInstance) return ffmpegInstance;
  try {
    const { FFmpeg } = await import('https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js');
    const { toBlobURL } = await import('https://unpkg.com/@ffmpeg/util@0.12.1/dist/esm/index.js');
    ffmpegInstance = new FFmpeg();
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
    await ffmpegInstance.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    ffmpegLoaded = true;
    return ffmpegInstance;
  } catch (err) {
    console.error('FFmpeg load error:', err);
    throw new Error('FFmpeg 加载失败，请检查网络连接');
  }
}

export async function composeVideo(projId, onProgress) {
  const proj = getCurrentProject();
  if (!proj) throw new Error('请先选择项目');

  const panels = [];
  for (const sb of proj.storyboards) {
    for (const panel of sb.panels) {
      panels.push(panel);
    }
  }

  if (panels.length === 0) throw new Error('没有分镜面板可合成');

  const composeState = getComposeState();
  onProgress?.('正在加载 FFmpeg...', 5);

  const ffmpeg = await loadFFmpeg();
  onProgress?.('正在准备素材...', 10);

  const imageFiles = [];
  for (let i = 0; i < panels.length; i++) {
    const panel = panels[i];
    const assetUrls = [];

    for (const assetId of panel.assetIds || []) {
      for (const char of proj.characters) {
        const asset = char.assets.find(a => a.id === assetId && a.imageUrl);
        if (asset) assetUrls.push(asset.imageUrl);
      }
    }

    if (assetUrls.length === 0) {
      const placeholderCanvas = generatePlaceholder(panel, i, composeState.resolution);
      const blob = await new Promise(r => placeholderCanvas.toBlob(r, 'image/png'));
      const data = new Uint8Array(await blob.arrayBuffer());
      await ffmpeg.writeFile(`img_${String(i).padStart(4, '0')}.png`, data);
    } else {
      try {
        const response = await fetch(assetUrls[0]);
        const blob = await response.blob();
        const data = new Uint8Array(await blob.arrayBuffer());
        const ext = assetUrls[0].includes('.png') ? 'png' : 'jpg';
        await ffmpeg.writeFile(`img_${String(i).padStart(4, '0')}.${ext}`, data);
      } catch (e) {
        const placeholderCanvas = generatePlaceholder(panel, i, composeState.resolution);
        const blob = await new Promise(r => placeholderCanvas.toBlob(r, 'image/png'));
        const data = new Uint8Array(await blob.arrayBuffer());
        await ffmpeg.writeFile(`img_${String(i).padStart(4, '0')}.png`, data);
      }
    }

    imageFiles.push(`img_${String(i).padStart(4, '0')}`);
    onProgress?.(`已准备 ${i + 1}/${panels.length} 个分镜`, 10 + Math.round((i / panels.length) * 30));
  }

  onProgress?.('正在合成视频...', 45);

  const durationPerPanel = panels.map(p => p.duration || 3);
  const totalDuration = durationPerPanel.reduce((a, b) => a + b, 0);
  let concatContent = imageFiles.map((name, i) => {
    const ext = name.endsWith('.png') || name.includes('.png') ? 'png' : 'jpg';
    return `file '${name}.${ext}'\nduration ${durationPerPanel[i]}`;
  }).join('\n');
  const lastFile = imageFiles[imageFiles.length - 1];
  const lastExt = lastFile.includes('.png') ? 'png' : 'jpg';
  concatContent += `\nfile '${lastFile}.${lastExt}'`;

  await ffmpeg.writeFile('concat.txt', concatContent);

  const [w, h] = composeState.resolution.split('x');
  const fps = composeState.fps;

  const subtitles = panels.map((p, i) => {
    const start = durationPerPanel.slice(0, i).reduce((a, b) => a + b, 0);
    const dur = durationPerPanel[i];
    const text = (p.description || '').replace(/'/g, "'").replace(/\n/g, ' ');
    return `${i + 1}\n${formatSrtTime(start)} --> ${formatSrtTime(start + dur)}\n${text}\n`;
  }).join('\n');
  await ffmpeg.writeFile('subtitles.srt', subtitles);

  const hasSubtitles = panels.some(p => p.description);
  const shouldUseVoice = composeState.ttsProvider !== 'none';
  let narrationBlob = null;
  if (shouldUseVoice) {
    try {
      const fullText = panels.map(p => p.description || '').filter(Boolean).join('。');
      if (fullText) {
        narrationBlob = await ttsGenerateAudio(fullText, {
          lang: 'zh-CN',
          voice: composeState.ttsVoice || undefined,
        });
      }
    } catch (e) {
      console.warn('TTS 生成失败，使用静音轨道:', e);
    }
    if (!narrationBlob) {
      await ffmpeg.writeFile('narration.wav', createSilentWav(totalDuration));
    } else {
      const narrData = new Uint8Array(await narrationBlob.arrayBuffer());
      const narrExt = narrationBlob.type?.includes('wav') ? 'wav' : 'mp3';
      await ffmpeg.writeFile(`narration.${narrExt}`, narrData);
    }
  }

  const vfFilter = hasSubtitles
    ? `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black,subtitles=subtitles.srt:force_style='FontName=Noto Sans CJK SC,FontSize=24,PrimaryColour=&HFFFFFF,OutlineColour=&H80000000,Outline=2'`
    : `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black`;

  const ffmpegArgs = ['-f', 'concat', '-safe', '0', '-i', 'concat.txt'];
  if (shouldUseVoice) {
    const narrExt = narrationBlob ? (narrationBlob.type?.includes('wav') ? 'wav' : 'mp3') : 'wav';
    ffmpegArgs.push('-i', `narration.${narrExt}`);
  }
  ffmpegArgs.push(
    '-vf', vfFilter,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-r', String(fps),
    '-preset', 'fast',
  );
  if (shouldUseVoice) ffmpegArgs.push('-c:a', 'aac', '-shortest');
  ffmpegArgs.push('output.mp4');
  await ffmpeg.exec(ffmpegArgs);

  onProgress?.('正在导出...', 90);

  const data = await ffmpeg.readFile('output.mp4');
  const blob = new Blob([data.buffer], { type: 'video/mp4' });

  onProgress?.('合成完成！', 100);

  return blob;
}

function generatePlaceholder(panel, index, resolution) {
  const canvas = document.createElement('canvas');
  const [w, h] = resolution.split('x').map(Number);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, w, h);
  const colors = ['#1a1a2e', '#16213e', '#0f3460', '#533483', '#e94560'];
  gradient.addColorStop(0, colors[index % colors.length]);
  gradient.addColorStop(1, colors[(index + 1) % colors.length]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.font = `bold ${Math.floor(h * 0.15)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Scene ${index + 1}`, w / 2, h / 2 - h * 0.05);

  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.font = `${Math.floor(h * 0.04)}px sans-serif`;
  ctx.fillText(panel.description?.slice(0, 30) || '', w / 2, h / 2 + h * 0.08);

  return canvas;
}

export async function browserTTS(text, lang = 'zh-CN') {
  return new Promise((resolve, reject) => {
    if (!('speechSynthesis' in window)) {
      reject(new Error('浏览器不支持语音合成'));
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onend = () => resolve();
    utterance.onerror = (e) => reject(new Error('TTS 失败: ' + e.error));
    window.speechSynthesis.speak(utterance);
  });
}

export async function ttsGenerateAudio(text, options = {}) {
  const ttsConfig = getTTSConfig();
  if (ttsConfig.provider === 'browser' || !ttsConfig.provider) {
    await browserTTS(text, options.lang || 'zh-CN');
    return null;
  }
  const result = await submitTTSTask(text, options);
  return result.audioBlob;
}

export async function generateVideoFromPanels(panels, options = {}) {
  const videoConfig = getVideoConfig();
  if (!videoConfig.provider) {
    throw new Error('请先配置视频 API 供应商');
  }

  const prompt = panels.map((p, i) => `镜头${i + 1}: ${p.description || ''}`).join('\n');
  const result = await submitVideoAndPoll(prompt, {
    imageUrl: options.imageUrl,
    duration: options.duration || 5,
    aspectRatio: options.aspectRatio || '16:9',
    ...options,
  }, options.onProgress);

  return result;
}

export async function exportProjectAsVideo() {
  const proj = getCurrentProject();
  if (!proj) throw new Error('请先选择项目');

  const blob = await composeVideo(proj.id, (msg, pct) => {
    console.log(`[Compose] ${pct}%: ${msg}`);
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${proj.name || 'studgoon'}_output.mp4`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return blob;
}

export async function exportProjectAsVideoViaBackend(onProgress) {
  const proj = getCurrentProject();
  if (!proj) throw new Error('请先选择项目');
  const backend = import.meta.env.VITE_BACKEND_URL || '';
  if (!backend) throw new Error('未配置后端地址 VITE_BACKEND_URL');
  const submit = await fetch(`${backend.replace(/\/+$/, '')}/api/render/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: proj.id, profile: getComposeState().outputProfile }),
  });
  if (!submit.ok) throw new Error('后端渲染任务创建失败');
  const { job } = await submit.json();
  onProgress?.('云端渲染排队中...', 20);
  let status = job;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 800));
    const poll = await fetch(`${backend.replace(/\/+$/, '')}/api/render/jobs/${job.id}`);
    if (!poll.ok) continue;
    status = (await poll.json()).job;
    onProgress?.(`云端渲染中... ${status.progress || 0}%`, Math.min(90, status.progress || 0));
    if (status.status === 'completed') break;
  }
  return status;
}

export async function mockComposeVideo() {
  await new Promise(r => setTimeout(r, 3000));
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = '#e94560';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('StudGoon Preview', 540, 960);

  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  return blob;
}
