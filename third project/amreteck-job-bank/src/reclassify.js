// Re-sorts saved jobs into categories using the current keywords in config.json.
// Runs at the end of every collection; run it by hand after editing categories: npm run reclassify
// Jobs you added yourself (source "manual") keep the category you gave them.
import path from 'node:path';
import { ROOT, loadConfig } from './config.js';
import { openDb } from './db.js';
import { categorize } from './classify.js';

const GENERAL_BOARDS = /^(adzuna|arbeitnow|usajobs|rss:)/;

export function reclassify(db, cfg = loadConfig()) {
  const rows = db.prepare("SELECT id, title, category, source, is_target_company FROM jobs WHERE source <> 'manual'").all();
  const update = db.prepare('UPDATE jobs SET category = ? WHERE id = ?');
  let changed = 0;
  db.exec('BEGIN');
  for (const r of rows) {
    const trusted = !GENERAL_BOARDS.test(r.source) || !!r.is_target_company;
    const cat = categorize(r.title, cfg, trusted);
    if (cat && cat !== r.category) { update.run(cat, r.id); changed++; }
  }
  db.exec('COMMIT');
  return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'src', 'reclassify.js')) {
  const db = openDb();
  console.log(`Re-sorted ${reclassify(db)} job(s) into new categories.`);
  console.table(db.prepare('SELECT category, COUNT(*) AS jobs FROM jobs WHERE is_active = 1 GROUP BY category ORDER BY jobs DESC').all());
  db.close();
}
