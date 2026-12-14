# Operational acceptance

No workflow is included in this candidate. Run the local checks before proposing publication. Future CI uses synthetic data only, read-only tokens by default, pinned actions and no deployment credentials.

The application must verify runtime budget and account limits before enabling schedules. Use one bounded dispatcher, indexed queries, chunked work, capped retention and explicit degraded status. Do not enable paid resources automatically. Provider quota resets and retry-after govern recovery; no infinite retries or paid fallback.

Runbook: check last verified success and scheduler heartbeat; inspect allowlisted error codes; pause affected jobs on credential or quota failure; reconcile uncertain side effects manually; recover bounded backlog; record evidence before restoring enabled state. Never clear a failed or uncertain state merely to make a dashboard green.

Required before production: local runtime and deployed synthetic schedule tests, concurrent lease contention, generation fencing at domain writes, crash/checkpoint recovery, clock and calendar boundaries, repeated delivery keys, provider revocation, quota failure, audit redaction, authenticated owner controls and measured execution budgets. External deliveries and independent restore require their own approved live evidence. No personal records in CI.
