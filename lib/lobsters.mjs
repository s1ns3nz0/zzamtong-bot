// Lobsters 인리처. 인증 불필요 — /s/<id>.json이 글+댓글을 준다.
import { stripHtml } from './hn.mjs';

const LOB_RE = /lobste\.rs\/s\/([a-z0-9]+)/i;

export function parseLobsters(url) {
  if (typeof url !== 'string') return null;
  const m = url.match(LOB_RE);
  return m ? m[1] : null;
}

export async function fetchLobsters(id) {
  try {
    const res = await fetch(`https://lobste.rs/s/${id}.json`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d || !d.title) return null;
    const comments = (d.comments ?? [])
      .filter((c) => c && c.comment)
      .slice(0, 12)
      .map((c) => ({ author: c.commenting_user, text: stripHtml(c.comment).slice(0, 600) }));
    return {
      platform: 'lobsters',
      title: d.title,
      article_url: d.url || null,
      comments,
    };
  } catch {
    return null;
  }
}
