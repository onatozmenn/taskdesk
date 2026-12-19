// The kit's report as the import result lines (computerimport.ts resultsOf), cut at 500: never through an emoji. Its
// own file, because computerimport.test.ts needs symlinks this Windows run has no right to make.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'td-resultsof-'));
fs.mkdirSync(path.join(dir, 'data', 'events'), { recursive: true });
process.env.TASKDESK_DATA = path.join(dir, 'data');
process.env.HOME = dir;
process.env.TASKDESK_MOBILE = '0';
process.env.TASKDESK_CLAUDE = path.join(dir, 'no-claude');

const { resultsOf } = await import('./computerimport.ts');

test('a part detail cut at 500 keeps a whole emoji', () => {
  const [r] = resultsOf(['connectors'], { parts: { connectors: { state: 'failed', detail: `${'d'.repeat(499)}📅tail` } } }, {});
  assert.equal(r.state, 'failed');
  assert.equal(r.detail, `${'d'.repeat(499)}📅`);
});
