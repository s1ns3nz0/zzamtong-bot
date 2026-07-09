import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseYouTubeId, decodeJsonString } from '../lib/youtube.mjs';

test('watch?v= 에서 id', () => {
  assert.equal(parseYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
});
test('youtu.be 단축 + 타임스탬프', () => {
  assert.equal(parseYouTubeId('https://youtu.be/dQw4w9WgXcQ?t=42'), 'dQw4w9WgXcQ');
});
test('shorts URL', () => {
  assert.equal(parseYouTubeId('https://www.youtube.com/shorts/abc123DEF45'), 'abc123DEF45');
});
test('m.youtube.com', () => {
  assert.equal(parseYouTubeId('https://m.youtube.com/watch?v=ZZZ_YYY-xx0&feature=share'), 'ZZZ_YYY-xx0');
});
test('유튜브 아니면 null', () => {
  assert.equal(parseYouTubeId('https://example.com/watch?v=x'), null);
  assert.equal(parseYouTubeId(''), null);
  assert.equal(parseYouTubeId(null), null);
});

test('decodeJsonString: 이스케이프 해제', () => {
  assert.equal(decodeJsonString('a\\nb'), 'a\nb');
  assert.equal(decodeJsonString('say \\"hi\\"'), 'say "hi"');
  assert.equal(decodeJsonString('link https:\\/\\/x.io'), 'link https://x.io');
});
