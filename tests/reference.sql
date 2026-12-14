-- Synthetic reference schema; not a production migration.
CREATE TABLE runs (
  job_key TEXT NOT NULL,
  occurrence TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('queued','running','retry','succeeded','failed','uncertain','blocked')),
  generation INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  eligible_ms INTEGER NOT NULL,
  lease_until_ms INTEGER,
  PRIMARY KEY(job_key, occurrence)
);
-- A single active occurrence per registered job; separate idempotency at the handler boundary.
CREATE UNIQUE INDEX one_active_per_job ON runs(job_key) WHERE status = 'running';
CREATE INDEX due_runs ON runs(status, eligible_ms);
