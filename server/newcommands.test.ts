// The command list shown before ticking Connectors (computerimport.ts `newCommands`), cut at 300: never through an
// emoji. Its own file, because computerimport.test.ts needs symlinks this Windows run has no right to make.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'td-newcmds-'));
fs.mkdirSync(path.join(dir, 'data', 'events'), { recursive: true });
process.env.TASKDESK_DATA = path.join(dir, 'data');
process.env.HOME = dir;
process.env.TASKDESK_MOBILE = '0';
process.env.TASKDESK_CLAUDE = path.join(dir, 'no-claude');

const { newCommands } = await import('./computerimport.ts');

test('a connector command line cut at 300 keeps a whole emoji', () => {
  const [long] = newCommands({ long: [`${'ab '.repeat(97)}a📅tail`] });
  assert.ok(!/[\uD800-\uDBFF]/.test(long), long);
});
