// Telegram 메시지에서 URL 배열 추출 (중복 제거, 순서 유지)
const URL_RE = /\bhttps?:\/\/[^\s<>()]+/gi;

export function extractUrls(message) {
  const text = message?.text ?? message?.caption ?? '';
  const entities = message?.entities ?? message?.caption_entities ?? [];
  const urls = [];

  for (const e of entities) {
    if (e.type === 'text_link' && e.url) {
      urls.push(e.url);
    } else if (e.type === 'url') {
      urls.push(text.slice(e.offset, e.offset + e.length));
    }
  }

  // 정규식 폴백은 항상 실행: entities에 url/text_link 타입이 없어도
  // 평문 URL을 놓치지 않는다. 중복은 아래 Set에서 제거된다.
  if (text) {
    const m = text.match(URL_RE);
    if (m) urls.push(...m);
  }

  return [...new Set(urls.map((u) => u.trim()))];
}
