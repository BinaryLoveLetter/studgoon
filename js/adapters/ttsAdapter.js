import { TTS_PROVIDERS } from '../providers/tts.js';

const TTS_CONFIG_KEY = 'studgoon_tts_config';

export function getTTSConfig() {
  const raw = localStorage.getItem(TTS_CONFIG_KEY);
  let localConfig = {};
  if (raw) {
    try { localConfig = JSON.parse(raw); } catch (e) {}
  }
  return {
    provider: localConfig.provider || 'browser',
    apiKey: localConfig.apiKey || '',
    apiUrl: localConfig.apiUrl || '',
    voice: localConfig.voice || '',
    model: localConfig.model || '',
    corsProxy: localConfig.corsProxy || '',
    ...localConfig,
  };
}

export function saveTTSConfig(config) {
  const current = getTTSConfig();
  localStorage.setItem(TTS_CONFIG_KEY, JSON.stringify({ ...current, ...config }));
}

export function getTTSStatus() {
  const config = getTTSConfig();
  const provider = TTS_PROVIDERS[config.provider] || TTS_PROVIDERS.browser;
  return {
    configured: config.provider === 'browser' || config.provider === 'edge_tts' || !!config.apiKey,
    provider: config.provider,
    providerName: provider.name,
    providerIcon: provider.icon,
    voice: config.voice || provider.defaultVoice,
    capabilities: provider.capabilities,
  };
}

function buildUrl(baseUrl, endpoint, corsProxy) {
  const url = `${baseUrl}${endpoint}`.replace(/\/+/g, (m, offset) => offset === 0 ? m : '/');
  if (corsProxy) return `${corsProxy}${encodeURIComponent(url)}`;
  return url;
}

const TTS_ADAPTERS = {
  elevenlabs: {
    async submit(text, options, config, provider, fetchFn) {
      const voiceId = config.voice || provider.defaultVoice;
      const endpoint = provider.apiEndpoints.textToSpeech.replace('{voice_id}', voiceId);
      const url = buildUrl(config.apiUrl || provider.baseUrl, endpoint, config.corsProxy);
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      };
      const body = {
        text,
        model_id: config.model || provider.defaultModel,
        voice_settings: {
          stability: options.stability ?? 0.5,
          similarity_boost: options.similarityBoost ?? 0.75,
          style: options.style ?? 0,
          use_speaker_boost: true,
        },
      };
      const resp = await fetchFn(url, { method: 'POST', headers, body: JSON.stringify(body) }, 60000);
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        throw new Error(`ElevenLabs TTS 失败 (${resp.status}): ${t.slice(0, 200)}`);
      }
      const blob = await resp.blob();
      return { audioBlob: blob, format: 'mp3', provider: 'elevenlabs' };
    },
    async getVoices(config, provider, fetchFn) {
      const headers = { 'Authorization': `Bearer ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.voices, config.corsProxy);
      const resp = await fetchFn(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) return [];
      const data = await resp.json();
      return (data.voices || []).map(v => ({ id: v.voice_id, name: v.name, labels: v.labels }));
    },
  },
  fish_audio: {
    async submit(text, options, config, provider, fetchFn) {
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.tts, config.corsProxy);
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      };
      const body = {
        text,
        model_id: config.model || provider.defaultModel,
        voice_id: config.voice || '',
        format: options.format || 'mp3',
        bitrate: options.bitrate || '128k',
      };
      if (options.speed) body.speed = options.speed;
      const resp = await fetchFn(url, { method: 'POST', headers, body: JSON.stringify(body) }, 60000);
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        throw new Error(`Fish Audio TTS 失败 (${resp.status}): ${t.slice(0, 200)}`);
      }
      const blob = await resp.blob();
      return { audioBlob: blob, format: 'mp3', provider: 'fish_audio' };
    },
  },
  xfyun: {
    async submit(text, options, config, provider, fetchFn) {
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.tts, config.corsProxy);
      const parts = (config.apiKey || '').split(':');
      if (parts.length < 3) throw new Error('讯飞 API Key 格式应为 APPID:APIKey:APISecret');
      const [appId] = parts;
      const headers = { 'Content-Type': 'application/json' };
      const body = {
        app_id: appId,
        text,
        speaker: config.voice || provider.defaultVoice,
        format: options.format || 'mp3',
        speed: options.speed || 50,
        volume: options.volume || 50,
        pitch: options.pitch || 50,
      };
      const resp = await fetchFn(url, { method: 'POST', headers, body: JSON.stringify(body) }, 60000);
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        throw new Error(`讯飞 TTS 失败 (${resp.status}): ${t.slice(0, 200)}`);
      }
      const blob = await resp.blob();
      return { audioBlob: blob, format: 'mp3', provider: 'xfyun' };
    },
  },
  azure: {
    async submit(text, options, config, provider, fetchFn) {
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.tts, config.corsProxy);
      const headers = {
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': options.format || 'audio-16khz-128kbitrate-mono-mp3',
        'Authorization': `Bearer ${config.apiKey}`,
      };
      const voice = config.voice || provider.defaultVoice;
      const ssml = options.ssml || `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='zh-CN'>
    <voice name='${voice}'>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</voice>
  </speak>`;
      const resp = await fetchFn(url, { method: 'POST', headers, body: ssml }, 60000);
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        throw new Error(`Azure TTS 失败 (${resp.status}): ${t.slice(0, 200)}`);
      }
      const blob = await resp.blob();
      return { audioBlob: blob, format: 'mp3', provider: 'azure' };
    },
    async getVoices(config, provider, fetchFn) {
      const headers = { 'Authorization': `Bearer ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.voices, config.corsProxy);
      const resp = await fetchFn(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) return [];
      const data = await resp.json();
      return (Array.isArray(data) ? data : []).map(v => ({ id: v.ShortName, name: v.DisplayName, locale: v.Locale }));
    },
  },
  edge_tts: {
    async submit(text, options) {
      const voice = options.voice || 'zh-CN-XiaoxiaoNeural';
      const rate = options.rate || '+0%';
      const pitch = options.pitch || '+0Hz';
      const ssml = `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='zh-CN'>
    <voice name='${voice}'><prosody pitch='${pitch}' rate='${rate}'>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</prosody></voice>
  </speak>`;
      const url = 'https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1';
      const headers = {
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3',
        'User-Agent': 'Mozilla/5.0',
      };
      try {
        const resp = await fetch(`${url}?TrustedClientToken=6A5AA1D4EAFF4E9FB37E23D68491D6F4&ConnectionId=${crypto.randomUUID()}`, {
          method: 'POST',
          headers,
          body: ssml,
        });
        if (!resp.ok) throw new Error(`Edge TTS 请求失败 (${resp.status})`);
        const blob = await resp.blob();
        return { audioBlob: blob, format: 'mp3', provider: 'edge_tts' };
      } catch (err) {
        throw new Error(`Edge TTS 失败: ${err.message}。建议使用浏览器内置 TTS 或配置其他 TTS 供应商`);
      }
    },
  },
  volcengine: {
    async submit(text, options, config, provider, fetchFn) {
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.tts, config.corsProxy);
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      };
      const body = {
        text,
        speaker: config.voice || provider.defaultVoice,
        audio_config: {
          format: options.format || 'mp3',
          speed: options.speed || 1.0,
          volume: options.volume || 1.0,
        },
      };
      const resp = await fetchFn(url, { method: 'POST', headers, body: JSON.stringify(body) }, 60000);
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        throw new Error(`火山引擎 TTS 失败 (${resp.status}): ${t.slice(0, 200)}`);
      }
      const blob = await resp.blob();
      return { audioBlob: blob, format: 'mp3', provider: 'volcengine' };
    },
  },
  cosyvoice: {
    async submit(text, options, config, provider, fetchFn) {
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.tts, config.corsProxy);
      const headers = { 'Content-Type': 'application/json' };
      const body = {
        text,
        speaker: config.voice || provider.defaultVoice,
        speed: options.speed || 1.0,
      };
      if (options.referenceAudio) body.reference_audio = options.referenceAudio;
      const resp = await fetchFn(url, { method: 'POST', headers, body: JSON.stringify(body) }, 60000);
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        throw new Error(`CosyVoice TTS 失败 (${resp.status}): ${t.slice(0, 200)}`);
      }
      const blob = await resp.blob();
      return { audioBlob: blob, format: 'wav', provider: 'cosyvoice' };
    },
  },
  browser: {
    async submit(text, options) {
      return new Promise((resolve, reject) => {
        if (!('speechSynthesis' in window)) {
          reject(new Error('浏览器不支持语音合成'));
          return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = options.lang || 'zh-CN';
        utterance.rate = options.speed || 1.0;
        utterance.pitch = options.pitch || 1.0;
        if (options.voice) {
          const voices = window.speechSynthesis.getVoices();
          const found = voices.find(v => v.name === options.voice || v.voiceURI === options.voice);
          if (found) utterance.voice = found;
        }
        utterance.onend = () => resolve({ audioBlob: null, format: 'live', provider: 'browser' });
        utterance.onerror = (e) => reject(new Error('浏览器 TTS 失败: ' + e.error));
        window.speechSynthesis.speak(utterance);
      });
    },
  },
};

export async function submitTTSTask(text, options = {}, fetchFn) {
  const config = getTTSConfig();
  const provider = TTS_PROVIDERS[config.provider] || TTS_PROVIDERS.browser;
  const adapter = TTS_ADAPTERS[config.provider] || TTS_ADAPTERS.browser;

  if (adapter.submit.length <= 2) {
    return adapter.submit(text, options);
  }
  return adapter.submit(text, options, config, provider, fetchFn);
}

export async function getTTSVoices(providerId, fetchFn) {
  const config = getTTSConfig();
  const pid = providerId || config.provider;
  const provider = TTS_PROVIDERS[pid];
  const adapter = TTS_ADAPTERS[pid];

  if (!provider || !adapter?.getVoices) return [];
  return adapter.getVoices(config, provider, fetchFn);
}

export { TTS_ADAPTERS, TTS_CONFIG_KEY };
