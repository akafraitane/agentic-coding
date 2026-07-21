import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);

interface BenchmarkReport {
  heuristic: string;
  retainedFields: string[];
  raw: { bytes: number; lines: number; estimatedTokens: number };
  filtered: { bytes: number; lines: number; estimatedTokens: number };
  reductionPercent: number;
}

describe('context budget benchmark', () => {
  it('reduces the synthetic request fixture deterministically', async () => {
    const { stdout } = await execFileAsync(
      process.execPath,
      [
        '.agents/skills/context-budget/scripts/benchmark-context.mjs',
        'test/fixtures/verbose-requests.jsonl',
        '--min-reduction',
        '70',
      ],
      { cwd: process.cwd() },
    );

    const report = JSON.parse(stdout) as BenchmarkReport;
    expect(report.raw.lines).toBe(6);
    expect(report.filtered.lines).toBe(6);
    expect(report.filtered.bytes).toBeLessThan(report.raw.bytes);
    expect(report.filtered.estimatedTokens).toBeLessThan(report.raw.estimatedTokens);
    expect(report.reductionPercent).toBeGreaterThanOrEqual(70);
    expect(report.heuristic).toContain('not provider billing data');
  });

  it('does not expose sensitive fixture values in filtered output', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'agentic-context-budget-'));
    const outputPath = join(directory, 'filtered.jsonl');
    const { stdout } = await execFileAsync(
      process.execPath,
      [
        '.agents/skills/context-budget/scripts/benchmark-context.mjs',
        'test/fixtures/verbose-requests.jsonl',
        '--fields',
        'request.headers,request.method,response.statusCode',
        '--output',
        outputPath,
        '--min-reduction',
        '0',
      ],
      { cwd: process.cwd() },
    );

    const report = JSON.parse(stdout) as BenchmarkReport;
    expect(report.retainedFields).toEqual([
      'request.headers',
      'request.method',
      'response.statusCode',
    ]);

    const filtered = await readFile(outputPath, 'utf8');
    await rm(directory, { recursive: true, force: true });

    expect(filtered).toContain('[REDACTED]');
    expect(filtered).not.toContain('synthetic-token');
    expect(filtered).not.toContain('synthetic-cookie');
  });
});
