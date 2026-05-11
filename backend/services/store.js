import fs from 'fs';
import path from 'path';

const DB_FILE = path.resolve(process.env.STUDGOON_DB_FILE || path.join(process.cwd(), 'backend/data/db.json'));

const DEFAULT_DB = {
  users: [],
  sessions: [],
  subscriptions: [],
  usage: {},
  projects: {},
  comments: {},
  versions: {},
  renderJobs: [],
  marketplaceItems: [],
  loraJobs: [],
  voiceJobs: [],
  webhooks: [],
};

function ensureFile() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
  }
}

export function readDb() {
  ensureFile();
  try {
    const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    return { ...DEFAULT_DB, ...data };
  } catch {
    return { ...DEFAULT_DB };
  }
}

export function writeDb(next) {
  ensureFile();
  fs.writeFileSync(DB_FILE, JSON.stringify(next, null, 2), 'utf8');
}

let writeQueue = Promise.resolve();

export function updateDb(mutator) {
  const runWrite = () => {
    const db = readDb();
    mutator(db);
    writeDb(db);
    return db;
  };
  writeQueue = writeQueue.catch(() => undefined).then(runWrite);
  return writeQueue;
}
