# Execution contract proposal v0.1

No runtime integration is implied. The consuming application owns the registry, persistent state and security boundary.

- `JobDefinition`: stable namespaced key, contract version, schedule reference, enabled flag, replay mode, retry cap, max wall time, bounded work budget, catch-up policy and handler reference. Registry and configuration are trusted server-side inputs; no caller-supplied function or URL.
- `Occurrence`: job key and canonical logical period or event ID; unique constraint on both. Store UTC due instant, configuration revision and status. Manual retry retains occurrence identity. A deliberate separate execution requires a new authorised operation identity.
- `RunContext`: opaque run ID, occurrence key, attempt, fencing generation, UTC due/observed time, cancellation signal, bounded checkpoint reference and remaining work budget. No secrets or payloads in audit projections.
- `HandlerResult`: completed, checkpointed, retryable, permanently failed, blocked or uncertain; return allowlisted error code, safe counts and checkpoint reference only. A checkpoint advances atomically with durable handler state; resumptions do not reset attempt limits after failures.
- `JobStatus`: enabled, last verified success, latest attempt status, next due, freshness and safe error category. A checkpoint or provider acknowledgement alone is not a successful domain outcome.

## Execution semantics

Use one dispatcher tick, indexed due scans and a fixed work cap. Materialise occurrences from a durable schedule watermark using domain-specific bounded catch-up; commit insertion and watermark together. Missed ticks are not evidence of success. A pending backlog is visible; stale work is skipped only under explicit policy and with a reason. Use local-date calendar rules at the application boundary, not a fixed 24-hour assumption for arbitrary time zones.

Claim a due occurrence atomically with a per-job exclusion constraint, increment a generation, set a finite lease and count the attempt. A completion or checkpoint must match the active generation and unexpired lease. Handlers must use idempotency keys and fenced writes, including side effects: the dispatcher lease alone cannot prevent stale network effects. If the lease expires, classify as ambiguous; only replay a handler whose effects are safe to repeat. Never automatically replay ambiguous non-idempotent sends. Preserve uncertain status for reconciliation. Terminal failed or blocked work requires explicit recovery policy; no unbounded retries. Cap jittered exponential delay, honour provider retry-after and stop on revoked credentials or quota exhaustion.

The storage adapter must enforce these invariants atomically. The included SQLite tests illustrate a subset only; concurrent distributed D1 requests, transactional domain checkpoints and provider effects require independent integration tests.

## Delivery and control

Use a durable outbox with uniqueness by source occurrence, channel and delivery purpose. Record accepted, failed, blocked or uncertain separately from verified delivery. Do not claim inbox delivery from API acceptance. Persist safe event IDs and provider receipt references in the trusted application only. No recipient, subject, body or raw provider response in operational telemetry. Transport disabled by default. Fixed allowlisted destination; generic templates and approved links only. Untrusted payloads cannot select addresses or trigger arbitrary external actions.

Owner controls use authenticated, CSRF-protected application routes; audit configuration changes and manual attempts. Recheck enablement and authorisation immediately before dispatch; cancellation cannot recall an already accepted external effect. Public-facing status must not reveal job history. No unauthenticated trigger or direct handler endpoint.
