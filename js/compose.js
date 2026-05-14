import { getCurrentProject } from './state.js';
import { submitTTSTask, getTTSConfig, submitVideoAndPoll, getVideoConfig } from './api.js';

const COMPOSE_STATE_KEY = 'studgoon_compose_state';

const TRANSITIONS = {
  cut: { name: '硬切', ffmpeg: null, minDuration: 0 },
  fade: { name: '淡入淡出', ffmpeg: 'fade', minDuration: 0.5 },
  dissolve: { name: '交叉溶解', ffmpeg: 'xfade=transition=fade', minDuration: 0.5 },
  wipe_left: { name: '左滑', ffmpeg: 'xfade=transition=wipeleft', minDuration: 0.5 },
  slide_right: { name: '右滑', ffmpeg: 'xfade=transition=slideright', minDuration: 0.5 },
  zoom: { name: '缩放', ffmpeg: 'xfade=transition=zoomin', minDuration: 0.5 },
};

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
  } catch {}
  return {
    fps: 24,
    resolution: '1080x1920',
    transitionDuration: 0.5,
    transitionType: 'dissolve',
    bgMusicUrl: '',
    bgMusicVolume: 0.3,
    ttsProvider: 'browser',
    outputFormat: 'mp4',
    outputProfile: 'creator',
    creatorPreset: 'douyin_9_16',
    ttsVoice: '',
    useVideoGen: false,
    videoGenProvider: '',
    keyframeMode: 'startEnd',
  };
}

export function saveComposeState(state) {
  localStorage.setItem(COMPOSE_STATE_KEY, JSON.stringify(state));
}

export function getTransitions() { return TRANSITIONS; }

let ffmpegLoaded = false;
let ffmpegInstance = null;

export function terminateFFmpeg() {
  if (ffmpegInstance) {
    try { ffmpegInstance.terminate(); } catch (e) { /* best effort */ }
    ffmpegInstance = null;
    ffmpegLoaded = false;
  }
}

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

async function fetchImageAsUint8Array(url) {
  if (url.startsWith('data:')) {
    const resp = await fetch(url);
    const blob = await resp.blob();
    return new Uint8Array(await blob.arrayBuffer());
  }
  const response = await fetch(url);
  const blob = await response.blob();
  return new Uint8Array(await blob.arrayBuffer());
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

  const [w, h] = composeState.resolution.split('x');
  const fps = composeState.fps;
  const transitionType = composeState.transitionType || 'dissolve';
  const transitionDuration = composeState.transitionDuration || 0.5;
  const transition = TRANSITIONS[transitionType] || TRANSITIONS.dissolve;

  const imageFiles = [];
  for (let i = 0; i < panels.length; i++) {
    const panel = panels[i];
    let imageUrl = '';

    for (const assetId of panel.assetIds || []) {
      for (const char of proj.characters) {
        const asset = char.assets.find(a => a.id === assetId && a.imageUrl);
        if (asset) { imageUrl = asset.imageUrl; break; }
      }
      if (imageUrl) break;
    }

    if (!imageUrl && panel.imageUrl) imageUrl = panel.imageUrl;

    if (!imageUrl) {
      const placeholderCanvas = generatePlaceholder(panel, i, composeState.resolution);
      const blob = await new Promise(r => placeholderCanvas.toBlob(r, 'image/png'));
      const data = new Uint8Array(await blob.arrayBuffer());
      await ffmpeg.writeFile(`img_${String(i).padStart(4, '0')}.png`, data);
      imageFiles.push({ name: `img_${String(i).padStart(4, '0')}`, ext: 'png' });
    } else {
      try {
        const data = await fetchImageAsUint8Array(imageUrl);
        const ext = imageUrl.includes('.png') ? 'png' : 'jpg';
        await ffmpeg.writeFile(`img_${String(i).padStart(4, '0')}.${ext}`, data);
        imageFiles.push({ name: `img_${String(i).padStart(4, '0')}`, ext });
      } catch {
        const placeholderCanvas = generatePlaceholder(panel, i, composeState.resolution);
        const blob = await new Promise(r => placeholderCanvas.toBlob(r, 'image/png'));
        const data = new Uint8Array(await blob.arrayBuffer());
        await ffmpeg.writeFile(`img_${String(i).padStart(4, '0')}.png`, data);
        imageFiles.push({ name: `img_${String(i).padStart(4, '0')}`, ext: 'png' });
      }
    }

    onProgress?.(`已准备 ${i + 1}/${panels.length} 个分镜`, 10 + Math.round((i / panels.length) * 20));
  }

  const durationPerPanel = panels.map(p => p.duration || 3);
  const totalDuration = durationPerPanel.reduce((a, b) => a + b, 0);

  onProgress?.('正在生成字幕...', 32);
  const subtitles = panels.map((p, i) => {
    const start = durationPerPanel.slice(0, i).reduce((a, b) => a + b, 0);
    const dur = durationPerPanel[i];
    const text = (p.description || '').replace(/'/g, "'").replace(/\n/g, ' ');
    return `${i + 1}\n${formatSrtTime(start)} --> ${formatSrtTime(start + dur)}\n${text}\n`;
  }).join('\n');
  await ffmpeg.writeFile('subtitles.srt', subtitles);
  const hasSubtitles = panels.some(p => p.description);

  onProgress?.('正在生成配音...', 35);
  const shouldUseVoice = composeState.ttsProvider !== 'none';
  let narrationBlob = null;
  const voiceClips = [];

  if (shouldUseVoice) {
    const panelDurations = durationPerPanel;
    let timeOffset = 0;

    for (let i = 0; i < panels.length; i++) {
      const panel = panels[i];
      const text = (panel.description || panel.dialogue || '').trim();
      const dur = panelDurations[i] || 3;
      let voiceConfig = {};

      if (panel.characterIds?.length && proj.characters?.length) {
        const char = proj.characters.find(c => c.id === panel.characterIds[0]);
        if (char?.voiceId) voiceConfig.voice = char.voiceId;
        if (char?.ttsProvider) voiceConfig.provider = char.ttsProvider;
      }

      if (text) {
        try {
          const clip = await ttsGenerateAudio(text, {
            lang: 'zh-CN',
            voice: voiceConfig.voice || composeState.ttsVoice || undefined,
            provider: voiceConfig.provider || composeState.ttsProvider || undefined,
          });
          voiceClips.push({ blob: clip, offset: timeOffset, duration: dur, text, panelIdx: i });
        } catch (e) {
          voiceClips.push({ blob: null, offset: timeOffset, duration: dur, text, panelIdx: i, error: e.message });
        }
      }
      timeOffset += dur;
      onProgress?.(`配音 ${i + 1}/${panels.length}`, 35 + Math.round((i / panels.length) * 15));
    }

    const validClips = voiceClips.filter(c => c.blob);
    if (validClips.length > 0) {
      const clipBuffers = await Promise.all(validClips.map(async (c) => ({
        buffer: new Uint8Array(await c.blob.arrayBuffer()),
        ext: c.blob.type?.includes('wav') ? 'wav' : 'mp3',
      })));
      const ext = clipBuffers[0].ext;
      const concat = new Uint8Array(clipBuffers.reduce((sum, c) => sum + c.buffer.length, 0));
      let offset = 0;
      for (const c of clipBuffers) {
        concat.set(c.buffer, offset);
        offset += c.buffer.length;
      }
      narrationBlob = new Blob([concat], { type: ext === 'wav' ? 'audio/wav' : 'audio/mpeg' });
    }
  }

  if (!narrationBlob) {
    if (shouldUseVoice) console.warn('TTS 生成失败，使用静音轨道');
    await ffmpeg.writeFile('narration.wav', createSilentWav(totalDuration));
  } else {
    const narrData = new Uint8Array(await narrationBlob.arrayBuffer());
    const narrExt = narrationBlob.type?.includes('wav') ? 'wav' : 'mp3';
    await ffmpeg.writeFile(`narration.${narrExt}`, narrData);
  }

  onProgress?.('正在下载背景音乐...', 40);
  let hasBgm = false;
  if (composeState.bgMusicUrl) {
    try {
      const bgmResp = await fetch(composeState.bgMusicUrl);
      if (bgmResp.ok) {
        const bgmData = new Uint8Array(await bgmResp.arrayBuffer());
        const bgmExt = composeState.bgMusicUrl.endsWith('.wav') ? 'wav' : 'mp3';
        await ffmpeg.writeFile(`bgm.${bgmExt}`, bgmData);
        hasBgm = true;
      }
    } catch (e) {
      console.warn('BGM 下载失败:', e);
    }
  }

  onProgress?.('正在合成视频...', 45);

  const useTransitions = transition.ffmpeg && transitionDuration >= transition.minDuration && imageFiles.length > 1;

  if (useTransitions && imageFiles.length > 1) {
    await composeWithTransitions(ffmpeg, imageFiles, durationPerPanel, transition, transitionDuration, w, h, fps, hasSubtitles);
  } else {
    await composeWithConcat(ffmpeg, imageFiles, durationPerPanel, w, h, fps, hasSubtitles);
  }

  onProgress?.('正在混入音轨...', 75);

  const videoFile = useTransitions ? 'transitioned.mp4' : 'slideshow.mp4';
  const mixArgs = ['-i', videoFile];

  let audioIdx = 0;
  if (shouldUseVoice) {
    const narrExt = narrationBlob ? (narrationBlob.type?.includes('wav') ? 'wav' : 'mp3') : 'wav';
    mixArgs.push('-i', `narration.${narrExt}`);
    audioIdx++;
  }
  if (hasBgm) {
    const bgmExt = composeState.bgMusicUrl.endsWith('.wav') ? 'wav' : 'mp3';
    mixArgs.push('-i', `bgm.${bgmExt}`);
  }

  if (shouldUseVoice || hasBgm) {
    const filterParts = [];
    let inputIdx = 1;

    if (shouldUseVoice && narrationBlob) {
      filterParts.push(`[${inputIdx}:a]aresample=44100,adelay=0|0[narr]`);
      inputIdx++;
    } else if (shouldUseVoice) {
      filterParts.push(`[${inputIdx}:a]aresample=44100[narr]`);
      inputIdx++;
    }

    if (hasBgm) {
      const vol = composeState.bgMusicVolume ?? 0.3;
      filterParts.push(`[${inputIdx}:a]aresample=44100,volume=${vol}[bgm]`);
      inputIdx++;
    }

    let mixFilter = '';
    const mixInputs = [];
    if (shouldUseVoice) mixInputs.push('[narr]');
    if (hasBgm) mixInputs.push('[bgm]');

    if (mixInputs.length > 1) {
      mixFilter = `${filterParts.join(';')};${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=longest:dropout_transition=2[aout]`;
    } else {
      mixFilter = `${filterParts.join(';')};${mixInputs[0]}acopy[aout]`;
    }

    mixArgs.push('-filter_complex', mixFilter, '-map', '0:v', '-map', '[aout]');
    mixArgs.push('-c:v', 'copy', '-c:a', 'aac', '-shortest');
  } else {
    mixArgs.push('-c:v', 'copy', '-an');
  }

  mixArgs.push('output.mp4');
  await ffmpeg.exec(mixArgs);

  onProgress?.('正在导出...', 90);

  const data = await ffmpeg.readFile('output.mp4');
  const blob = new Blob([data.buffer], { type: 'video/mp4' });

  onProgress?.('合成完成！', 100);
  return blob;
}

async function composeWithConcat(ffmpeg, imageFiles, durationPerPanel, w, h, fps, hasSubtitles) {
  let concatContent = imageFiles.map((f, i) => {
    return `file '${f.name}.${f.ext}'\nduration ${durationPerPanel[i]}`;
  }).join('\n');
  const last = imageFiles[imageFiles.length - 1];
  concatContent += `\nfile '${last.name}.${last.ext}'`;
  await ffmpeg.writeFile('concat.txt', concatContent);

  const vfFilter = hasSubtitles
    ? `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black,subtitles=subtitles.srt:force_style='FontName=Noto Sans CJK SC,FontSize=24,PrimaryColour=&HFFFFFF,OutlineColour=&H80000000,Outline=2'`
    : `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black`;

  const args = ['-f', 'concat', '-safe', '0', '-i', 'concat.txt'];
  args.push('-vf', vfFilter, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(fps), '-preset', 'fast', '-an', 'slideshow.mp4');
  await ffmpeg.exec(args);
}

async function composeWithTransitions(ffmpeg, imageFiles, durationPerPanel, transition, transitionDuration, w, h, fps, hasSubtitles) {
  const scaledFiles = [];
  for (let i = 0; i < imageFiles.length; i++) {
    const f = imageFiles[i];
    const outName = `scaled_${String(i).padStart(4, '0')}.mp4`;
    const dur = durationPerPanel[i];
    const vf = `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black`;
    const args = ['-loop', '1', '-i', `${f.name}.${f.ext}`, '-t', String(dur), '-vf', vf, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(fps), '-preset', 'fast', '-an', outName];
    await ffmpeg.exec(args);
    scaledFiles.push(outName);
  }

  if (scaledFiles.length === 1) {
    await ffmpeg.exec(['-i', scaledFiles[0], '-c', 'copy', 'transitioned.mp4']);
    return;
  }

  const xfadeFilter = buildXfadeFilterChain(scaledFiles.length, durationPerPanel, transition.ffmpeg, transitionDuration);
  const inputArgs = scaledFiles.flatMap(f => ['-i', f]);
  const args = [...inputArgs, '-filter_complex', xfadeFilter, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', 'transitioned_no_sub.mp4'];
  await ffmpeg.exec(args);

  if (hasSubtitles) {
    const subArgs = ['-i', 'transitioned_no_sub.mp4', '-vf', `subtitles=subtitles.srt:force_style='FontName=Noto Sans CJK SC,FontSize=24,PrimaryColour=&HFFFFFF,OutlineColour=&H80000000,Outline=2'`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-an', 'transitioned.mp4'];
    await ffmpeg.exec(subArgs);
  } else {
    await ffmpeg.exec(['-i', 'transitioned_no_sub.mp4', '-c', 'copy', 'transitioned.mp4']);
  }
}

function buildXfadeFilterChain(clipCount, durations, xfadeTransition, transDur) {
  const filters = [];
  let offset = durations[0] - transDur;

  for (let i = 0; i < clipCount - 1; i++) {
    const inputA = i === 0 ? `[${i}:v]` : `[v${i - 1}]`;
    const inputB = `[${i + 1}:v]`;
    const output = i === clipCount - 2 ? '[vout]' : `[v${i}]`;

    filters.push(`${inputA}${inputB}${xfadeTransition}=transition=${xfadeTransition.split('=')[1] || 'fade'}:duration=${transDur}:offset=${offset}${output}`);

    if (i < clipCount - 2) {
      offset += durations[i + 1] - transDur;
    }
  }

  return filters.join(';') + ';[vout]copy[vfinal]';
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

export async function generateVideoClip(imageUrl, prompt, options = {}) {
  const videoConfig = getVideoConfig();
  if (!videoConfig.provider || !videoConfig.apiKey) {
    throw new Error('请先配置视频 API 供应商');
  }

  const result = await submitVideoAndPoll(prompt || 'cinematic motion, smooth camera', {
    imageUrl,
    duration: options.duration || 3,
    aspectRatio: options.aspectRatio || '9:16',
    ...options,
  }, options.onProgress);

  return result;
}

export async function generateVideoFromPanels(panels, options = {}) {
  const videoConfig = getVideoConfig();
  if (!videoConfig.provider) {
    throw new Error('请先配置视频 API 供应商');
  }

  const results = [];
  for (let i = 0; i < panels.length; i++) {
    const panel = panels[i];
    const prompt = panel.prompt || `镜头${i + 1}: ${panel.description || ''}`;
    const result = await submitVideoAndPoll(prompt, {
      imageUrl: panel.imageUrl || options.imageUrl,
      duration: panel.duration || options.duration || 3,
      aspectRatio: options.aspectRatio || '16:9',
      ...options,
    }, options.onProgress);
    results.push(result);
  }

  return results;
}

export async function exportProjectAsVideo() {
  const proj = getCurrentProject();
  if (!proj) throw new Error('请先选择项目');

  const blob = await composeVideo(proj.id, (msg, pct) => {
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
  const token = localStorage.getItem('studgoon_auth_token') || '';
  const authHeaders = token ? { 'Authorization': `Bearer ${token}` } : {};
  const submit = await fetch(`${backend.replace(/\/+$/, '')}/api/render/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({ projectId: proj.id, profile: getComposeState().outputProfile }),
  });
  if (!submit.ok) throw new Error(`后端渲染任务创建失败 (${submit.status})`);
  const { job } = await submit.json();
  onProgress?.('云端渲染排队中...', 20);
  let status = job;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 800));
    const poll = await fetch(`${backend.replace(/\/+$/, '')}/api/render/jobs/${job.id}`, {
      headers: { ...authHeaders },
    });
    if (!poll.ok) continue;
    status = (await poll.json()).job;
    onProgress?.(`云端渲染中... ${status.progress || 0}%`, Math.min(90, status.progress || 0));
    if (status.status === 'completed') break;
  }
  return status;
}

export function generateSrtContent(panels, durationPerPanel) {
  if (!panels?.length) return '';
  const lines = [];
  let timeOffset = 0;
  for (let i = 0; i < panels.length; i++) {
    const panel = panels[i];
    const dur = durationPerPanel?.[i] || panel.duration || 3;
    const text = (panel.description || panel.dialogue || '').replace(/'/g, "'").replace(/\n/g, ' ');
    if (!text.trim()) { timeOffset += dur; continue; }
    lines.push(String(i + 1));
    lines.push(`${formatSrtTime(timeOffset)} --> ${formatSrtTime(timeOffset + dur)}`);
    lines.push(text);
    lines.push('');
    timeOffset += dur;
  }
  return lines.join('\n');
}

export function exportSrtFile(panels, durationPerPanel, filename) {
  const content = generateSrtContent(panels, durationPerPanel);
  if (!content) return;
  const proj = getCurrentProject();
  const name = filename || `${proj?.name || 'studgoon'}_subtitles.srt`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function generateVttContent(panels, durationPerPanel) {
  if (!panels?.length) return '';
  const lines = ['WEBVTT', ''];
  let timeOffset = 0;
  for (let i = 0; i < panels.length; i++) {
    const panel = panels[i];
    const dur = durationPerPanel?.[i] || panel.duration || 3;
    const text = (panel.description || panel.dialogue || '').replace(/'/g, "'").replace(/\n/g, ' ');
    if (!text.trim()) { timeOffset += dur; continue; }
    lines.push(String(i + 1));
    const startVtt = formatSrtTime(timeOffset).replace(',', '.');
    const endVtt = formatSrtTime(timeOffset + dur).replace(',', '.');
    lines.push(`${startVtt} --> ${endVtt}`);
    lines.push(text);
    lines.push('');
    timeOffset += dur;
  }
  return lines.join('\n');
}

export function exportVttFile(panels, durationPerPanel, filename) {
  const content = generateVttContent(panels, durationPerPanel);
  if (!content) return;
  const proj = getCurrentProject();
  const name = filename || `${proj?.name || 'studgoon'}_subtitles.vtt`;
  const blob = new Blob([content], { type: 'text/vtt;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getOutputFormats() {
  return [
    { id: 'mp4_720p', label: 'MP4 720p', width: 1280, height: 720, ext: 'mp4' },
    { id: 'mp4_1080p', label: 'MP4 1080p', width: 1920, height: 1080, ext: 'mp4' },
    { id: 'mp4_9_16', label: 'MP4 竖屏 9:16', width: 1080, height: 1920, ext: 'mp4' },
    { id: 'mp4_3_4', label: 'MP4 3:4', width: 1080, height: 1440, ext: 'mp4' },
    { id: 'webm', label: 'WebM', width: 1920, height: 1080, ext: 'webm' },
    { id: 'gif', label: 'GIF 动图', width: 480, height: 270, ext: 'gif' },
  ];
}
