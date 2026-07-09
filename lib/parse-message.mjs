import { extractUrls } from './extract-urls.mjs';

// 텔레그램 메시지 1개 → {text, urls, photoFileId, mediaGroupId, document, video}
// text = 본문 또는 캡션 (자연어 지시 포함).
// photoFileId = photo 배열의 마지막(=최대 해상도) file_id.
// mediaGroupId = 앨범 묶음 id (여러 사진을 한 노트로 합칠 때 사용).
// document = 문서 파일(PDF 등) {file_id, file_name, mime_type}.
// video = 영상 파일 {file_id, file_name, duration}.
export function parseMessage(message) {
  const text = message?.text ?? message?.caption ?? '';
  const urls = extractUrls(message);
  const photos = message?.photo ?? [];
  const photoFileId = photos.length ? photos[photos.length - 1].file_id : null;
  const mediaGroupId = message?.media_group_id ?? null;

  const doc = message?.document;
  const document = doc
    ? { file_id: doc.file_id, file_name: doc.file_name ?? null, mime_type: doc.mime_type ?? null }
    : null;

  const vid = message?.video;
  const video = vid
    ? { file_id: vid.file_id, file_name: vid.file_name ?? null, duration: vid.duration ?? null }
    : null;

  return { text, urls, photoFileId, mediaGroupId, document, video };
}
