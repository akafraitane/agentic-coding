import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const defaultFields = [
  'timestamp',
  'level',
  'message',
  'request.method',
  'request.url',
  'response.statusCode',
  'durationMs',
  'error.type',
  'error.message',
];

const sensitiveKey = /(authorization|cookie|password|secret|token)/i;

export function filterJsonLines(raw, fields = defaultFields) {
  const sourceLines = raw.split(/\r?\n/).filter((line) => line.trim() !== '');
  const filteredLines = sourceLines.map((line, index) => {
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      throw new Error(`Invalid JSON on line ${index + 1}.`);
    }

    const filtered = {};
    for (const field of fields) {
      const value = getPath(record, field.split('.'));
      if (value !== undefined) {
        setPath(filtered, field.split('.'), redact(value));
      }
    }
    return JSON.stringify(filtered);
  });

  return {
    sourceLines,
    filtered: `${filteredLines.join('\n')}\n`,
  };
}

export function createReport(raw, filtered, fields) {
  const rawBytes = Buffer.byteLength(raw, 'utf8');
  const filteredBytes = Buffer.byteLength(filtered, 'utf8');
  const reductionPercent = rawBytes === 0 ? 0 : ((rawBytes - filteredBytes) / rawBytes) * 100;

  return {
    heuristic: 'ceil(UTF-8 bytes / 4); not provider billing data',
    retainedFields: fields,
    raw: {
      bytes: rawBytes,
      lines: countLines(raw),
      estimatedTokens: estimateTokens(rawBytes),
    },
    filtered: {
      bytes: filteredBytes,
      lines: countLines(filtered),
      estimatedTokens: estimateTokens(filteredBytes),
    },
    reductionPercent: Number(reductionPercent.toFixed(2)),
  };
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const inputPath = resolve(options.input);
  const raw = await readFile(inputPath, 'utf8');
  const rawBytes = Buffer.byteLength(raw, 'utf8');

  if (rawBytes > options.maxBytes) {
    throw new Error(`Input is ${rawBytes} bytes, above the ${options.maxBytes}-byte budget.`);
  }

  const { filtered } = filterJsonLines(raw, options.fields);
  const report = createReport(raw, filtered, options.fields);

  if (options.output !== undefined) {
    const outputPath = resolve(options.output);
    if (outputPath === inputPath) {
      throw new Error('The output path must not overwrite the input path.');
    }
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, filtered, 'utf8');
  }

  console.log(JSON.stringify(report, null, 2));
  if (report.reductionPercent < options.minimumReduction) {
    throw new Error(
      `Reduction ${report.reductionPercent}% is below the ${options.minimumReduction}% threshold.`,
    );
  }
}

function parseArguments(arguments_) {
  const input = arguments_[0];
  if (input === undefined || input.startsWith('--')) {
    throw new Error(
      'Usage: node benchmark-context.mjs <input.jsonl> [--fields a,b.c] [--output path] [--max-bytes n] [--min-reduction n]',
    );
  }

  const options = {
    input,
    fields: defaultFields,
    output: undefined,
    maxBytes: 1_048_576,
    minimumReduction: 40,
  };

  for (let index = 1; index < arguments_.length; index += 2) {
    const flag = arguments_[index];
    const value = arguments_[index + 1];
    if (value === undefined) throw new Error(`Missing value for ${String(flag)}.`);

    switch (flag) {
      case '--fields':
        options.fields = value
          .split(',')
          .map((field) => field.trim())
          .filter(Boolean);
        if (options.fields.length === 0) throw new Error('--fields cannot be empty.');
        break;
      case '--output':
        options.output = value;
        break;
      case '--max-bytes':
        options.maxBytes = parsePositiveNumber(flag, value);
        break;
      case '--min-reduction':
        options.minimumReduction = parsePercentage(value);
        break;
      default:
        throw new Error(`Unknown option: ${String(flag)}.`);
    }
  }
  return options;
}

function getPath(value, segments) {
  let current = value;
  for (const segment of segments) {
    if (!isRecord(current) || !(segment in current)) return undefined;
    current = current[segment];
  }
  return current;
}

function setPath(target, segments, value) {
  let current = target;
  for (const segment of segments.slice(0, -1)) {
    const existing = current[segment];
    if (!isRecord(existing)) current[segment] = {};
    current = current[segment];
  }
  const leaf = segments.at(-1);
  if (leaf !== undefined) current[leaf] = value;
}

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (!isRecord(value)) return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, nested]) => [
      key,
      sensitiveKey.test(key) ? '[REDACTED]' : redact(nested),
    ]),
  );
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function countLines(value) {
  return value === '' ? 0 : value.split(/\r?\n/).filter((line) => line !== '').length;
}

function estimateTokens(bytes) {
  return Math.ceil(bytes / 4);
}

function parsePositiveNumber(flag, value) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${flag} must be a positive integer.`);
  }
  return parsed;
}

function parsePercentage(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    throw new Error('--min-reduction must be between 0 and 100.');
  }
  return parsed;
}

const isEntryPoint =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntryPoint) {
  await main();
}
