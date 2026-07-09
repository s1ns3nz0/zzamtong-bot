// Reddit 인리처. OAuth 필요 — REDDIT_CLIENT_ID/SECRET 있을 때만 작동.
// 없으면 collect가 이 인리처를 스킵하고, claude가 best-effort(대개 차단→배너).

const REDDIT_RE = /reddit\.com\/r\/([^/]+)\/comments\/([a-z0-9]+)/i;

// Reddit 댓글글 URL → {subreddit, id} (없으면 null)
export function parseReddit(url) {
  if (typeof url !== 'string') return null;
  const m = url.match(REDDIT_RE);
  return m ? { subreddit: m[1], id: m[2] } : null;
}

// OAuth client_credentials로 앱 전용 토큰 발급
async function getToken(clientId, secret) {
  const res = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${clientId}:${secret}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'zzamtong-bot/1.0',
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) return null;
  const d = await res.json();
  return d.access_token ?? null;
}

// {subreddit,id} + creds → {platform, title, selftext, author, comments[]} (실패 시 null)
export async function fetchReddit(parsed, { clientId, secret }) {
  try {
    const token = await getToken(clientId, secret);
    if (!token) return null;
    const res = await fetch(
      `https://oauth.reddit.com/r/${parsed.subreddit}/comments/${parsed.id}?limit=12&depth=1`,
      { headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'zzamtong-bot/1.0' } }
    );
    if (!res.ok) return null;
    const d = await res.json();
    const post = d?.[0]?.data?.children?.[0]?.data;
    if (!post) return null;
    const comments = (d?.[1]?.data?.children ?? [])
      .filter((c) => c.kind === 't1' && c.data?.body)
      .slice(0, 12)
      .map((c) => ({ author: c.data.author, text: c.data.body.slice(0, 600) }));
    return {
      platform: 'reddit',
      title: post.title ?? null,
      selftext: (post.selftext ?? '').slice(0, 2000),
      author: post.author ?? null,
      comments,
    };
  } catch {
    return null;
  }
}
