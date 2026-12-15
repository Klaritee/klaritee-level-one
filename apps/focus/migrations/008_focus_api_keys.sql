-- 008_focus_api_keys.sql
--
-- Klaritee Focus: API keys for programmatic access to the contract analysis endpoint.
--
-- One row per generated key. The secret itself is never stored. What is stored:
--
--   key_hash      SHA-256 of the complete key, lowercase hex. The only thing a presented key is
--                 matched against. Unique, so one secret identifies at most one row.
--   key_prefix    the non-secret prefix the key was issued with (kf_contracts_)
--   key_last4     the final four characters of the key, so a person can recognize it in a list
--   name          the label the owner gave the key
--   scope         what the key authorizes. Only focus_contracts exists today. The CHECK below
--                 holds the list. Change it together with API_KEY_PREFIXES in lib/apiKeys/apiKeys.ts.
--   owner_type    who owns the key. Only 'user' exists today, meaning owner_id is a Clerk user ID.
--   owner_id      the owner's identifier within owner_type
--   active_slot   which of the owner's 10 active-key slots for this scope the key holds, 1 to 10.
--                 Meaningful only while the key is active.
--
-- At most 10 active keys per owner and scope, enforced by the database rather than by request
-- timing, in the same way 001_analysis_usage.sql caps usage slots:
--
--   - active_slot is CHECKed to 1..10, so an eleventh distinct slot cannot be written.
--   - focus_api_keys_active_slot_idx is unique over (owner_type, owner_id, scope, active_slot) for
--     active keys only, so two active keys can never hold the same slot.
--
-- Two concurrent creations that choose the same free slot cannot both commit: the second waits on
-- the unique index, then takes ON CONFLICT DO NOTHING and re-reads. Revoking a key takes it out of
-- the partial index and frees its slot without deleting the row. The limit 10 is also
-- MAX_ACTIVE_API_KEYS in lib/apiKeys/apiKeys.ts. Change both together.
--
-- Ownership is (owner_type, owner_id) rather than a Clerk user column so that organization-owned
-- or locally issued keys can be added later by widening the owner_type CHECK, without replacing
-- the table.
--
-- Revocation never deletes. A revoked key keeps its row for audit: is_active becomes false and
-- revoked_at records when. The focus_api_keys_revocation_state CHECK makes those two columns unable to
-- disagree, so there is no state in which a key is inactive without a revocation time or carries
-- a revocation time while still active.
--
-- The name lives in focus_api_keys rather than api_keys on purpose. Other Klaritee applications
-- have their own api_keys table with a different shape, and CREATE TABLE IF NOT EXISTS against a
-- shared database would silently keep the wrong one.
--
-- Safe against an existing table. Deterministic. No data loss.

BEGIN;

CREATE TABLE IF NOT EXISTS focus_api_keys (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type   TEXT        NOT NULL CHECK (owner_type IN ('user')),
  owner_id     TEXT        NOT NULL CHECK (char_length(owner_id) BETWEEN 1 AND 255),
  scope        TEXT        NOT NULL CHECK (scope IN ('focus_contracts')),
  name         TEXT        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 64),
  key_hash     TEXT        NOT NULL CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  key_prefix   TEXT        NOT NULL CHECK (char_length(key_prefix) BETWEEN 1 AND 32),
  key_last4    TEXT        NOT NULL CHECK (char_length(key_last4) = 4),
  active_slot  SMALLINT    NOT NULL CHECK (active_slot BETWEEN 1 AND 10),
  is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ,
  revoked_at   TIMESTAMPTZ,
  CONSTRAINT focus_api_keys_revocation_state CHECK (
    (is_active AND revoked_at IS NULL) OR (NOT is_active AND revoked_at IS NOT NULL)
  )
);

-- Presented-key lookup. Unique: one secret, one row.
CREATE UNIQUE INDEX IF NOT EXISTS focus_api_keys_key_hash_idx
  ON focus_api_keys (key_hash);

-- The active-key limit. One active key per slot per owner and scope.
CREATE UNIQUE INDEX IF NOT EXISTS focus_api_keys_active_slot_idx
  ON focus_api_keys (owner_type, owner_id, scope, active_slot)
  WHERE is_active;

-- An owner's key list, newest first.
CREATE INDEX IF NOT EXISTS focus_api_keys_owner_idx
  ON focus_api_keys (owner_type, owner_id, created_at DESC);

-- An owner's active keys only. Partial, so revoked history does not grow it.
CREATE INDEX IF NOT EXISTS focus_api_keys_owner_active_idx
  ON focus_api_keys (owner_type, owner_id)
  WHERE is_active;

-- Keys by product scope.
CREATE INDEX IF NOT EXISTS focus_api_keys_scope_idx
  ON focus_api_keys (scope);

COMMIT;
