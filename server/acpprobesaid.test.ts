// probe (acpprobe.ts): the first line of a sign-in check's output, cut at 200 for the error shown, never through an
// emoji. TASKDESK_ACP_<ID>_BIN points the agent at this Node, so the "agent" is a short script and nothing is installed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'td-acpsaid-'));
fs.mkdirSync(path.join(dir, 'data', 'events'), { recursive: true });
process.env.TASKDESK_DATA = path.join(dir, 'data');
process.env.HOME = dir;
process.env.TASKDESK_MOBILE = '0';
process.env.TASKDESK_CLAUDE = path.join(dir, 'no-claude');
delete process.env.TASKDESK_MODE;
process.env.TASKDESK_ACP_OPENCODE_SAID_BIN = process.execPath;

const { probe } = await import('./acpprobe.ts');
const { agentSpec } = await import('./acpagents.ts');

test('the first line of a failed sign-in check cut at 200 keeps a whole emoji', async () => {
  const spec = { ...agentSpec('opencode')!, id: 'opencode-said', status: ['-e', "process.stdout.write('x'.repeat(199) + '📅tail'); process.exit(1)"] };
  const r = await probe(spec, null);
  assert.equal(r.ok, false);
  assert.equal(r.error, 'x'.repeat(199));
  assert.ok(!/[\uD800-\uDBFF]/.test(r.error ?? ''), 'no half of a surrogate pair');
});

test('the error of an agent that cannot start, cut at 200, keeps a whole emoji', async () => {
  const { forgetProbe } = await import('./acpprobe.ts');
  const base = agentSpec('opencode')!;
  const id = 'opencode-prefix';
  process.env[`TASKDESK_ACP_${id.toUpperCase().replace(/-/g, '_')}_BIN`] = process.execPath;
  // The session start fails with its own stderr; the message around it is measured first, so the emoji sits right at 200.
  const spec = { ...base, id, status: ['-e', 'process.exit(0)'], args: ['-e', "process.stderr.write('MARKER'); process.exit(1)"] };
  const prefix = ((await probe(spec, null)).error ?? '').indexOf('MARKER');
  assert.ok(prefix > 0, 'the stderr text is in the error');
  forgetProbe(id);
  const line = `${'x'.repeat(199 - prefix)}📅tail`;
  const r = await probe({ ...spec, args: ['-e', `process.stderr.write(${JSON.stringify(line)}); process.exit(1)`] }, null);
  assert.equal(r.ok, false);
  assert.ok(!/[\uD800-\uDBFF]/.test(r.error ?? ''), 'no half of a surrogate pair');
});
