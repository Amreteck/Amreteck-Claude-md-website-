-- Amreteck Job Bank schema (SQLite)
CREATE TABLE IF NOT EXISTS jobs (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  title               TEXT NOT NULL,
  company             TEXT,
  location            TEXT,
  country             TEXT,
  region              TEXT,          -- USA, Canada, Europe, Australia & NZ, Middle East, Bangladesh, Other, Unknown
  category            TEXT,          -- Validation, QC, Quality / QA, Projects, Engineering, Other
  seniority           TEXT,
  employment_type     TEXT,
  remote              TEXT,          -- onsite, hybrid, remote
  salary_text         TEXT,
  description_snippet TEXT,
  url                 TEXT,
  source              TEXT NOT NULL, -- workday:Pfizer, greenhouse:..., adzuna, usajobs, linkedin-email, manual ...
  source_job_id       TEXT NOT NULL,
  dedup_key           TEXT,
  is_target_company   INTEGER NOT NULL DEFAULT 0,
  posted_date         TEXT,          -- YYYY-MM-DD
  first_seen          TEXT NOT NULL, -- ISO timestamp
  last_seen           TEXT NOT NULL,
  is_active           INTEGER NOT NULL DEFAULT 1,
  status              TEXT NOT NULL DEFAULT 'New',
  notes               TEXT NOT NULL DEFAULT '',
  UNIQUE (source, source_job_id)
);
CREATE INDEX IF NOT EXISTS idx_jobs_dedup    ON jobs(dedup_key);
CREATE INDEX IF NOT EXISTS idx_jobs_posted   ON jobs(posted_date);
CREATE INDEX IF NOT EXISTS idx_jobs_filters  ON jobs(category, region, status, is_active);

CREATE TABLE IF NOT EXISTS companies (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  name      TEXT NOT NULL UNIQUE,
  name_key  TEXT NOT NULL,
  country   TEXT,
  region    TEXT,
  segment   TEXT,
  website   TEXT,
  origin    TEXT                -- which target list it came from
);
CREATE INDEX IF NOT EXISTS idx_companies_key ON companies(name_key);

CREATE TABLE IF NOT EXISTS runs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at  TEXT NOT NULL,
  finished_at TEXT,
  source      TEXT NOT NULL,
  fetched     INTEGER NOT NULL DEFAULT 0,
  kept        INTEGER NOT NULL DEFAULT 0,
  new_jobs    INTEGER NOT NULL DEFAULT 0,
  error       TEXT
);
