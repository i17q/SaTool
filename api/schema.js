// Postgres schema. Kept in plain SQL so index.js can run it at startup.
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id SERIAL PRIMARY KEY,
     username TEXT NOT NULL,
     username_lower TEXT NOT NULL UNIQUE,
     email TEXT,
     email_verified INTEGER NOT NULL DEFAULT 1,
     avatar_v BIGINT NOT NULL DEFAULT 0,
     bio TEXT NOT NULL DEFAULT '',
     privacy TEXT NOT NULL DEFAULT 'members',
     show_activity INTEGER NOT NULL DEFAULT 1,
     display_name TEXT NOT NULL,
     password_hash TEXT NOT NULL,
     role TEXT NOT NULL DEFAULT 'user',
     points INTEGER NOT NULL DEFAULT 0,
     specializations TEXT NOT NULL DEFAULT '[]',
     banned INTEGER NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (email) WHERE email IS NOT NULL AND email <> ''`,
  `CREATE TABLE IF NOT EXISTS user_kv (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     key TEXT NOT NULL,
     value TEXT NOT NULL,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (user_id, key)
   )`,
  `CREATE TABLE IF NOT EXISTS points_log (
     id SERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     delta INTEGER NOT NULL,
     reason TEXT,
     actor_id INTEGER,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS claims (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     kind TEXT NOT NULL,
     day TEXT NOT NULL,
     streak INTEGER NOT NULL DEFAULT 1,
     PRIMARY KEY (user_id, kind)
   )`,
  `CREATE TABLE IF NOT EXISTS learn_tracks (
     id TEXT PRIMARY KEY,
     sort INTEGER NOT NULL DEFAULT 0,
     published INTEGER NOT NULL DEFAULT 0,
     data TEXT NOT NULL,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     owner_id INTEGER
   )`,
  `CREATE TABLE IF NOT EXISTS learn_lessons (
     id TEXT PRIMARY KEY,
     track_id TEXT NOT NULL,
     published INTEGER NOT NULL DEFAULT 0,
     data TEXT NOT NULL,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS learn_progress (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     lesson_id TEXT NOT NULL,
     best INTEGER NOT NULL DEFAULT 0,
     passed INTEGER NOT NULL DEFAULT 0,
     seconds INTEGER NOT NULL DEFAULT 0,
     lab_done INTEGER NOT NULL DEFAULT 0,
     started_at TEXT,
     completed_at TEXT,
     PRIMARY KEY (user_id, lesson_id)
   )`,
  `CREATE TABLE IF NOT EXISTS learn_exams (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     scope TEXT NOT NULL,
     best INTEGER NOT NULL DEFAULT 0,
     passed INTEGER NOT NULL DEFAULT 0,
     attempts INTEGER NOT NULL DEFAULT 0,
     passed_at TEXT,
     cert_no TEXT,
     cert_data TEXT,
     PRIMARY KEY (user_id, scope)
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS learn_exams_cert_no ON learn_exams (cert_no) WHERE cert_no IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS tool_files (
     id SERIAL PRIMARY KEY,
     owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     name TEXT NOT NULL,
     mime TEXT NOT NULL,
     size INTEGER NOT NULL,
     data BYTEA NOT NULL,
     created_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS user_sessions (
     id TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     device TEXT NOT NULL DEFAULT '',
     ip TEXT NOT NULL DEFAULT '',
     created_at TEXT NOT NULL,
     last_seen TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS user_specs (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     spec_id TEXT NOT NULL,
     added_at TEXT NOT NULL,
     PRIMARY KEY (user_id, spec_id)
   )`,
  `CREATE TABLE IF NOT EXISTS py_progress (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     task_id TEXT NOT NULL,
     code TEXT NOT NULL DEFAULT '',
     done INTEGER NOT NULL DEFAULT 0,
     updated_at TEXT NOT NULL,
     PRIMARY KEY (user_id, task_id)
   )`,
  `CREATE TABLE IF NOT EXISTS spec_settings (
     spec_id TEXT PRIMARY KEY,
     published INTEGER NOT NULL DEFAULT 0,
     track_ids TEXT NOT NULL DEFAULT '[]',
     maintenance INTEGER
   )`,
  `CREATE TABLE IF NOT EXISTS custom_specs (
     id TEXT PRIMARY KEY,
     data TEXT NOT NULL DEFAULT '{}',
     created_at TEXT NOT NULL DEFAULT ''
   )`,
  `CREATE TABLE IF NOT EXISTS content_sync_log (
     kind TEXT NOT NULL,
     ref TEXT NOT NULL,
     PRIMARY KEY (kind, ref)
   )`,
  `CREATE TABLE IF NOT EXISTS user_plans (
     user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     plan TEXT NOT NULL,
     expires_at TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS tool_purchases (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     tool_id TEXT NOT NULL,
     tool_name TEXT NOT NULL,
     price INTEGER NOT NULL DEFAULT 0,
     source TEXT NOT NULL DEFAULT 'community',
     created_at TEXT NOT NULL,
     PRIMARY KEY (user_id, tool_id)
   )`,
  `CREATE TABLE IF NOT EXISTS publish_log (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS exam_sessions (
     id TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     scope TEXT NOT NULL,
     qids TEXT NOT NULL,
     issued_at TEXT NOT NULL,
     ready_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     used INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE INDEX IF NOT EXISTS exam_sessions_user ON exam_sessions (user_id, scope)`,
  `CREATE TABLE IF NOT EXISTS learn_attempts (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     scope TEXT NOT NULL,
     score INTEGER NOT NULL,
     passed INTEGER NOT NULL DEFAULT 0,
     at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS team_members (
     user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     team TEXT NOT NULL,
     joined_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS team_solo (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     task_id TEXT NOT NULL,
     points INTEGER NOT NULL,
     at TEXT NOT NULL,
     PRIMARY KEY (user_id, task_id)
   )`,
  `CREATE TABLE IF NOT EXISTS team_parts (
     task_id TEXT NOT NULL,
     part INTEGER NOT NULL,
     team TEXT NOT NULL,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     at TEXT NOT NULL,
     PRIMARY KEY (task_id, part, team)
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS team_parts_user_idx ON team_parts (task_id, team, user_id)`,
  `CREATE TABLE IF NOT EXISTS team_attempts (
     user_id INTEGER NOT NULL,
     task_id TEXT NOT NULL,
     at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS user_files (
     id SERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     name TEXT NOT NULL,
     type TEXT NOT NULL DEFAULT 'text',
     content TEXT NOT NULL DEFAULT '',
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS user_files_user_idx ON user_files (user_id, updated_at)`,
  `CREATE TABLE IF NOT EXISTS user_2fa (
     user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     secret TEXT NOT NULL,
     enabled INTEGER NOT NULL DEFAULT 0,
     last_step INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS chat_mutes (
     user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     until TEXT NOT NULL,
     reason TEXT,
     by_id INTEGER
   )`,
  `CREATE TABLE IF NOT EXISTS chat_warnings (
     user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     count INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS rewards_once (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     ref TEXT NOT NULL,
     PRIMARY KEY (user_id, ref)
   )`,
  `CREATE TABLE IF NOT EXISTS shared_items (
     seq SERIAL PRIMARY KEY,
     key TEXT NOT NULL,
     item_id TEXT NOT NULL,
     owner_id INTEGER NOT NULL,
     audience_id INTEGER NOT NULL,
     data TEXT NOT NULL,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     UNIQUE (key, item_id)
   )`,
  `CREATE TABLE IF NOT EXISTS treasury (id INTEGER PRIMARY KEY, balance INTEGER NOT NULL DEFAULT 0)`,
  `INSERT INTO treasury (id, balance) VALUES (1, 0) ON CONFLICT (id) DO NOTHING`,
  `CREATE TABLE IF NOT EXISTS recharge_codes (
     code TEXT PRIMARY KEY,
     points INTEGER NOT NULL DEFAULT 0,
     plan TEXT,
     expires_at TEXT NOT NULL,
     used_by INTEGER,
     used_at TEXT,
     created_at TEXT NOT NULL
   )`,
  // bank-transfer plan payments: one open request per user, receipts kept beside the request
  `CREATE TABLE IF NOT EXISTS payment_requests (
     id SERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL,
     plan TEXT NOT NULL,
     kind TEXT NOT NULL DEFAULT 'plan',
     pack_id TEXT,
     points INTEGER,
     tool_key TEXT,
     amount_usd REAL NOT NULL,
     method TEXT NOT NULL DEFAULT 'bank_transfer',
     status TEXT NOT NULL DEFAULT 'pending',
     reference TEXT NOT NULL UNIQUE,
     receipt_mime TEXT,
     receipt_data TEXT,
     receipt_size INTEGER,
     receipt_at TEXT,
     reject_reason TEXT,
     reviewed_by INTEGER,
     reviewed_at TEXT,
     created_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS payment_requests_status ON payment_requests (status, created_at)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS payment_one_open ON payment_requests (user_id) WHERE status = 'pending'`,
  `CREATE TABLE IF NOT EXISTS gifts (
     id SERIAL PRIMARY KEY,
     from_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     to_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     kind TEXT NOT NULL,
     value TEXT NOT NULL,
     delivered INTEGER NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
     token_hash TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS chat_messages (
     id SERIAL PRIMARY KEY,
     channel TEXT NOT NULL,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     user_name TEXT NOT NULL,
     user_role TEXT NOT NULL DEFAULT 'user',
     content TEXT NOT NULL,
     reply_to INTEGER,
     reactions TEXT NOT NULL DEFAULT '{}',
     edited INTEGER NOT NULL DEFAULT 0,
     pinned INTEGER NOT NULL DEFAULT 0,
     attach_id INTEGER,
     kind TEXT NOT NULL DEFAULT 'text',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS chat_messages_channel_idx ON chat_messages (channel, id)`,
  `CREATE TABLE IF NOT EXISTS notifications (
     id SERIAL PRIMARY KEY,
     user_id INTEGER,
     actor_id INTEGER,
     kind TEXT NOT NULL DEFAULT 'info',
     title TEXT NOT NULL,
     body TEXT NOT NULL DEFAULT '',
     link TEXT NOT NULL DEFAULT '',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications (user_id, id)`,
  `CREATE TABLE IF NOT EXISTS notification_reads (
     user_id INTEGER NOT NULL,
     notif_id INTEGER NOT NULL,
     PRIMARY KEY (user_id, notif_id)
   )`,
  `CREATE TABLE IF NOT EXISTS event_entries (
     id SERIAL PRIMARY KEY,
     event_id TEXT NOT NULL,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     code TEXT NOT NULL DEFAULT '',
     file_name TEXT NOT NULL DEFAULT '',
     file_data TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'pending',
     score INTEGER,
     bonus INTEGER NOT NULL DEFAULT 0,
     points_awarded INTEGER NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     UNIQUE (event_id, user_id)
   )`,
  `CREATE TABLE IF NOT EXISTS event_reminders (
     event_id TEXT NOT NULL,
     user_id INTEGER NOT NULL,
     kind TEXT NOT NULL,
     PRIMARY KEY (event_id, user_id, kind)
   )`,
  `CREATE TABLE IF NOT EXISTS visitors (
     device_id TEXT PRIMARY KEY,
     first_seen TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS chat_attachments (
     id SERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL,
     name TEXT NOT NULL,
     mime TEXT NOT NULL,
     size INTEGER NOT NULL,
     data TEXT NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS chat_reads (
     user_id INTEGER NOT NULL,
     channel TEXT NOT NULL,
     last_id INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (user_id, channel)
   )`,
  `CREATE TABLE IF NOT EXISTS email_codes (
     user_id INTEGER PRIMARY KEY,
     code_hash TEXT NOT NULL,
     expires_at TIMESTAMPTZ NOT NULL,
     attempts INTEGER NOT NULL DEFAULT 0,
     sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     pending_email TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS user_avatars (
     user_id INTEGER PRIMARY KEY,
     mime TEXT NOT NULL,
     data TEXT NOT NULL,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS admin_audit (
     id SERIAL PRIMARY KEY,
     actor_id INTEGER,
     method TEXT NOT NULL,
     path TEXT NOT NULL,
     status INTEGER NOT NULL,
     detail TEXT NOT NULL DEFAULT '',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS chat_reports (
     id SERIAL PRIMARY KEY,
     message_id INTEGER NOT NULL,
     channel TEXT NOT NULL,
     reporter_id INTEGER NOT NULL,
     reported_id INTEGER NOT NULL,
     reported_name TEXT NOT NULL,
     snippet TEXT NOT NULL DEFAULT '',
     reason TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'open',
     handled_by INTEGER,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     UNIQUE (message_id, reporter_id)
   )`,
  // Bounty Lab investigations (v2). Created additively; they match the production tables created on Supabase.
  `CREATE TABLE IF NOT EXISTS bounty_cases (
     id TEXT PRIMARY KEY,
     kind TEXT NOT NULL CHECK (kind IN ('real','story','mixed')),
     level TEXT NOT NULL CHECK (level IN ('مبتدئ','متوسط','متقدم','سهل','صعب','خبير')),
     difficulty SMALLINT NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 5),
     tier TEXT NOT NULL DEFAULT 'paid' CHECK (tier IN ('free','paid')),
     status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
     title TEXT NOT NULL,
     summary TEXT NOT NULL DEFAULT '',
     background TEXT NOT NULL DEFAULT '',
     goals JSONB NOT NULL DEFAULT '[]',
     scope JSONB NOT NULL DEFAULT '[]',
     sort INTEGER NOT NULL DEFAULT 0,
     points_total INTEGER NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     published_at TIMESTAMPTZ
   )`,
  `CREATE TABLE IF NOT EXISTS bounty_characters (
     id TEXT NOT NULL,
     case_id TEXT NOT NULL REFERENCES bounty_cases(id) ON DELETE CASCADE,
     name TEXT NOT NULL,
     role TEXT NOT NULL CHECK (role IN ('witness','suspect','victim','staff','investigator')),
     bio TEXT NOT NULL DEFAULT '',
     statement TEXT NOT NULL DEFAULT '',
     alibi TEXT NOT NULL DEFAULT '',
     sort INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (case_id, id)
   )`,
  `CREATE TABLE IF NOT EXISTS bounty_evidence (
     id TEXT NOT NULL,
     case_id TEXT NOT NULL REFERENCES bounty_cases(id) ON DELETE CASCADE,
     kind TEXT NOT NULL CHECK (kind IN ('log','message','file','record','statement','network','device')),
     title TEXT NOT NULL,
     content TEXT NOT NULL DEFAULT '',
     occurred_at TIMESTAMPTZ,
     character_id TEXT,
     requires JSONB NOT NULL DEFAULT '[]',
     tags JSONB NOT NULL DEFAULT '[]',
     sort INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (case_id, id)
   )`,
  `CREATE TABLE IF NOT EXISTS bounty_tasks (
     id TEXT NOT NULL,
     case_id TEXT NOT NULL REFERENCES bounty_cases(id) ON DELETE CASCADE,
     kind TEXT NOT NULL CHECK (kind IN ('analysis','link','timeline','hypothesis','conclusion')),
     sort INTEGER NOT NULL DEFAULT 0,
     title TEXT NOT NULL,
     brief TEXT NOT NULL DEFAULT '',
     points INTEGER NOT NULL DEFAULT 10 CHECK (points BETWEEN 0 AND 1000),
     hints JSONB NOT NULL DEFAULT '[]',
     answer_key JSONB NOT NULL DEFAULT '{}',
     explanation TEXT NOT NULL DEFAULT '',
     PRIMARY KEY (case_id, id)
   )`,
  `CREATE TABLE IF NOT EXISTS bounty_progress (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     case_id TEXT NOT NULL REFERENCES bounty_cases(id) ON DELETE CASCADE,
     status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed')),
     opened_evidence JSONB NOT NULL DEFAULT '[]',
     notes JSONB NOT NULL DEFAULT '[]',
     hypotheses JSONB NOT NULL DEFAULT '[]',
     links JSONB NOT NULL DEFAULT '[]',
     timeline JSONB NOT NULL DEFAULT '[]',
     answers JSONB NOT NULL DEFAULT '{}',
     hints_used JSONB NOT NULL DEFAULT '{}',
     task_points JSONB NOT NULL DEFAULT '{}',
     score INTEGER NOT NULL DEFAULT 0,
     accuracy INTEGER NOT NULL DEFAULT 0,
     points_awarded INTEGER NOT NULL DEFAULT 0,
     started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     completed_at TIMESTAMPTZ,
     PRIMARY KEY (user_id, case_id)
   )`,
  `CREATE TABLE IF NOT EXISTS bounty_certificates (
     id SERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     case_id TEXT NOT NULL REFERENCES bounty_cases(id) ON DELETE CASCADE,
     cert_no TEXT NOT NULL UNIQUE,
     score INTEGER NOT NULL,
     accuracy INTEGER NOT NULL,
     issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     UNIQUE (user_id, case_id)
   )`,
  // Per-case lab sessions: a time-limited simulated target. Additive; no existing table changes.
  `CREATE TABLE IF NOT EXISTS bounty_lab_sessions (
     id SERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     case_id TEXT NOT NULL REFERENCES bounty_cases(id) ON DELETE CASCADE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     expires_at TIMESTAMPTZ NOT NULL,
     stopped_at TIMESTAMPTZ
   )`,
  `CREATE TABLE IF NOT EXISTS scan_jobs (
     id SERIAL PRIMARY KEY,
     owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     file_id BIGINT,
     file_name TEXT NOT NULL,
     file_sha256 TEXT,
     status TEXT NOT NULL,
     verdict TEXT,
     created_at TEXT NOT NULL,
     finished_at TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS tool_scans (
     job_id BIGINT PRIMARY KEY REFERENCES scan_jobs(id) ON DELETE CASCADE,
     source TEXT NOT NULL,
     tool_id TEXT,
     created_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS scan_results (
     job_id BIGINT NOT NULL REFERENCES scan_jobs(id) ON DELETE CASCADE,
     engine TEXT NOT NULL,
     status TEXT NOT NULL,
     summary TEXT,
     duration_ms INTEGER,
     PRIMARY KEY (job_id, engine)
   )`,
  `CREATE TABLE IF NOT EXISTS security_findings (
     id SERIAL PRIMARY KEY,
     job_id BIGINT NOT NULL REFERENCES scan_jobs(id) ON DELETE CASCADE,
     engine TEXT NOT NULL,
     rule TEXT NOT NULL,
     severity TEXT NOT NULL,
     file TEXT,
     line INTEGER,
     message TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS scan_reports (
     job_id BIGINT PRIMARY KEY REFERENCES scan_jobs(id) ON DELETE CASCADE,
     verdict TEXT NOT NULL,
     body TEXT NOT NULL,
     created_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS ai_usage_logs (
     id SERIAL PRIMARY KEY,
     job_id BIGINT,
     purpose TEXT NOT NULL,
     model TEXT,
     status TEXT NOT NULL,
     tokens INTEGER,
     input_tokens INTEGER,
     output_tokens INTEGER,
     created_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS scan_audit_logs (
     id SERIAL PRIMARY KEY,
     actor_id INTEGER,
     action TEXT NOT NULL,
     target TEXT,
     created_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS lab_sessions (
     id SERIAL PRIMARY KEY,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     lab_key TEXT NOT NULL,
     started_at TEXT NOT NULL,
     expires_at TEXT NOT NULL,
     ended_at TEXT,
     status TEXT NOT NULL DEFAULT 'active'
   )`,
   `CREATE INDEX IF NOT EXISTS lab_sessions_user_idx ON lab_sessions (user_id, ended_at)`,
  // tool purchase invoices: snapshots of the price and name taken at purchase time
  `CREATE TABLE IF NOT EXISTS tool_invoices (
     id SERIAL PRIMARY KEY,
     invoice_number TEXT NOT NULL UNIQUE,
     purchase_ref TEXT NOT NULL UNIQUE,
     user_id INTEGER NOT NULL,
     tool_id TEXT NOT NULL,
     tool_name_snapshot TEXT NOT NULL,
     tool_type TEXT NOT NULL,
     amount INTEGER NOT NULL,
     currency TEXT NOT NULL DEFAULT 'POINTS',
     payment_status TEXT NOT NULL DEFAULT 'paid',
     paid_at TEXT NOT NULL,
     issued_at TEXT NOT NULL,
     created_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS tool_invoices_user ON tool_invoices (user_id, issued_at)`,
  `CREATE TABLE IF NOT EXISTS invoice_counters (year INTEGER PRIMARY KEY, n INTEGER NOT NULL)`,


  `CREATE TABLE IF NOT EXISTS staff_profiles (
     user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     status TEXT NOT NULL DEFAULT 'active',
     started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     assistant_notes TEXT NOT NULL DEFAULT ''
   )`,
  `CREATE TABLE IF NOT EXISTS staff_tasks (
     id SERIAL PRIMARY KEY,
     title TEXT NOT NULL,
     description TEXT NOT NULL DEFAULT '',
     category TEXT NOT NULL DEFAULT 'general',
     assigned_to INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_by INTEGER NOT NULL REFERENCES users(id),
     status TEXT NOT NULL DEFAULT 'pending',
     due_at TEXT,
     completion_note TEXT NOT NULL DEFAULT '',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     completed_at TIMESTAMPTZ
   )`,
  `CREATE INDEX IF NOT EXISTS staff_tasks_assignee_idx ON staff_tasks (assigned_to, status, due_at)`,
  `CREATE TABLE IF NOT EXISTS staff_activity (
     id SERIAL PRIMARY KEY,
     actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     action TEXT NOT NULL,
     target_type TEXT NOT NULL DEFAULT 'admin_route',
     target_id TEXT NOT NULL DEFAULT '',
     summary TEXT NOT NULL DEFAULT '',
     route TEXT NOT NULL DEFAULT '',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS staff_activity_actor_idx ON staff_activity (actor_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS staff_warnings (
     id SERIAL PRIMARY KEY,
     staff_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     issued_by INTEGER NOT NULL REFERENCES users(id),
     reason TEXT NOT NULL,
     warning_number INTEGER NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS staff_warning_number_unique ON staff_warnings (staff_id, warning_number)`,
  `CREATE TABLE IF NOT EXISTS staff_monthly_reports (
     id SERIAL PRIMARY KEY,
     staff_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     month_key TEXT NOT NULL,
     report TEXT NOT NULL,
     generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     UNIQUE (staff_id, month_key)
   )`,
  // Admin-edited tool details on top of the built-in catalog (name, description, USD price, section).
  `CREATE TABLE IF NOT EXISTS tool_overrides (
     tool_key TEXT PRIMARY KEY,
     name TEXT,
     description TEXT,
     price_cents INTEGER NOT NULL DEFAULT 0,
     section TEXT NOT NULL DEFAULT 'admin',
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL
   )`,
];

// Run on Postgres only (SQLite test shim has no ADD COLUMN IF NOT EXISTS).
export const MIGRATIONS = [
  `ALTER TABLE payment_requests ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'plan'`,
  `ALTER TABLE payment_requests ADD COLUMN IF NOT EXISTS pack_id TEXT`,
  `ALTER TABLE payment_requests ADD COLUMN IF NOT EXISTS points INTEGER`,
  `ALTER TABLE payment_requests ADD COLUMN IF NOT EXISTS tool_key TEXT`,
  `ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS input_tokens INTEGER`,
  `ALTER TABLE ai_usage_logs ADD COLUMN IF NOT EXISTS output_tokens INTEGER`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS privacy TEXT NOT NULL DEFAULT 'members'`,
  // existing databases: a pending email change lives beside the code until it is verified
  `ALTER TABLE email_codes ADD COLUMN IF NOT EXISTS pending_email TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS show_activity INTEGER NOT NULL DEFAULT 1`,
  `ALTER TABLE spec_settings ADD COLUMN IF NOT EXISTS maintenance INTEGER`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified INTEGER NOT NULL DEFAULT 1`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_v BIGINT NOT NULL DEFAULT 0`,
  `ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS pinned INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS attach_id INTEGER`,
  `ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'text'`,
  `ALTER TABLE event_entries ADD COLUMN IF NOT EXISTS file_data TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS banned INTEGER NOT NULL DEFAULT 0`,
  // trainer ownership: NULL means no trainer owns the track (only admin manages it)
  `ALTER TABLE learn_tracks ADD COLUMN IF NOT EXISTS owner_id INTEGER`,
  // the old self-awarded certificates (client-side, no verification) were retired in favour of the verifiable ones
  `DELETE FROM user_kv WHERE key LIKE 'completed_certs_%' OR key LIKE 'cert_dates_%' OR key LIKE 'cert_points_%' OR key LIKE 'user_certificates_%'`,
  // issued invoices are immutable: the database refuses every update and delete of a tool_invoices row
  `DO $$ BEGIN
     CREATE OR REPLACE FUNCTION tool_invoices_immutable() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $f$
     BEGIN RAISE EXCEPTION 'tool_invoices rows are immutable'; END
     $f$;
     DROP TRIGGER IF EXISTS tool_invoices_immutable ON tool_invoices;
     CREATE TRIGGER tool_invoices_immutable BEFORE UPDATE OR DELETE ON tool_invoices
       FOR EACH ROW EXECUTE FUNCTION tool_invoices_immutable();
   EXCEPTION WHEN others THEN RAISE WARNING 'tool_invoices guard not installed: %', SQLERRM;
   END $$`,
];
