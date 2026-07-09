import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReddit } from '../lib/reddit.mjs';

test('www reddit comments URL 파싱', () => {
  assert.deepEqual(
    parseReddit('https://www.reddit.com/r/programming/comments/1e8w9xk/some_title/'),
    { subreddit: 'programming', id: '1e8w9xk' }
  );
});

test('old.reddit + slug 없음', () => {
  assert.deepEqual(
    parseReddit('https://old.reddit.com/r/rust/comments/abc123'),
    { subreddit: 'rust', id: 'abc123' }
  );
});

test('www 없는 reddit.com', () => {
  assert.deepEqual(
    parseReddit('https://reddit.com/r/webdev/comments/zzz999/title'),
    { subreddit: 'webdev', id: 'zzz999' }
  );
});

test('comments 아닌 서브레딧 URL null', () => {
  assert.equal(parseReddit('https://www.reddit.com/r/rust/'), null);
});

test('reddit 아닌 도메인 null', () => {
  assert.equal(parseReddit('https://example.com/r/x/comments/1/'), null);
  assert.equal(parseReddit(''), null);
  assert.equal(parseReddit(null), null);
});
