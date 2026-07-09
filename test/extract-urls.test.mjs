import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractUrls } from '../lib/extract-urls.mjs';

test('entities type:url 에서 원문 URL 추출', () => {
  const msg = {
    text: '이거 봐 https://example.com/a 좋음',
    entities: [{ type: 'url', offset: 5, length: 21 }],
  };
  assert.deepEqual(extractUrls(msg), ['https://example.com/a']);
});

test('entities type:text_link 의 url 필드 추출', () => {
  const msg = {
    text: '숨은 링크',
    entities: [{ type: 'text_link', offset: 0, length: 5, url: 'https://example.com/b' }],
  };
  assert.deepEqual(extractUrls(msg), ['https://example.com/b']);
});

test('entities 없으면 정규식 폴백', () => {
  const msg = { text: 'http://foo.io/x 랑 https://bar.io/y' };
  assert.deepEqual(extractUrls(msg), ['http://foo.io/x', 'https://bar.io/y']);
});

test('URL 없으면 빈 배열', () => {
  assert.deepEqual(extractUrls({ text: '그냥 잡담' }), []);
});

test('한 메시지 여러 URL 중복 제거', () => {
  const msg = {
    text: 'https://x.io a https://x.io b',
    entities: [
      { type: 'url', offset: 0, length: 12 },
      { type: 'url', offset: 15, length: 12 },
    ],
  };
  assert.deepEqual(extractUrls(msg), ['https://x.io']);
});

test('text 없는 메시지도 안전', () => {
  assert.deepEqual(extractUrls({}), []);
});
