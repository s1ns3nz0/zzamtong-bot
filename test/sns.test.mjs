import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTweetId } from '../lib/sns.mjs';

test('x.com status URL에서 id 추출', () => {
  assert.equal(parseTweetId('https://x.com/jack/status/20'), '20');
});

test('twitter.com + 쿼리스트링', () => {
  assert.equal(parseTweetId('https://twitter.com/user/status/12345?s=20&t=abc'), '12345');
});

test('mobile.twitter.com도 처리', () => {
  assert.equal(parseTweetId('https://mobile.twitter.com/a/status/999'), '999');
});

test('트윗 아닌 X 프로필 URL은 null', () => {
  assert.equal(parseTweetId('https://x.com/jack'), null);
});

test('X/트위터 아닌 도메인은 null', () => {
  assert.equal(parseTweetId('https://example.com/user/status/5'), null);
});

test('빈 값/비문자열 안전', () => {
  assert.equal(parseTweetId(''), null);
  assert.equal(parseTweetId(null), null);
  assert.equal(parseTweetId(undefined), null);
});
