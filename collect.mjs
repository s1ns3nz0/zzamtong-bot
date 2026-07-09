import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';
import { parseMessage } from './lib/parse-message.mjs';
import { parseTweetId, fetchTweet } from './lib/sns.mjs';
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

// 텔레그램 사진 다운로드 → vault _attachments/<update_id>.<ext> 저장, 파일명 반환
async function downloadPhoto(fileId, updateId) {
  const info = await (await fetch(`https://api.telegram.org/bot${TOKEN}/getFile?file_id=${fileId}`)).json();
  if (!info.ok) { console.error('getFile 실패', info); return null; }
  const filePath = info.result.file_path; // 예: photos/file_123.jpg
  const bin = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${filePath}`);
  const buf = Buffer.from(await bin.arrayBuffer());
  const ext = extname(filePath) || '.jpg';
  const name = `${updateId}${ext}`;
  mkdirSync(ATTACH_DIR, { recursive: true });
  writeFileSync(join(ATTACH_DIR, name), buf);
  return name;
}

const offset = readOffset(DIR);
const url = `https://api.telegram.org/bot${TOKEN}/getUpdates?offset=${offset + 1}&timeout=0`;
const res = await fetch(url);
const data = await res.json();
if (!data.ok) { console.error('getUpdates 실패', data); process.exit(1); }

let maxId = offset;
let added = 0;
for (const u of data.result) {
  maxId = Math.max(maxId, u.update_id);
  const msg = u.message ?? u.channel_post;
  if (!msg || String(msg.chat?.id) !== CHAT_ID) continue; // 타인 필터

  const { text, urls, photoFileId } = parseMessage(msg);
  let image = null;
  if (photoFileId) image = await downloadPhoto(photoFileId, u.update_id);

  // 아무 내용 없으면 스킵
  if (!text && urls.length === 0 && !image) continue;

  // X/트위터 링크는 본문이 JS 렌더라 미리 신디케이션으로 본문 확보
  const sns = [];
  for (const link of urls) {
    const id = parseTweetId(link);
    if (!id) continue;
    const tw = await fetchTweet(id);
    if (tw) sns.push({ url: link, platform: 'x', ...tw });
  }

  appendPending(DIR, { text, urls, image, sns, msg_date: msg.date, update_id: u.update_id });
  added++;
}
if (maxId > offset) writeOffset(DIR, maxId);
console.log(`collect: ${data.result.length} updates, ${added} messages added, offset→${maxId}`);
