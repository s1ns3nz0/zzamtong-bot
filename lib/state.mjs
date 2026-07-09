import { readFileSync, appendFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const p = (dir, f) => join(dir, f);

export function readOffset(dir) {
  const f = p(dir, 'offset.txt');
  return existsSync(f) ? parseInt(readFileSync(f, 'utf8').trim() || '0', 10) : 0;
}

export function writeOffset(dir, offset) {
  writeFileSync(p(dir, 'offset.txt'), String(offset));
}

export function appendPending(dir, row) {
  appendFileSync(p(dir, 'pending.jsonl'), JSON.stringify(row) + '\n');
}

export function readPending(dir) {
  const f = p(dir, 'pending.jsonl');
  if (!existsSync(f)) return [];
  return readFileSync(f, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}
