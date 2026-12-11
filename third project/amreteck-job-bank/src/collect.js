// Amreteck Job Bank collector: pulls postings from every enabled source, keeps the pharma / med-device
// engineering, validation, quality, QA, QC and project roles, and saves them to amreteck-job-bank.db.
// Run: npm run collect            (all sources, then update the websites if the job list changed)
//      npm run collect -- email   (only the named sources)
//      npm run collect -- --local (do not update the websites)
import { mkdirSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, loadConfig } from './config.js';
import { openDb, upsertJob, deactivateStale, nowIso } from './db.js';
import { classify } from './classify.js';
import { seedCompanies, targetLookup } from './seed-companies.js';
import { reclassify } from './reclassify.js';
import { updateWebsites } from './update-websites.js';

import * as workday from './sources/workday.js';
import * as greenhouse from './sources/greenhouse.js';
import * as lever from './sources/lever.js';
import * as smartrecruiters from './sources/smartrecruiters.js';
import * as ashby from './sources/ashby.js';
import * as adzuna from './sources/adzuna.js';
import * as usajobs from './sources/usajobs.js';
import * as arbeitnow from './sources/arbeitnow.js';
import * as rss from './sources/rss.js';
import * as email from './sources/email-import.js';

const SOURCES = { email, greenhouse, lever, smartrecruiters, ashby, arbeitnow, rss, usajobs, adzuna, workday };

export async function collect(only = []) {
  const cfg = loadConfig();
  const logDir = path.join(ROOT, 'logs');
  mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, `collect-${new Date().toISOString().slice(0, 10)}.log`);
  const log = msg => { const line = `[${new Date().toLocaleTimeString()}] ${msg}`; console.log(line); appendFileSync(logFile, line + '\n'); };

  const db = openDb();
  if (db.prepare('SELECT COUNT(*) AS n FROM companies').get().n === 0) await seedCompanies(db, log);
  const isTarget = targetLookup(db);

  log('=== Amreteck Job Bank collection started ===');
  const totals = { fetched: 0, kept: 0, new: 0 };
  for (const [name, mod] of Object.entries(SOURCES)) {
    if (only.length && !only.includes(name)) continue;
    if (!cfg.sources[name] || cfg.sources[name].enabled === false) continue;
    const started = nowIso();
    log(`Source: ${name}`);
    let raw = [], error = null;
    try { raw = await mod.fetchJobs(cfg, log); } catch (e) { error = e.message; log(`  ${name}: FAILED ${e.message}`); }
    if (raw.errors) error = raw.errors.join('; ');
    let kept = 0, added = 0;
    db.exec('BEGIN');
    try {
      for (const r of raw) {
        const job = classify(r, cfg, isTarget);
        if (!job) continue;
        kept++;
        if (upsertJob(db, job) === 'new') added++;
      }
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); error = e.message; log(`  ${name}: SAVE FAILED ${e.message}`); }
    db.prepare('INSERT INTO runs (started_at, finished_at, source, fetched, kept, new_jobs, error) VALUES (?,?,?,?,?,?,?)')
      .run(started, nowIso(), name, raw.length, kept, added, error);
    log(`  => ${name}: scanned ${raw.length}, matched ${kept}, new ${added}`);
    totals.fetched += raw.length; totals.kept += kept; totals.new += added;
  }
  const resorted = reclassify(db, cfg);
  if (resorted) log(`Updated the category or region of ${resorted} saved job(s)`);
  const stale = deactivateStale(db, cfg.deactivateAfterDays || 14);
  const active = db.prepare('SELECT COUNT(*) AS n FROM jobs WHERE is_active = 1').get().n;
  log(`=== Done: scanned ${totals.fetched}, matched ${totals.kept}, new ${totals.new}, marked inactive ${stale}, active jobs ${active} ===`);
  db.close();
  return totals;
}

// Run directly (npm run collect, or the page's "Refresh now" button), a collection also updates the live
// websites when the job list changed. Add --local to only update this computer.
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'src', 'collect.js')) {
  const args = process.argv.slice(2);
  const local = args.includes('--local');
  collect(args.filter(a => a !== '--local'))
    .then(() => { if (!local) updateWebsites(); })
    .catch(e => { console.error(e); process.exit(1); });
}
