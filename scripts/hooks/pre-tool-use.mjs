const input = await readInput();
const toolName = String(input.tool_name ?? input.toolName ?? '');
if (!/(terminal|execute|shell|command)/i.test(toolName)) process.exit(0);

const toolInput = input.tool_input ?? input.toolInput ?? input.input ?? {};
const serialized = JSON.stringify(toolInput);
const blockedPatterns = [
  /git\s+reset\s+--hard/i,
  /git\s+clean\s+-[^\s]*f/i,
  /(?:rm|rmdir)\s+[^\n]*(?:-rf|-fr)/i,
  /remove-item\s+[^\n]*-recurse[^\n]*-force/i,
  /remove-item\s+[^\n]*-force[^\n]*-recurse/i,
  /\bdiskpart\b/i,
  /\bformat(?:\.com)?\s+[a-z]:/i,
];

if (blockedPatterns.some((pattern) => pattern.test(serialized))) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason:
          'Destructive filesystem or Git commands are blocked by repository policy.',
      },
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
    process.stderr.write('PreToolUse hook received invalid JSON.\n');
    process.exit(2);
  }
}
