# Context Budget Policy

## Default Limits

| Resource                           | Default | Reason                                                               |
| ---------------------------------- | ------: | -------------------------------------------------------------------- |
| Initial broad searches             |       2 | Enough to find the owning abstraction without mapping the repository |
| Files in a worker context envelope |      12 | Keeps delegation focused and auditable                               |
| Raw log input                      |   1 MiB | Forces chunking before accidental context ingestion                  |
| Raw log passed to a worker         |   8 KiB | Prefer a filtered artifact path for larger payloads                  |
| Search results                     |      50 | Raise only with a stated reason                                      |

## Metrics

- `bytes` is the UTF-8 byte count and is exact for the artifact.
- `estimatedTokens` uses $\lceil bytes / 4 \rceil$. This is a deterministic heuristic, not a
  tokenizer and not a billing value.
- `reductionPercent` compares UTF-8 bytes before and after filtering.
- A reduction is useful only when the retained fields still answer the diagnostic question.

## Safety

- The filter recursively replaces values whose key contains `authorization`, `cookie`, `password`,
  `secret`, or `token` with `[REDACTED]`.
- Use only synthetic fixtures in this repository.
- Do not print raw records on parse failure. Report the line number and stop.
- Do not overwrite the input path.

## Non-JSONL Input

Use a structured parser appropriate to the format. For plain text, first select bounded line ranges
or exact matches. Do not convert binary, minified, or compressed data into chat context without a
purpose-built summarizer.
