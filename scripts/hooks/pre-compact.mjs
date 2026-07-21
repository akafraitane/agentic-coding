import { spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const trackingDirectory = join(process.cwd(), '.copilot-tracking');
const git = spawnSync('git', ['rev-parse', '--short', 'HEAD'], {
  cwd: process.cwd(),
  encoding: 'utf8',
  timeout: 3_000,
});

await mkdir(trackingDirectory, { recursive: true });
await writeFile(
  join(trackingDirectory, 'session-checkpoint.json'),
  `${JSON.stringify(
    {
      event: 'PreCompact',
      createdAt: new Date().toISOString(),
      gitHead: git.status === 0 ? git.stdout.trim() : null,
      note: 'No prompt, tool input, secret, or source content is stored by this hook.',
    },
    null,
    2,
  )}\n`,
  'utf8',
);
