import { spawnSync } from 'node:child_process';

const input = await readInput();
const toolInput = input.tool_input ?? input.toolInput ?? input.input ?? {};
const serialized = JSON.stringify(toolInput);
const customizationPath =
  /(?:\.github[\\/](?:agents|hooks|instructions|prompts)|\.agents[\\/]skills)/i;

if (!customizationPath.test(serialized)) process.exit(0);

const result = spawnSync(process.execPath, ['scripts/validate-customizations.mjs'], {
  cwd: process.cwd(),
  encoding: 'utf8',
  timeout: 20_000,
});

if (result.status !== 0) {
  const reason = `${result.error?.message ?? ''}\n${result.stdout ?? ''}\n${result.stderr ?? ''}`
    .trim()
    .slice(0, 4_000);
  console.log(
    JSON.stringify({
      decision: 'block',
      reason: `Customization validation failed after the tool call.\n${reason}`,
    }),
  );
}

async function readInput() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    process.stderr.write('PostToolUse hook received invalid JSON.\n');
    process.exit(2);
  }
}
