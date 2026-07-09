import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMessage } from '../lib/parse-message.mjs';

test('텍스트 메시지: text와 urls 추출, 사진 없음', () => {
  const msg = {
    text: '이 글 좋다 https://a.io/x',
    entities: [{ type: 'url', offset: 7, length: 14 }],
  };
  const r = parseMessage(msg);
  assert.equal(r.text, '이 글 좋다 https://a.io/x');
  assert.deepEqual(r.urls, ['https://a.io/x']);
  assert.equal(r.photoFileId, null);
});

test('사진 메시지: caption을 text로, 가장 큰 사진 file_id 선택', () => {
  const msg = {
    caption: 'Investing 폴더에 넣어줘',
    photo: [
      { file_id: 'small', width: 90 },
      { file_id: 'mid', width: 320 },
      { file_id: 'large', width: 1280 },
    ],
  };
  const r = parseMessage(msg);
  assert.equal(r.text, 'Investing 폴더에 넣어줘');
  assert.equal(r.photoFileId, 'large'); // 배열 마지막 = 최대 해상도
  assert.deepEqual(r.urls, []);
});

test('caption 안의 URL도 추출', () => {
  const msg = {
    caption: '참고 https://b.io/y',
    caption_entities: [{ type: 'url', offset: 3, length: 14 }],
    photo: [{ file_id: 'p1', width: 100 }],
  };
  const r = parseMessage(msg);
  assert.deepEqual(r.urls, ['https://b.io/y']);
  assert.equal(r.photoFileId, 'p1');
});

test('빈 메시지: 전부 비어있음', () => {
  const r = parseMessage({});
  assert.equal(r.text, '');
  assert.deepEqual(r.urls, []);
  assert.equal(r.photoFileId, null);
});

test('media_group_id 노출 (앨범)', () => {
  const r = parseMessage({ media_group_id: '123', photo: [{ file_id: 'p' }] });
  assert.equal(r.mediaGroupId, '123');
  assert.equal(r.photoFileId, 'p');
});

test('document(PDF) 노출', () => {
  const r = parseMessage({
    document: { file_id: 'd1', file_name: 'paper.pdf', mime_type: 'application/pdf' },
  });
  assert.deepEqual(r.document, { file_id: 'd1', file_name: 'paper.pdf', mime_type: 'application/pdf' });
  assert.equal(r.video, null);
});

test('video 노출', () => {
  const r = parseMessage({ video: { file_id: 'v1', file_name: 'clip.mp4', duration: 30 } });
  assert.deepEqual(r.video, { file_id: 'v1', file_name: 'clip.mp4', duration: 30 });
});

test('일반 텍스트는 media/doc/video 전부 null', () => {
  const r = parseMessage({ text: 'hi' });
  assert.equal(r.mediaGroupId, null);
  assert.equal(r.document, null);
  assert.equal(r.video, null);
});
