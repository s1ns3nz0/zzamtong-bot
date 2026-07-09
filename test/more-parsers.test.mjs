import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLobsters } from '../lib/lobsters.mjs';
import { parseArxiv } from '../lib/arxiv.mjs';
import { parseBluesky } from '../lib/bluesky.mjs';

// --- Lobsters ---
test('lobsters: /s/<id>/slug 에서 short_id', () => {
  assert.equal(parseLobsters('https://lobste.rs/s/txmyod/announcing_typescript_7_0'), 'txmyod');
});
test('lobsters: slug 없어도', () => {
  assert.equal(parseLobsters('https://lobste.rs/s/abc123'), 'abc123');
});
test('lobsters: 아닌 도메인 null', () => {
  assert.equal(parseLobsters('https://example.com/s/x'), null);
  assert.equal(parseLobsters(null), null);
});

// --- arXiv ---
test('arxiv: /abs/<id>', () => {
  assert.equal(parseArxiv('https://arxiv.org/abs/1706.03762'), '1706.03762');
});
test('arxiv: /pdf/<id>vN → 버전 제거', () => {
  assert.equal(parseArxiv('https://arxiv.org/pdf/1706.03762v5'), '1706.03762');
});
test('arxiv: 신형 id', () => {
  assert.equal(parseArxiv('https://arxiv.org/abs/2301.00001'), '2301.00001');
});
test('arxiv: 아닌 도메인 null', () => {
  assert.equal(parseArxiv('https://example.com/abs/1'), null);
  assert.equal(parseArxiv(''), null);
});

// --- Bluesky ---
test('bluesky: profile/<handle>/post/<rkey>', () => {
  assert.deepEqual(parseBluesky('https://bsky.app/profile/jay.bsky.team/post/3l6oveex3ii2l'), {
    handle: 'jay.bsky.team',
    rkey: '3l6oveex3ii2l',
  });
});
test('bluesky: handle이 did여도', () => {
  assert.deepEqual(parseBluesky('https://bsky.app/profile/did:plc:abc/post/xyz'), {
    handle: 'did:plc:abc',
    rkey: 'xyz',
  });
});
test('bluesky: 아닌 도메인 null', () => {
  assert.equal(parseBluesky('https://example.com/profile/a/post/b'), null);
  assert.equal(parseBluesky(null), null);
});
