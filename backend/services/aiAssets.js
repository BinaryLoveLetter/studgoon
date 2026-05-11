import { randomUUID } from 'crypto';
import { updateDb, readDb } from './store.js';

export async function enqueueLoraTraining(userId, input) {
  const job = {
    id: `lora_${Date.now()}_${randomUUID()}`,
    userId,
    status: 'coming_soon',
    progress: 0,
    input,
    message: 'LoRA 训练功能即将推出，敬请期待',
    createdAt: Date.now(),
  };
  await updateDb(db => {
    db.loraJobs.push(job);
  });
  return job;
}

export async function enqueueVoiceClone(userId, input) {
  const job = {
    id: `voice_${Date.now()}_${randomUUID()}`,
    userId,
    status: 'coming_soon',
    progress: 0,
    input,
    message: '语音克隆功能即将推出，敬请期待',
    createdAt: Date.now(),
  };
  await updateDb(db => {
    db.voiceJobs.push(job);
  });
  return job;
}

export function getAiJob(jobId) {
  const db = readDb();
  return db.loraJobs.find(j => j.id === jobId) || db.voiceJobs.find(j => j.id === jobId) || null;
}

export function runContinuityCheck({ bible, episodes = [] }) {
  const issues = [];
  const knownNames = new Set((bible?.characters || []).map(c => c.name));
  for (const ep of episodes) {
    for (const sc of (ep.scenes || [])) {
      for (const d of (sc.dialogues || [])) {
        if (d.character && knownNames.size > 0 && !knownNames.has(d.character)) {
          issues.push(`第${ep.episodeNumber}集出现圣经外角色: ${d.character}`);
        }
      }
    }
    if (!ep.hook || String(ep.hook).trim().length < 6) {
      issues.push(`第${ep.episodeNumber}集钩子偏弱`);
    }
  }
  return { ok: issues.length === 0, issues };
}
