// Hacker News 인리처. 인증 불필요 — Algolia API가 글+댓글트리를 한 번에 준다.

const HN_RE = /news\.ycombinator\.com\/item\?id=(\d+)/i;

// HN item URL → id (없으면 null)
export function parseHnId(url) {
  if (typeof url !== 'string') return null;
  const m = url.match(HN_RE);
  return m ? m[1] : null;
}

// HTML 태그 제거 + 기본 엔티티 디코드
export function stripHtml(s) {
  if (!s) return '';
  return s
    .replace(/<[^>]+>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .trim();
}

// 최상위 댓글 n개 (삭제글 제외, 각 len자 컷, 대댓글 무시)
export function topComments(item, n = 12, len = 600) {
  const kids = item?.children ?? [];
  return kids
    .filter((c) => c && c.text)
    .slice(0, n)
    .map((c) => ({ author: c.author, text: stripHtml(c.text).slice(0, len) }));
}

// id → {platform, title, article_url, author, points, text, comments[]} (실패 시 null)
export async function fetchHn(id) {
  try {
    const res = await fetch(`https://hn.algolia.com/api/v1/items/${id}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d) return null;
    return {
      platform: 'hn',
      title: d.title ?? null,
      article_url: d.url ?? null, // 외부 링크 (Ask/Show HN이면 null)
      author: d.author ?? null,
      points: d.points ?? null,
      text: stripHtml(d.text ?? ''), // 글 본문 (Ask HN 등)
      comments: topComments(d, 12, 600),
    };
  } catch {
    return null;
  }
}
