import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';
import { parseMessage } from './lib/parse-message.mjs';
import { enrichUrl } from './lib/enrich.mjs';
import { readOffset, writeOffset, appendPending } from './lib/state.mjs';

// .env 로드 (의존성 없이 직접 파싱)
function loadEnv(dir) {
  const env = {};
  try {
    for (const line of readFileSync(join(dir, '.env'), 'utf8').split('\n')) {
      const m = line.match(/^([A-Z_]+)=(.*)$/);
      if (m) env[m[1]] = m[2];
    }
  } catch {}
  return { ...env, ...process.env };
}

const DIR = dirname(fileURLToPath(import.meta.url));
const env = loadEnv(DIR);
const TOKEN = env.TELEGRAM_TOKEN;
const CHAT_ID = String(env.TELEGRAM_CHAT_ID);
const VAULT_DIR = env.VAULT_DIR;

if (!TOKEN) { console.error('TELEGRAM_TOKEN 없음'); process.exit(1); }
if (!VAULT_DIR) { console.error('VAULT_DIR 없음'); process.exit(1); }

const ATTACH_DIR = join(VAULT_DIR, '_attachments');
const safe = (s) => (s || 'file').replace(/[^\w.\-가-힣]+/g, '_').slice(0, 80);

// 텔레그램 파일 다운로드 → vault _attachments/에 저장, 저장된 파일명 반환 (실패 null)
async function downloadTgFile(fileId, preferredName) {
  const info = await (await fetch(`https://api.telegram.org/bot${TOKEN}/getFile?file_id=${fileId}`)).json();
  if (!info.ok) { console.error('getFile 실패', info); return null; }
  const filePath = info.result.file_path;
  const bin = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${filePath}`);
  const buf = Buffer.from(await bin.arrayBuffer());
  const ext = extname(filePath) || '.bin';
  const name = preferredName.includes('.') ? preferredName : preferredName + ext;
  mkdirSync(ATTACH_DIR, { recursive: true });
  writeFileSync(join(ATTACH_DIR, name), buf);
  return name;
}

const offset = readOffset(DIR);
const url = `https://api.telegram.org/bot${TOKEN}/getUpdates?offset=${offset + 1}&timeout=0`;
const res = await fetch(url);
const data = await res.json();
if (!data.ok) { console.error('getUpdates 실패', data); process.exit(1); }

const newEntry = (u, text, urls) => ({
  text,
  urls: [...urls],
  images: [],
  files: [],
  video: null,
  enriched: [],
  msg_date: u.message?.date ?? u.channel_post?.date,
  update_id: u.update_id,
});

let maxId = offset;
const groups = new Map(); // media_group_id → entry (앨범 합치기)
const entries = [];

for (const u of data.result) {
  maxId = Math.max(maxId, u.update_id);
  const msg = u.message ?? u.channel_post;
  if (!msg || String(msg.chat?.id) !== CHAT_ID) continue; // 타인 필터

  const p = parseMessage(msg);

  // 앨범이면 같은 그룹 엔트리에 합치고, 아니면 새 엔트리
  let entry;
  if (p.mediaGroupId && groups.has(p.mediaGroupId)) {
    entry = groups.get(p.mediaGroupId);
    if (p.text && !entry.text) entry.text = p.text;
    for (const link of p.urls) if (!entry.urls.includes(link)) entry.urls.push(link);
  } else {
    entry = newEntry(u, p.text, p.urls);
    entries.push(entry);
    if (p.mediaGroupId) groups.set(p.mediaGroupId, entry);
  }

  // 사진
  if (p.photoFileId) {
    const name = await downloadTgFile(p.photoFileId, String(u.update_id));
    if (name) entry.images.push(name);
  }
  // 문서: PDF·텍스트만 다운로드, 그 외는 메타만
  if (p.document) {
    const mime = p.document.mime_type ?? '';
    const isReadable = mime === 'application/pdf' || mime.startsWith('text/');
    if (isReadable) {
      const name = await downloadTgFile(p.document.file_id, `${u.update_id}-${safe(p.document.file_name)}`);
      entry.files.push({ name, kind: mime === 'application/pdf' ? 'pdf' : 'text' });
    } else {
      entry.files.push({ name: p.document.file_name, kind: 'other', downloaded: false });
    }
  }
  // 영상: 다운로드 안 함(용량·자막 불가) — 메타만
  if (p.video) {
    entry.video = { name: p.video.file_name, duration: p.video.duration };
  }
}

let added = 0;
for (const e of entries) {
  // URL 인리치 (X/HN/Reddit 등 본문 미리 확보)
  for (const link of e.urls) {
    const en = await enrichUrl(link, env);
    if (en) e.enriched.push(en);
  }
  // 아무 내용 없으면 스킵
  if (!e.text && !e.urls.length && !e.images.length && !e.files.length && !e.video) continue;
  appendPending(DIR, e);
  added++;
}

if (maxId > offset) writeOffset(DIR, maxId);
console.log(`collect: ${data.result.length} updates, ${added} messages added, offset→${maxId}`);
