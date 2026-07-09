// YouTube 인리처. 인증 불필요.
// 영상 자체·자막은 못 가져오지만(자막은 pot 토큰 필요), "글로 받을 수 있는 부분" =
// 제목·채널·길이·설명(shortDescription)은 무키로 확보 가능.

const YT_RE = /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})/i;

export function parseYouTubeId(url) {
  if (typeof url !== 'string') return null;
  const m = url.match(YT_RE);
  return m ? m[1] : null;
}

// JSON 문자열 이스케이프 해제 (\n, \", \/, \uXXXX)
export function decodeJsonString(raw) {
  try {
    return JSON.parse('"' + raw + '"');
  } catch {
    return raw;
  }
}

function extract(html, re) {
  const m = html.match(re);
  return m ? decodeJsonString(m[1]) : null;
}

export async function fetchYouTube(id) {
  try {
    // 1) oEmbed: 깨끗한 제목·채널
    const oe = await fetch(
      `https://www.youtube.com/oembed?url=https://youtu.be/${id}&format=json`
    );
    let title = null;
    let author = null;
    if (oe.ok) {
      const j = await oe.json();
      title = j.title ?? null;
      author = j.author_name ?? null;
    }
    // 2) watch 페이지: 설명·길이
    const res = await fetch(`https://www.youtube.com/watch?v=${id}`, {
      headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en' },
    });
    let description = null;
    let lengthSeconds = null;
    if (res.ok) {
      const html = await res.text();
      description = extract(html, /"shortDescription":"((?:\\.|[^"\\])*)"/);
      lengthSeconds = extract(html, /"lengthSeconds":"(\d+)"/);
      if (!title) title = extract(html, /"title":"((?:\\.|[^"\\])*)"/);
    }
    if (!title && !description) return null;
    return {
      platform: 'youtube',
      title,
      author,
      lengthSeconds: lengthSeconds ? Number(lengthSeconds) : null,
      description: description ? description.slice(0, 3000) : null,
    };
  } catch {
    return null;
  }
}
