import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readOffset, appendPending, readPending } from '../lib/state.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('offset 파일 없으면 0', () => {
  const dir = mkdtempSync(join(tmpdir(), 'st-'));
  assert.equal(readOffset(dir), 0);
  rmSync(dir, { recursive: true, force: true });
});

test('pending append 후 readPending 로 회수', () => {
  const dir = mkdtempSync(join(tmpdir(), 'st-'));
  appendPending(dir, { url: 'https://a.io', update_id: 5 });
  appendPending(dir, { url: 'https://b.io', update_id: 6 });
  const rows = readPending(dir);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].url, 'https://a.io');
  rmSync(dir, { recursive: true, force: true });
});
