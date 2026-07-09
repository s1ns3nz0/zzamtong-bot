import { extractUrls } from './extract-urls.mjs';

// 텔레그램 메시지 1개 → {text, urls, photoFileId}
// text = 본문 또는 사진 캡션 (자연어 지시 포함).
// photoFileId = photo 배열의 마지막(=최대 해상도) file_id, 없으면 null.
export function parseMessage(message) {
  const text = message?.text ?? message?.caption ?? '';
  const urls = extractUrls(message);
  const photos = message?.photo ?? [];
  const photoFileId = photos.length ? photos[photos.length - 1].file_id : null;
  return { text, urls, photoFileId };
}
