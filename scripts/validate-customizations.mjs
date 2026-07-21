import { access, readFile, readdir } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';

import { parseDocument } from 'yaml';

const root = resolve(import.meta.dirname, '..');
const findings = [];
const files = await discoverCustomizationFiles();
const parsed = [];
const jsonDocuments = new Map();
const yamlDocuments = new Map();

for (const file of files) {
  if (extname(file) === '.json') {
    await validateJson(file);
    continue;
  }
  if (file.endsWith('.yml') || file.endsWith('.yaml')) {
    await validateYaml(file);
    continue;
  }

  const result = await parseCustomization(file);
  if (result !== undefined) {
    parsed.push(result);
    validateCommonFrontmatter(result);
    await validateRelativeLinks(result);
  }
}

validateInstructions(parsed);
validateSkills(parsed);
validateAgentsAndPrompts(parsed);
await validateHookConfigurations();
validateMcpConfiguration();
validateWorkflowConfiguration();
await validateDocumentationLinks();
await validateAlwaysOnSources();

if (findings.length > 0) {
  for (const finding of findings) {
    console.error(`${finding.level.toUpperCase()} ${finding.file}: ${finding.message}`);
  }

  const errors = findings.filter((finding) => finding.level === 'error').length;
  const warnings = findings.length - errors;
  console.error(`Customization validation failed: ${errors} error(s), ${warnings} warning(s).`);
  process.exitCode = 1;
} else {
  console.log(`Customization validation passed: ${files.length} file(s) checked.`);
}

async function discoverCustomizationFiles() {
  const candidates = [
    join(root, '.github', 'copilot-instructions.md'),
    ...(await walk(join(root, '.github', 'agents'), (path) => path.endsWith('.agent.md'))),
    ...(await walk(join(root, '.github', 'instructions'), (path) =>
      path.endsWith('.instructions.md'),
    )),
    ...(await walk(join(root, '.github', 'prompts'), (path) => path.endsWith('.prompt.md'))),
    ...(await walk(join(root, '.github', 'hooks'), (path) => path.endsWith('.json'))),
    ...(await walk(join(root, '.github', 'workflows'), (path) => /\.ya?ml$/.test(path))),
    ...(await walk(join(root, '.github', 'ISSUE_TEMPLATE'), (path) => /\.ya?ml$/.test(path))),
    ...(await walk(join(root, '.agents', 'skills'), (path) => basename(path) === 'SKILL.md')),
    join(root, '.agents', 'skills', 'INTEGRITY.json'),
    join(root, '.github', 'dependabot.yml'),
    join(root, '.vscode', 'extensions.json'),
    join(root, '.vscode', 'mcp.json'),
  ];

  const existing = [];
  for (const candidate of candidates) {
    if (await exists(candidate)) {
      existing.push(candidate);
    }
  }
  return existing.sort();
}

async function walk(directory, predicate) {
  if (!(await exists(directory))) {
    return [];
  }

  const entries = await readdir(directory, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walk(path, predicate)));
    } else if (predicate(path)) {
      results.push(path);
    }
  }
  return results;
}

async function parseCustomization(file) {
  const content = await readFile(file, 'utf8');
  if (!content.startsWith('---\n') && !content.startsWith('---\r\n')) {
    if (basename(file) !== 'copilot-instructions.md') {
      add(file, 'error', 'YAML frontmatter is required.');
    }
    return { file, content, frontmatter: {}, body: content };
  }

  const normalized = content.replaceAll('\r\n', '\n');
  const end = normalized.indexOf('\n---\n', 4);
  if (end === -1) {
    add(file, 'error', 'YAML frontmatter is not terminated by a closing delimiter.');
    return undefined;
  }

  const source = normalized.slice(4, end);
  const document = parseDocument(source, { strict: true, uniqueKeys: true });
  if (document.errors.length > 0) {
    for (const error of document.errors) {
      add(file, 'error', `Invalid YAML: ${error.message}`);
    }
    return undefined;
  }

  return {
    file,
    content: normalized,
    frontmatter: document.toJS() ?? {},
    body: normalized.slice(end + 5),
  };
}

function validateCommonFrontmatter(item) {
  const kind = kindOf(item.file);
  if (kind === 'instructions' || kind === 'agent' || kind === 'prompt' || kind === 'skill') {
    if (
      typeof item.frontmatter.description !== 'string' ||
      item.frontmatter.description.trim() === ''
    ) {
      add(item.file, 'error', 'A non-empty description is required for discovery.');
    }
  }

  if (kind === 'agent') {
    if (item.frontmatter.reasoningEffort !== undefined) {
      add(item.file, 'error', 'reasoningEffort is not supported for agents; use model.');
    }

    const configuredModel = item.frontmatter.model;
    const models = Array.isArray(configuredModel)
      ? configuredModel
      : configuredModel === undefined
        ? []
        : [configuredModel];
    if (
      models.length === 0 ||
      models.some((model) => typeof model !== 'string' || !model.startsWith('GPT-'))
    ) {
      add(item.file, 'error', 'Agents require a GPT model or prioritized GPT model list.');
    }

    const tools = item.frontmatter.tools;
    if (Array.isArray(tools) && tools.length > 8) {
      add(item.file, 'warning', 'More than eight tools weakens role focus.');
    }
  }
}

function validateInstructions(items) {
  for (const item of items.filter((candidate) => kindOf(candidate.file) === 'instructions')) {
    const patterns = asArray(item.frontmatter.applyTo);
    if (patterns.length === 0) {
      add(item.file, 'error', 'Scoped instructions require applyTo.');
    }
    if (patterns.includes('**') || patterns.includes('**/*')) {
      add(item.file, 'error', 'Broad always-on applyTo patterns are forbidden.');
    }
  }
}

function validateSkills(items) {
  for (const item of items.filter((candidate) => kindOf(candidate.file) === 'skill')) {
    const folder = basename(dirname(item.file));
    const name = item.frontmatter.name;
    if (name !== folder) {
      add(item.file, 'error', `Skill name '${String(name)}' must match folder '${folder}'.`);
    }
    if (typeof name !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
      add(item.file, 'error', 'Skill names must use lowercase kebab-case.');
    }
  }
}

function validateAgentsAndPrompts(items) {
  const agents = items.filter((item) => kindOf(item.file) === 'agent');
  const identifiers = new Set();
  const displayNames = new Set();

  for (const agent of agents) {
    const identifier = basename(agent.file, '.agent.md');
    identifiers.add(identifier);
    if (typeof agent.frontmatter.name === 'string') {
      if (displayNames.has(agent.frontmatter.name)) {
        add(agent.file, 'error', `Duplicate agent display name '${agent.frontmatter.name}'.`);
      }
      displayNames.add(agent.frontmatter.name);
    }
  }

  for (const agent of agents) {
    for (const target of asArray(agent.frontmatter.agents)) {
      if (typeof target === 'string' && !identifiers.has(target)) {
        add(agent.file, 'error', `Unknown subagent '${target}'.`);
      }
    }

    for (const handoff of asArray(agent.frontmatter.handoffs)) {
      if (!isRecord(handoff) || typeof handoff.agent !== 'string') {
        add(agent.file, 'error', 'Every handoff requires an agent target.');
      } else if (!identifiers.has(handoff.agent)) {
        add(agent.file, 'error', `Unknown handoff target '${handoff.agent}'.`);
      }
    }
  }

  for (const prompt of items.filter((item) => kindOf(item.file) === 'prompt')) {
    const target = prompt.frontmatter.agent;
    if (
      typeof target === 'string' &&
      !['agent', 'ask', 'edit', 'plan'].includes(target.toLowerCase()) &&
      !displayNames.has(target) &&
      !identifiers.has(target)
    ) {
      add(prompt.file, 'error', `Unknown prompt agent '${target}'.`);
    }
  }
}

async function validateJson(file) {
  try {
    jsonDocuments.set(file, JSON.parse(await readFile(file, 'utf8')));
  } catch (error) {
    add(file, 'error', `Invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
}

async function validateYaml(file) {
  const document = parseDocument(await readFile(file, 'utf8'), {
    strict: true,
    uniqueKeys: true,
  });
  if (document.errors.length > 0) {
    for (const error of document.errors) {
      add(file, 'error', `Invalid YAML: ${error.message}`);
    }
    return;
  }
  yamlDocuments.set(file, document.toJS() ?? {});
}

async function validateHookConfigurations() {
  const allowedEvents = new Set([
    'SessionStart',
    'UserPromptSubmit',
    'PreToolUse',
    'PostToolUse',
    'PreCompact',
    'SubagentStart',
    'SubagentStop',
    'Stop',
  ]);

  for (const [file, document] of jsonDocuments) {
    if (!file.includes(`${sep}.github${sep}hooks${sep}`)) continue;
    if (!isRecord(document) || !isRecord(document.hooks)) {
      add(file, 'error', 'Hook configuration requires a hooks object.');
      continue;
    }

    for (const [event, commands] of Object.entries(document.hooks)) {
      if (!allowedEvents.has(event)) add(file, 'error', `Unknown hook event '${event}'.`);
      if (!Array.isArray(commands) || commands.length === 0) {
        add(file, 'error', `Hook event '${event}' requires at least one command.`);
        continue;
      }

      for (const command of commands) {
        if (
          !isRecord(command) ||
          command.type !== 'command' ||
          typeof command.command !== 'string'
        ) {
          add(file, 'error', `Hook event '${event}' has an invalid command entry.`);
          continue;
        }
        if (typeof command.timeout !== 'number' || command.timeout <= 0 || command.timeout > 30) {
          add(file, 'error', `Hook event '${event}' timeout must be between 1 and 30 seconds.`);
        }

        const match = /^node\s+([^\s]+\.mjs)$/.exec(command.command);
        if (match === null || !(await exists(resolve(root, match[1])))) {
          add(
            file,
            'error',
            `Hook command does not reference an existing Node script: ${command.command}`,
          );
        }
      }
    }
  }
}

function validateMcpConfiguration() {
  const file = join(root, '.vscode', 'mcp.json');
  const document = jsonDocuments.get(file);
  if (document === undefined) return;
  if (!isRecord(document) || !isRecord(document.servers)) {
    add(file, 'error', 'MCP configuration requires a servers object.');
    return;
  }

  for (const [name, server] of Object.entries(document.servers)) {
    if (!isRecord(server)) {
      add(file, 'error', `MCP server '${name}' must be an object.`);
      continue;
    }
    if (server.type === 'http') {
      if (typeof server.url !== 'string' || !server.url.startsWith('https://')) {
        add(file, 'error', `Remote MCP server '${name}' must use HTTPS.`);
      }
      if (name === 'github-readonly' && !server.url.includes('/readonly')) {
        add(file, 'error', 'The committed GitHub MCP example must remain read-only.');
      }
    }
  }

  const serialized = JSON.stringify(document);
  if (/authorization|gh[pousr]_[A-Za-z0-9]/i.test(serialized)) {
    add(file, 'error', 'Do not commit MCP authorization headers or token-like values.');
  }
}

function validateWorkflowConfiguration() {
  const setupFile = join(root, '.github', 'workflows', 'copilot-setup-steps.yml');
  const setup = yamlDocuments.get(setupFile);
  if (setup !== undefined) {
    if (!isRecord(setup) || !isRecord(setup.jobs) || !isRecord(setup.jobs['copilot-setup-steps'])) {
      add(setupFile, 'error', "Copilot setup workflow requires a 'copilot-setup-steps' job.");
    } else {
      const job = setup.jobs['copilot-setup-steps'];
      if (!isRecord(job.permissions) || job.permissions.contents !== 'read') {
        add(setupFile, 'error', 'Copilot setup job must use contents: read permission.');
      }
    }
  }

  for (const [file, workflow] of yamlDocuments) {
    if (!file.includes(`${sep}.github${sep}workflows${sep}`)) continue;
    if (!isRecord(workflow) || !isRecord(workflow.jobs)) {
      add(file, 'error', 'GitHub workflow requires a jobs object.');
      continue;
    }

    for (const job of Object.values(workflow.jobs)) {
      if (!isRecord(job) || !Array.isArray(job.steps)) continue;
      for (const step of job.steps) {
        if (!isRecord(step) || typeof step.uses !== 'string') continue;
        if (!/^[^@]+@[0-9a-f]{40}$/.test(step.uses)) {
          add(file, 'error', `Workflow action must use a full commit SHA: ${step.uses}`);
        }
      }
    }
  }
}

async function validateDocumentationLinks() {
  const candidates = [
    join(root, 'README.md'),
    join(root, 'CONTRIBUTING.md'),
    join(root, 'SECURITY.md'),
    join(root, 'CODE_OF_CONDUCT.md'),
    join(root, 'THIRD_PARTY_NOTICES.md'),
    join(root, '.github', 'PULL_REQUEST_TEMPLATE.md'),
    ...(await walk(join(root, 'docs'), (path) => path.endsWith('.md'))),
  ];

  for (const file of candidates) {
    if (await exists(file)) {
      await validateRelativeLinks({ file, body: await readFile(file, 'utf8') });
    }
  }
}

async function validateRelativeLinks(item) {
  const links = item.body.matchAll(/\[[^\]]*\]\(([^)]+)\)/g);
  for (const match of links) {
    const target = match[1]?.trim();
    if (
      target === undefined ||
      target.startsWith('#') ||
      /^[a-z]+:/i.test(target) ||
      target.includes('${')
    ) {
      continue;
    }

    const pathOnly = decodeURIComponent(target.split('#', 1)[0]);
    if (!(await exists(resolve(dirname(item.file), pathOnly)))) {
      add(item.file, 'error', `Relative link does not exist: ${target}`);
    }
  }
}

async function validateAlwaysOnSources() {
  const copilotInstructions = join(root, '.github', 'copilot-instructions.md');
  const agentsMd = join(root, 'AGENTS.md');
  if ((await exists(copilotInstructions)) && (await exists(agentsMd))) {
    add(
      agentsMd,
      'error',
      'Both AGENTS.md and copilot-instructions.md exist; keep one always-on source of truth.',
    );
  }
}

function kindOf(file) {
  if (basename(file) === 'SKILL.md') return 'skill';
  if (file.endsWith('.agent.md')) return 'agent';
  if (file.endsWith('.instructions.md')) return 'instructions';
  if (file.endsWith('.prompt.md')) return 'prompt';
  return 'other';
}

function asArray(value) {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function add(file, level, message) {
  findings.push({
    file: relative(root, file).split(sep).join('/'),
    level,
    message,
  });
}
