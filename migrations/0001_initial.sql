PRAGMA foreign_keys = ON;
CREATE TABLE appointments (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL DEFAULT '',
 preferred_date TEXT NOT NULL, preferred_period TEXT NOT NULL CHECK(preferred_period IN ('morning','afternoon')),
 language TEXT NOT NULL CHECK(language IN ('fr','ar')), status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','declined','cancelled')),
 confirmed_at TEXT, whatsapp_opt_in INTEGER NOT NULL DEFAULT 0, consent_version TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX appointments_created ON appointments(created_at);
CREATE TABLE articles (
 id TEXT PRIMARY KEY, language TEXT NOT NULL CHECK(language IN ('fr','ar')), slug TEXT NOT NULL, title TEXT NOT NULL,
 excerpt TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', author_email TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','submitted','published','changes_requested')),
 moderator_note TEXT NOT NULL DEFAULT '', reviewed_by TEXT, reviewed_at TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
 UNIQUE(language,slug)
);
CREATE TABLE audit_log (id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE notification_jobs (
 id TEXT PRIMARY KEY, appointment_id TEXT NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
 event TEXT NOT NULL, channel TEXT NOT NULL CHECK(channel IN ('email','whatsapp')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','sent','failed','skipped')),
 attempts INTEGER NOT NULL DEFAULT 0, locked_at TEXT, provider_id TEXT, error_code TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(appointment_id,event,channel)
);
CREATE TABLE rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL);
