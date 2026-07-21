# Token Efficiency

Token efficiency means reducing irrelevant context and repeated work while preserving enough
evidence to produce and verify the correct result. It is not equivalent to making every response
short.

## Repository Measurement

Command:

```powershell
npm run benchmark:context
```

Input: six synthetic JSONL request records in `test/fixtures/verbose-requests.jsonl`.

| Metric           |   Raw | Filtered | Reduction |
| ---------------- | ----: | -------: | --------: |
| UTF-8 bytes      | 6,772 |    1,336 |    80.27% |
| Estimated tokens | 1,693 |      334 |    80.27% |
| JSONL records    |     6 |        6 |        0% |

The filter retains timestamp, severity, message, method, URL, status, duration, and error summary.
It removes process metadata, runtime memory, tracing detail, headers, bodies, and complete
preferences.

`estimatedTokens` is $\lceil\text{UTF-8 bytes}/4\rceil$. This deterministic heuristic is useful for
relative comparisons but is not a provider tokenizer, premium-request count, or billing measure.

The regression test requires at least 70% byte reduction and verifies that requested sensitive
header keys are redacted.

## Evidence Labels

| Label               | Meaning                                                                     |
| ------------------- | --------------------------------------------------------------------------- |
| Measured here       | Reproducible command and fixture exist in this repository                   |
| Upstream claim      | A source states a number, but this repository has not reproduced its method |
| Unmeasured practice | Mechanism is plausible or documented, but no percentage is asserted         |

Upstream claims retained for comparison:

- `steno-mode` claims approximately 40% fewer response tokens. No public benchmark methodology is
  bundled with the installed skill, so this repository does not present the number as verified.
- `optimize-simplicite-logs` claims approximately 56% context reduction. It is domain-specific and
  is not installed here; the reusable idea is structured preprocessing before context ingestion.

## Practices Demonstrated

| Practice                       | Mechanism                                                  | Evidence status               |
| ------------------------------ | ---------------------------------------------------------- | ----------------------------- |
| Preprocess logs before reading | Structured field selection and recursive redaction         | Measured here                 |
| One always-on instruction file | Avoid duplicate guidance in every request                  | Unmeasured practice           |
| Narrow `applyTo` patterns      | Load rules only while editing relevant files               | Platform behavior; unmeasured |
| Progressive skills             | Discovery metadata first, body and references on demand    | Platform behavior; unmeasured |
| One-level subagents            | Fresh worker contexts without recursive explosion          | Platform behavior; unmeasured |
| File-based phase memory        | Resume from compact artifacts instead of full chat history | Unmeasured practice           |
| Exact-path skill installation  | Avoid full upstream tree discovery                         | CLI behavior; unmeasured      |
| Focused validation first       | Fail quickly before broader command output                 | Unmeasured practice           |
| Bounded search and file counts | Stop discovery when a falsifiable plan exists              | Unmeasured practice           |
| Terse worker receipts          | Return paths and evidence rather than repeated reasoning   | Unmeasured practice           |

## Tradeoffs

- Compression can hide uncertainty. Preserve exact commands, paths, identifiers, versions, and
  error text.
- Filtering can remove the cause of an incident. Choose retained fields from a diagnostic question,
  not a fixed percentage target.
- A cheap model retrying poor work can cost more than one appropriate reasoning pass. Route by task
  risk, then measure in the environment that pays the bill.
- Subagents create fresh context but repeat system and role instructions. Use them at real phase or
  ownership boundaries, not for trivial edits.

## Extending The Benchmark

Use explicit fields and write a filtered artifact:

```powershell
node .agents/skills/context-budget/scripts/benchmark-context.mjs `
  path/to/input.jsonl `
  --fields timestamp,level,error.type,error.message `
  --output .copilot-tracking/filtered.jsonl `
  --max-bytes 1048576 `
  --min-reduction 50
```

Do not compare unrelated tasks or claim a cost percentage from this byte heuristic.
