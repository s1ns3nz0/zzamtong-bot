import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHnId, stripHtml, topComments } from '../lib/hn.mjs';

test('HN item URL에서 id 추출', () => {
  assert.equal(parseHnId('https://news.ycombinator.com/item?id=12345'), '12345');
});

test('쿼리 추가돼도 id 추출', () => {
  assert.equal(parseHnId('https://news.ycombinator.com/item?id=1&p=2'), '1');
});

test('HN 아닌 도메인 null', () => {
  assert.equal(parseHnId('https://example.com/item?id=5'), null);
});

test('item 아닌 HN URL null', () => {
  assert.equal(parseHnId('https://news.ycombinator.com/'), null);
  assert.equal(parseHnId(''), null);
  assert.equal(parseHnId(null), null);
});

test('stripHtml: 태그 제거 + 기본 엔티티 디코드', () => {
  assert.equal(stripHtml('<p>hi &gt; there &amp; &#x27;yo&#x27;</p>'), "hi > there & 'yo'");
});

test('topComments: 최상위 댓글 n개, 삭제글 제외, 600자 컷, author 포함', () => {
  const item = {
    children: [
      { author: 'a', text: '<p>first</p>', children: [{ author: 'x', text: 'reply' }] },
      { author: 'b', text: null }, // 삭제 → 제외
      { author: 'c', text: 'y'.repeat(700) },
      { author: 'd', text: 'short' },
    ],
  };
  const r = topComments(item, 2, 600);
  assert.equal(r.length, 2); // n=2
  assert.deepEqual(r[0], { author: 'a', text: 'first' }); // HTML 제거, 대댓글 무시
  assert.equal(r[1].author, 'c');
  assert.equal(r[1].text.length, 600); // 700→600 컷
});

test('children 없으면 빈 배열', () => {
  assert.deepEqual(topComments({}, 12, 600), []);
});
