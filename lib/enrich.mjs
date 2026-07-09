// URL 인리치 디스패처.
// 플랫폼별 인리처를 등록. 각 인리처는 match(url) + 필요한 .env 키를 선언한다.
// 키가 다 있으면 인증 fetch로 본문을 확보해 반환, 없으면 null(→ claude가 best-effort).

import { parseTweetId, fetchTweet } from './sns.mjs';
import { parseHnId, fetchHn } from './hn.mjs';
import { parseReddit, fetchReddit } from './reddit.mjs';
import { parseLobsters, fetchLobsters } from './lobsters.mjs';
import { parseArxiv, fetchArxiv } from './arxiv.mjs';
import { parseBluesky, fetchBluesky } from './bluesky.mjs';
import { parseYouTubeId, fetchYouTube } from './youtube.mjs';

const enrichers = [
  {
    name: 'x',
    requiredEnv: [], // 인증 불필요
    match: (url) => parseTweetId(url),
    run: (id) => fetchTweet(id),
  },
  {
    name: 'hn',
    requiredEnv: [], // 인증 불필요
    match: (url) => parseHnId(url),
    run: (id) => fetchHn(id),
  },
  {
    name: 'reddit',
    requiredEnv: ['REDDIT_CLIENT_ID', 'REDDIT_CLIENT_SECRET'],
    match: (url) => parseReddit(url),
    run: (parsed, env) =>
      fetchReddit(parsed, { clientId: env.REDDIT_CLIENT_ID, secret: env.REDDIT_CLIENT_SECRET }),
  },
  {
    name: 'lobsters',
    requiredEnv: [],
    match: (url) => parseLobsters(url),
    run: (id) => fetchLobsters(id),
  },
  {
    name: 'arxiv',
    requiredEnv: [],
    match: (url) => parseArxiv(url),
    run: (id) => fetchArxiv(id),
  },
  {
    name: 'bluesky',
    requiredEnv: [],
    match: (url) => parseBluesky(url),
    run: (parsed) => fetchBluesky(parsed),
  },
  {
    name: 'youtube',
    requiredEnv: [],
    match: (url) => parseYouTubeId(url),
    run: (id) => fetchYouTube(id),
  },
];

const hasEnv = (keys, env) => keys.every((k) => env[k]);

// url → {url, platform, ...} 또는 null
export async function enrichUrl(url, env) {
  for (const e of enrichers) {
    const matched = e.match(url);
    if (!matched) continue;
    if (!hasEnv(e.requiredEnv, env)) return null; // 키 없음 → 인리치 안 함
    const result = await e.run(matched, env);
    return result ? { url, ...result } : null;
  }
  return null;
}
