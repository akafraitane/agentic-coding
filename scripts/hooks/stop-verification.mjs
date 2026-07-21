import { access, readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

const root = process.cwd();
const marker = resolve(root, '.copilot-tracking', 'verification-required.json');
if (!(await exists(marker))) process.exit(0);

let requirement;
try {
  requirement = JSON.parse(await readFile(marker, 'utf8'));
} catch {
  block('Verification is required, but verification-required.json is invalid.');
}

if (typeof requirement.receiptPath !== 'string') {
  block('Verification is required, but receiptPath is missing.');
}

const receiptPath = resolve(root, requirement.receiptPath);
const trackingRoot = `${resolve(root, '.copilot-tracking')}${sep}`;
if (!receiptPath.startsWith(trackingRoot)) {
  block('Verification receipts must stay under .copilot-tracking/.');
}
if (!(await exists(receiptPath))) {
  block(`Required verification receipt does not exist: ${requirement.receiptPath}`);
}

let receipt;
try {
  receipt = JSON.parse(await readFile(receiptPath, 'utf8'));
} catch {
  block(`Verification receipt is invalid JSON: ${requirement.receiptPath}`);
}

if (
  receipt.status !== 'pass' ||
  !Array.isArray(receipt.commands) ||
  receipt.commands.length === 0
) {
  block('Verification receipt must have status "pass" and at least one command.');
}

function block(reason) {
  console.log(JSON.stringify({ decision: 'block', reason }));
  process.exit(0);
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}
