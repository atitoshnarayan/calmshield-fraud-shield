/*
# Create scam_checks table (single-tenant, no auth)

1. New Tables
- `scam_checks`
- `id` (uuid, primary key, default gen_random_uuid())
- `transcript` (text, not null) — the call text that was analyzed
- `source` (text, not null, default 'manual') — 'voice', 'manual', or 'demo'
- `risk_level` (text, not null) — 'SAFE' | 'WARNING' | 'DANGER'
- `confidence` (integer, not null, default 0) — 0-100
- `result` (jsonb, not null) — full analysis payload returned to the UI
- `created_at` (timestamptz, default now())
2. Security
- Enable RLS on `scam_checks`.
- Grant SELECT, INSERT to `anon` + `authenticated` (no-login app).
- Policies allow anon + authenticated to insert and read; nobody can update or delete via the API (checks are an immutable log).
*/

CREATE TABLE IF NOT EXISTS scam_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transcript text NOT NULL,
  source text NOT NULL DEFAULT 'manual',
  risk_level text NOT NULL,
  confidence integer NOT NULL DEFAULT 0,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE scam_checks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON scam_checks TO anon, authenticated;

DROP POLICY IF EXISTS "anon_insert_scam_checks" ON scam_checks;
CREATE POLICY "anon_insert_scam_checks"
ON scam_checks FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "anon_select_scam_checks" ON scam_checks;
CREATE POLICY "anon_select_scam_checks"
ON scam_checks FOR SELECT
TO anon, authenticated
USING (true);
