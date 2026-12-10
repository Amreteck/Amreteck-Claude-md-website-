// SQLite access for Amreteck Job Bank, using Node's built-in node:sqlite.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './config.js';

export const DB_PATH = path.join(ROOT, 'amreteck-job-bank.db');

export const STATUSES = ['New', 'Saved', 'Applied', 'Interviewing', 'Offer', 'Rejected', 'Not interested'];

export function openDb() {
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  db.exec(readFileSync(path.join(ROOT, 'db', 'schema.sql'), 'utf8'));
  return db;
}

export const nowIso = () => new Date().toISOString();

export function normalizeName(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/\b(inc|llc|ltd|plc|corp|corporation|co|company|gmbh|ag|sa|s\.a|limited|group|holdings?|pharmaceuticals?|pharma)\b\.?/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function dedupKey(job) {
  const t = String(job.title || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  return `${normalizeName(job.company)}|${t}|${String(job.country || '').toLowerCase()}`;
}

// Insert or refresh one job. Returns 'new', 'updated' or 'duplicate'.
export function upsertJob(db, job) {
  const now = nowIso();
  const key = dedupKey(job);
  const existing = db.prepare('SELECT id FROM jobs WHERE source = ? AND source_job_id = ?').get(job.source, String(job.source_job_id));
  if (existing) {
    db.prepare(`UPDATE jobs SET last_seen = ?, is_active = 1, title = ?, location = COALESCE(?, location),
                posted_date = COALESCE(posted_date, ?), url = COALESCE(?, url) WHERE id = ?`)
      .run(now, job.title, job.location ?? null, job.posted_date ?? null, job.url ?? null, existing.id);
    return 'updated';
  }
  const dup = db.prepare('SELECT id FROM jobs WHERE dedup_key = ? AND is_active = 1 LIMIT 1').get(key);
  if (dup) {
    db.prepare('UPDATE jobs SET last_seen = ? WHERE id = ?').run(now, dup.id);
    return 'duplicate';
  }
  db.prepare(`INSERT INTO jobs (title, company, location, country, region, category, seniority, employment_type, remote,
      salary_text, description_snippet, url, source, source_job_id, dedup_key, is_target_company, posted_date,
      first_seen, last_seen, is_active, status, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)`)
    .run(job.title, job.company ?? null, job.location ?? null, job.country ?? null, job.region ?? null,
      job.category ?? null, job.seniority ?? null, job.employment_type ?? null, job.remote ?? null,
      job.salary_text ?? null, job.description_snippet ?? null, job.url ?? null, job.source, String(job.source_job_id),
      key, job.is_target_company ? 1 : 0, job.posted_date ?? null, now, now, job.status || 'New', job.notes || '');
  return 'new';
}

export function deactivateStale(db, days) {
  const cutoff = new Date(Date.now() - days * 86400000).toISOString();
  return db.prepare(`UPDATE jobs SET is_active = 0 WHERE is_active = 1 AND source <> 'manual' AND last_seen < ?`).run(cutoff).changes;
}
