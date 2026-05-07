CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('employee', 'manager', 'admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE review_status AS ENUM (
    'NOT_STARTED',
    'SELF_SUBMITTED',
    'MANAGER_REVIEWED',
    'FOUNDER_REVIEWED',
    'FINALIZED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_number text UNIQUE NOT NULL,
  full_name text NOT NULL,
  email text UNIQUE NOT NULL,
  google_id text UNIQUE,
  avatar_url text,
  password_hash text NOT NULL,
  role user_role NOT NULL DEFAULT 'employee',
  manager_id uuid REFERENCES users(id) ON DELETE SET NULL,
  date_of_joining date,
  job_title text,
  business_unit text,
  department text,
  location text,
  legal_entity text,
  is_active boolean NOT NULL DEFAULT true,
  must_change_password boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_manager_id ON users(manager_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users((lower(email)));

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  status review_status NOT NULL DEFAULT 'NOT_STARTED',
  self_review_text text,
  self_submitted_at timestamptz,
  kra_rating smallint CHECK (kra_rating BETWEEN 1 AND 5),
  behavioral_rating smallint CHECK (behavioral_rating BETWEEN 1 AND 5),
  manager_overall_rating smallint CHECK (manager_overall_rating BETWEEN 1 AND 5),
  manager_comments text,
  manager_id uuid REFERENCES users(id) ON DELETE SET NULL,
  manager_reviewed_at timestamptz,
  founder_kra_rating smallint CHECK (founder_kra_rating BETWEEN 1 AND 5),
  founder_behavioral_rating smallint CHECK (founder_behavioral_rating BETWEEN 1 AND 5),
  founder_overall_rating smallint CHECK (founder_overall_rating BETWEEN 1 AND 5),
  founder_comments text,
  founder_id uuid REFERENCES users(id) ON DELETE SET NULL,
  founder_reviewed_at timestamptz,
  final_rating numeric(3,1) CHECK (final_rating IS NULL OR final_rating BETWEEN 1 AND 5),
  finalized_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);
CREATE INDEX IF NOT EXISTS idx_reviews_manager_id ON reviews(manager_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id bigserial PRIMARY KEY,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS users_set_updated_at ON users;
CREATE TRIGGER users_set_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS reviews_set_updated_at ON reviews;
CREATE TRIGGER reviews_set_updated_at
BEFORE UPDATE ON reviews
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE FUNCTION calculate_review_final_rating()
RETURNS trigger AS $$
DECLARE
  effective_kra numeric;
  effective_behavioral numeric;
  effective_overall numeric;
BEGIN
  effective_kra := COALESCE(NEW.founder_kra_rating, NEW.kra_rating);
  effective_behavioral := COALESCE(NEW.founder_behavioral_rating, NEW.behavioral_rating);
  effective_overall := COALESCE(NEW.founder_overall_rating, NEW.manager_overall_rating);

  IF effective_kra IS NOT NULL AND effective_behavioral IS NOT NULL AND effective_overall IS NOT NULL THEN
    NEW.final_rating := round(((0.5 * effective_kra) + (0.3 * effective_behavioral) + (0.2 * effective_overall))::numeric, 1);
  ELSE
    NEW.final_rating := NULL;
  END IF;

  IF NEW.status = 'FINALIZED' AND NEW.finalized_at IS NULL THEN
    NEW.finalized_at := now();
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS reviews_calculate_final_rating ON reviews;
CREATE TRIGGER reviews_calculate_final_rating
BEFORE INSERT OR UPDATE OF kra_rating, behavioral_rating, manager_overall_rating, founder_kra_rating, founder_behavioral_rating, founder_overall_rating, status
ON reviews
FOR EACH ROW EXECUTE FUNCTION calculate_review_final_rating();
