CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS businesses (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL CHECK(status IN ('active','inactive')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(name)
);
CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL CHECK(status IN ('active','inactive')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(business_id,name),
  UNIQUE(business_id,id)
);
CREATE TABLE IF NOT EXISTS programmes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT,
  description TEXT,
  status TEXT NOT NULL CHECK(status IN ('upcoming','active','completed')),
  start_date TEXT,
  end_date TEXT,
  registration_opens_at TEXT,
  registration_closes_at TEXT,
  registration_enabled INTEGER NOT NULL DEFAULT 1 CHECK(registration_enabled IN (0,1)),
  individual_allocation_enabled INTEGER NOT NULL DEFAULT 1 CHECK(individual_allocation_enabled IN (0,1)),
  group_allocation_enabled INTEGER NOT NULL DEFAULT 1 CHECK(group_allocation_enabled IN (0,1)),
  self_verification_text TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK(start_date IS NULL OR end_date IS NULL OR start_date <= end_date)
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL CHECK(length(trim(full_name)) >= 2),
  email TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK(status IN ('active','inactive')),
  email_verified_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS user_roles (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  role TEXT NOT NULL CHECK(role IN ('participant','programme_admin','super_admin')),
  programme_id TEXT REFERENCES programmes(id) ON DELETE RESTRICT,
  PRIMARY KEY(user_id,role,programme_id)
);
CREATE TABLE IF NOT EXISTS programme_settings (
  programme_id TEXT PRIMARY KEY REFERENCES programmes(id) ON DELETE RESTRICT,
  leaderboard_overall INTEGER NOT NULL DEFAULT 1 CHECK(leaderboard_overall IN (0,1)),
  leaderboard_business INTEGER NOT NULL DEFAULT 1 CHECK(leaderboard_business IN (0,1)),
  leaderboard_department INTEGER NOT NULL DEFAULT 1 CHECK(leaderboard_department IN (0,1)),
  leaderboard_individual INTEGER NOT NULL DEFAULT 1 CHECK(leaderboard_individual IN (0,1)),
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS programme_participants (
  id TEXT PRIMARY KEY,
  programme_id TEXT NOT NULL REFERENCES programmes(id) ON DELETE RESTRICT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT,
  department_id TEXT NOT NULL,
  invitation_code_id TEXT REFERENCES invitation_codes(id) ON DELETE RESTRICT,
  status TEXT NOT NULL CHECK(status IN ('active','inactive')),
  joined_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(programme_id,user_id),
  UNIQUE(programme_id,id),
  FOREIGN KEY(business_id,department_id) REFERENCES departments(business_id,id) ON DELETE RESTRICT
);
CREATE TABLE IF NOT EXISTS invitation_codes (
  id TEXT PRIMARY KEY,
  programme_id TEXT NOT NULL REFERENCES programmes(id) ON DELETE RESTRICT,
  code_hash TEXT NOT NULL,
  code_hint TEXT NOT NULL,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT,
  department_id TEXT NOT NULL,
  usage_limit INTEGER CHECK(usage_limit IS NULL OR usage_limit >= 0),
  usage_count INTEGER NOT NULL DEFAULT 0 CHECK(usage_count >= 0),
  expiry_date TEXT,
  status TEXT NOT NULL CHECK(status IN ('active','inactive')),
  description TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(programme_id,code_hash),
  FOREIGN KEY(business_id,department_id) REFERENCES departments(business_id,id) ON DELETE RESTRICT,
  CHECK(usage_limit IS NULL OR usage_count <= usage_limit)
);
CREATE TABLE IF NOT EXISTS invitation_redemptions (
  id TEXT PRIMARY KEY,
  invitation_code_id TEXT NOT NULL REFERENCES invitation_codes(id) ON DELETE RESTRICT,
  programme_participant_id TEXT NOT NULL REFERENCES programme_participants(id) ON DELETE RESTRICT,
  redeemed_at TEXT NOT NULL,
  UNIQUE(programme_participant_id)
);
CREATE TABLE IF NOT EXISTS juzuk_allocations (
  id TEXT PRIMARY KEY,
  programme_id TEXT NOT NULL REFERENCES programmes(id) ON DELETE RESTRICT,
  allocation_type TEXT NOT NULL CHECK(allocation_type IN ('individual','group')),
  participant_id TEXT REFERENCES programme_participants(id) ON DELETE RESTRICT,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE RESTRICT,
  department_id TEXT NOT NULL,
  juzuk_number INTEGER NOT NULL CHECK(juzuk_number BETWEEN 1 AND 30),
  status TEXT NOT NULL CHECK(status IN ('assigned','in-progress','completed','available')),
  assigned_date TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY(business_id,department_id) REFERENCES departments(business_id,id) ON DELETE RESTRICT,
  CHECK((allocation_type='individual' AND participant_id IS NOT NULL) OR (allocation_type='group' AND participant_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_group_juzuk_per_department ON juzuk_allocations(programme_id,department_id,juzuk_number) WHERE allocation_type='group';
CREATE UNIQUE INDEX IF NOT EXISTS uq_individual_juzuk_per_participant ON juzuk_allocations(programme_id,participant_id,juzuk_number) WHERE allocation_type='individual';
CREATE INDEX IF NOT EXISTS ix_allocations_participant_status ON juzuk_allocations(programme_id,participant_id,status);
CREATE INDEX IF NOT EXISTS ix_allocations_department_type_status ON juzuk_allocations(programme_id,department_id,allocation_type,status);
CREATE TABLE IF NOT EXISTS team_claims (
  id TEXT PRIMARY KEY,
  allocation_id TEXT NOT NULL REFERENCES juzuk_allocations(id) ON DELETE RESTRICT,
  programme_participant_id TEXT NOT NULL REFERENCES programme_participants(id) ON DELETE RESTRICT,
  claimed_at TEXT NOT NULL,
  released_at TEXT,
  released_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  release_reason TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_claim_per_allocation ON team_claims(allocation_id) WHERE released_at IS NULL;
CREATE INDEX IF NOT EXISTS ix_claim_participant_time ON team_claims(programme_participant_id,claimed_at);
CREATE TABLE IF NOT EXISTS reading_logs (
  id TEXT PRIMARY KEY,
  programme_id TEXT NOT NULL REFERENCES programmes(id) ON DELETE RESTRICT,
  participant_id TEXT NOT NULL REFERENCES programme_participants(id) ON DELETE RESTRICT,
  allocation_id TEXT NOT NULL UNIQUE REFERENCES juzuk_allocations(id) ON DELETE RESTRICT,
  juzuk_number INTEGER NOT NULL CHECK(juzuk_number BETWEEN 1 AND 30),
  allocation_type TEXT NOT NULL CHECK(allocation_type IN ('individual','group')),
  completion_date TEXT NOT NULL,
  self_verified INTEGER NOT NULL CHECK(self_verified=1),
  self_verified_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_readings_programme_date ON reading_logs(programme_id,completion_date);
CREATE INDEX IF NOT EXISTS ix_readings_participant_date ON reading_logs(programme_id,participant_id,completion_date);
CREATE TABLE IF NOT EXISTS reading_corrections (
  id TEXT PRIMARY KEY,
  reading_log_id TEXT NOT NULL REFERENCES reading_logs(id) ON DELETE RESTRICT,
  actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  previous_value TEXT NOT NULL,
  new_value TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS faqs (
  id TEXT PRIMARY KEY,
  programme_id TEXT NOT NULL REFERENCES programmes(id) ON DELETE RESTRICT,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  active INTEGER NOT NULL CHECK(active IN (0,1)),
  display_order INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT REFERENCES users(id) ON DELETE RESTRICT,
  programme_id TEXT REFERENCES programmes(id) ON DELETE RESTRICT,
  action_type TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  description TEXT NOT NULL,
  reason TEXT,
  previous_value TEXT,
  new_value TEXT,
  request_id TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_audit_created ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS ix_audit_target_time ON audit_logs(target_type,target_id,created_at);
CREATE TABLE IF NOT EXISTS auth_challenges (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK(purpose IN ('login','registration')),
  code_hash TEXT NOT NULL,
  registration_json TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_auth_challenges_email_time ON auth_challenges(email,created_at);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  csrf_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_sessions_user ON sessions(user_id,expires_at);
