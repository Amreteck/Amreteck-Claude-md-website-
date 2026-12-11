// Re-sorts saved jobs into categories using the current keywords in config.json, and fills in
// country and region where newer location rules can now tell them.
// Runs at the end of every collection; run it by hand after editing categories: npm run reclassify
// Jobs you added yourself (source "manual") keep the category you gave them.
import path from 'node:path';
import { ROOT, loadConfig } from './config.js';
import { openDb } from './db.js';
import { categorize, countryFromLocation, regionForCountry } from './classify.js';

const GENERAL_BOARDS = /^(adzuna|arbeitnow|usajobs|rss:)/;

export function reclassify(db, cfg = loadConfig()) {
  const rows = db.prepare("SELECT id, title, category, source, is_target_company, location, country, region FROM jobs WHERE source <> 'manual'").all();
  const update = db.prepare('UPDATE jobs SET category = ? WHERE id = ?');
  const place = db.prepare('UPDATE jobs SET country = ?, region = ? WHERE id = ?');
  let changed = 0;
  db.exec('BEGIN');
  for (const r of rows) {
    const trusted = !GENERAL_BOARDS.test(r.source) || !!r.is_target_company;
    const cat = categorize(r.title, cfg, trusted);
    if (cat && cat !== r.category) { update.run(cat, r.id); changed++; }
    const country = r.country || countryFromLocation(r.location);
    const region = regionForCountry(country);
    if (country && (country !== r.country || region !== r.region)) { place.run(country, region, r.id); changed++; }
  }
  db.exec('COMMIT');
  return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'src', 'reclassify.js')) {
  const db = openDb();
  console.log(`Updated the category or region of ${reclassify(db)} job(s).`);
  console.table(db.prepare('SELECT category, COUNT(*) AS jobs FROM jobs WHERE is_active = 1 GROUP BY category ORDER BY jobs DESC').all());
  console.table(db.prepare('SELECT region, COUNT(*) AS jobs FROM jobs WHERE is_active = 1 GROUP BY region ORDER BY jobs DESC').all());
  db.close();
}
