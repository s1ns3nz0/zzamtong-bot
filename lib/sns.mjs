// SNS(현재 X/트위터) 링크 보강.
// X는 페이지가 JS 렌더라 WebFetch로 본문이 안 나온다.
// 신디케이션 엔드포인트(cdn.syndication.twimg.com)가 트윗 텍스트를 JSON으로 준다.

const TWEET_RE = /(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/i;

// 트윗 URL → status id (없으면 null)
export function parseTweetId(url) {
  if (typeof url !== 'string') return null;
  const m = url.match(TWEET_RE);
  return m ? m[1] : null;
}

// status id → {text, author, date} (실패 시 null)
export async function fetchTweet(id) {
  try {
    const u = `https://cdn.syndication.twimg.com/tweet-result?id=${id}&lang=en&token=a`;
    const res = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d || !d.text) return null;
    // 스레드 신호 감지 — 오탐 줄이려 텍스트 마커만 사용
    // (전체 스레드는 무인증으론 확보 불가 → 노트에 "원본 확인" 명시용)
    const maybeThread = /🧵|\b1\s*\/\s*\d|\(1\/|\bthread\b|스레드/i.test(d.text);
    return {
      text: d.text,
      author: d.user ? `${d.user.name} (@${d.user.screen_name})` : null,
      date: d.created_at ?? null,
      maybeThread,
    };
  } catch {
    return null;
  }
}
