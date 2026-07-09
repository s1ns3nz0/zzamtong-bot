import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// last_result.txt 내용을 텔레그램 봇으로 전송.
// run.sh가 실행 끝에 호출한다. 내용 없으면 아무것도 안 보냄.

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
const CHAT_ID = env.TELEGRAM_CHAT_ID;

if (!TOKEN || !CHAT_ID) { console.error('notify: TOKEN/CHAT_ID 없음'); process.exit(1); }

let text = '';
try {
  text = readFileSync(join(DIR, 'last_result.txt'), 'utf8').trim();
} catch {}

if (!text) { console.log('notify: 보낼 내용 없음, 스킵'); process.exit(0); }

// 텔레그램 메시지 상한 4096자
if (text.length > 4000) text = text.slice(0, 3990) + '\n… (생략)';

const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ chat_id: CHAT_ID, text, disable_web_page_preview: true }),
});
const data = await res.json();
if (!data.ok) { console.error('notify: 전송 실패', data); process.exit(1); }
console.log('notify: 전송 완료');
