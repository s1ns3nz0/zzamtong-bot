// arXiv 인리처. 인증 불필요 — export API가 제목·초록·저자를 준다(Atom XML).

const ARXIV_RE = /arxiv\.org\/(?:abs|pdf)\/(\d+\.\d+)/i;

// arxiv URL → id (버전 접미 vN 제거). 없으면 null
export function parseArxiv(url) {
  if (typeof url !== 'string') return null;
  const m = url.match(ARXIV_RE);
  return m ? m[1] : null;
}

function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? m[1].replace(/\s+/g, ' ').trim() : null;
}

export async function fetchArxiv(id) {
  try {
    const res = await fetch(`https://export.arxiv.org/api/query?id_list=${id}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) return null;
    const xml = await res.text();
    // 첫 <entry> 안에서 추출 (feed 레벨 title 배제)
    const entry = xml.match(/<entry>([\s\S]*?)<\/entry>/);
    if (!entry) return null;
    const e = entry[1];
    const authors = [...e.matchAll(/<name>([^<]+)<\/name>/g)].map((m) => m[1].trim());
    const title = tag(e, 'title');
    if (!title) return null;
    return {
      platform: 'arxiv',
      title,
      summary: tag(e, 'summary'),
      authors,
    };
  } catch {
    return null;
  }
}
