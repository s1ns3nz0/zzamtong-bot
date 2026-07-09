// Bluesky 인리처. 인증 불필요 — 공개 AppView API.
// URL(bsky.app/profile/<handle>/post/<rkey>) → 핸들 해석(DID) → getPostThread.

const BSKY_RE = /bsky\.app\/profile\/([^/]+)\/post\/([a-z0-9]+)/i;

export function parseBluesky(url) {
  if (typeof url !== 'string') return null;
  const m = url.match(BSKY_RE);
  return m ? { handle: m[1], rkey: m[2] } : null;
}

const API = 'https://public.api.bsky.app/xrpc';

async function resolveDid(handle) {
  if (handle.startsWith('did:')) return handle;
  const res = await fetch(`${API}/com.atproto.identity.resolveHandle?handle=${handle}`);
  if (!res.ok) return null;
  const d = await res.json();
  return d.did ?? null;
}

export async function fetchBluesky(parsed) {
  try {
    const did = await resolveDid(parsed.handle);
    if (!did) return null;
    const uri = `at://${did}/app.bsky.feed.post/${parsed.rkey}`;
    const res = await fetch(`${API}/app.bsky.feed.getPostThread?uri=${encodeURIComponent(uri)}&depth=1`);
    if (!res.ok) return null;
    const d = await res.json();
    const post = d?.thread?.post;
    if (!post?.record) return null;
    const replies = (d.thread.replies ?? [])
      .filter((r) => r?.post?.record?.text)
      .slice(0, 8)
      .map((r) => ({ author: r.post.author?.handle, text: r.post.record.text.slice(0, 600) }));
    return {
      platform: 'bluesky',
      text: post.record.text ?? '',
      author: post.author ? `${post.author.displayName ?? ''} (@${post.author.handle})` : null,
      date: post.record.createdAt ?? null,
      comments: replies,
    };
  } catch {
    return null;
  }
}
