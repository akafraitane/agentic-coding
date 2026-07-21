import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

interface HookResult {
  code: number | null;
  stderr: string;
  stdout: string;
}

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, {
        recursive: true,
        force: true,
      }),
    ),
  );
});

describe('PreToolUse hook', () => {
  it('denies destructive commands', async () => {
    const result = await runHook('pre-tool-use.mjs', process.cwd(), {
      tool_name: 'execute/runInTerminal',
      tool_input: { command: 'git reset --hard HEAD~1' },
    });

    expect(result.code).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
      },
    });
  });

  it('stays silent for safe commands', async () => {
    const result = await runHook('pre-tool-use.mjs', process.cwd(), {
      tool_name: 'execute/runInTerminal',
      tool_input: { command: 'npm test' },
    });

    expect(result).toEqual({ code: 0, stderr: '', stdout: '' });
  });
});

describe('PostToolUse hook', () => {
  it('validates customization edits and stays silent on success', async () => {
    const result = await runHook('post-tool-use.mjs', process.cwd(), {
      tool_name: 'edit/editFiles',
      tool_input: { path: '.github/agents/planner.agent.md' },
    });

    expect(result).toEqual({ code: 0, stderr: '', stdout: '' });
  });
});

describe('PreCompact hook', () => {
  it('writes only minimal session metadata', async () => {
    const directory = await createTemporaryDirectory();
    const result = await runHook('pre-compact.mjs', directory, {
      prompt: 'This prompt must not be stored.',
      secret: 'synthetic-secret-value',
    });

    const checkpoint = await readFile(
      join(directory, '.copilot-tracking', 'session-checkpoint.json'),
      'utf8',
    );
    expect(result).toEqual({ code: 0, stderr: '', stdout: '' });
    expect(checkpoint).toContain('No prompt, tool input, secret, or source content');
    expect(checkpoint).not.toContain('This prompt must not be stored.');
    expect(checkpoint).not.toContain('synthetic-secret-value');
  });
});

describe('Stop hook', () => {
  it('blocks when a required verification receipt is missing', async () => {
    const directory = await createTemporaryDirectory();
    const tracking = join(directory, '.copilot-tracking');
    await mkdir(tracking, { recursive: true });
    await writeFile(
      join(tracking, 'verification-required.json'),
      JSON.stringify({ receiptPath: '.copilot-tracking/verification.json' }),
      'utf8',
    );

    const result = await runHook('stop-verification.mjs', directory, {});

    expect(JSON.parse(result.stdout)).toMatchObject({ decision: 'block' });
  });

  it('stays silent for a passing verification receipt', async () => {
    const directory = await createTemporaryDirectory();
    const tracking = join(directory, '.copilot-tracking');
    await mkdir(tracking, { recursive: true });
    await writeFile(
      join(tracking, 'verification-required.json'),
      JSON.stringify({ receiptPath: '.copilot-tracking/verification.json' }),
      'utf8',
    );
    await writeFile(
      join(tracking, 'verification.json'),
      JSON.stringify({ status: 'pass', commands: ['npm test'] }),
      'utf8',
    );

    const result = await runHook('stop-verification.mjs', directory, {});

    expect(result).toEqual({ code: 0, stderr: '', stdout: '' });
  });
});

async function createTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'agentic-hook-'));
  temporaryDirectories.push(directory);
  return directory;
}

async function runHook(
  scriptName: string,
  cwd: string,
  input: Record<string, unknown>,
): Promise<HookResult> {
  const script = resolve(process.cwd(), 'scripts', 'hooks', scriptName);

  return await new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [script], {
      cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) => {
      resolvePromise({ code, stdout: stdout.trim(), stderr: stderr.trim() });
    });

    child.stdin.end(JSON.stringify(input));
  });
}
