-- EXAMPLE ONLY. Set the cutoff from the retention policy formally approved by the cabinet.
-- Back up only according to the same policy. Deletions are irreversible.
-- D1: ensure foreign_keys is active so related notification_jobs are deleted too.
-- Review counts first (replace cutoff yourself, never use an arbitrary sample on production):
-- SELECT count(*) FROM appointments WHERE created_at < 'APPROVED_CUTOFF_ISO';
-- DELETE FROM appointments WHERE created_at < 'APPROVED_CUTOFF_ISO';
-- Audit logs contain staff emails: define their separate retention period.
-- DELETE FROM audit_log WHERE created_at < 'APPROVED_AUDIT_CUTOFF_ISO';
DELETE FROM rate_limits WHERE expires_at < unixepoch();
