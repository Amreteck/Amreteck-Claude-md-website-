// Loads the companies from the "Pharma & MedDevice Targets" spreadsheets into the companies table.
// Jobs from these companies are flagged as target companies and always kept (no pharma keyword check).
// Run: npm run seed   (collect.js also runs it automatically when the table is empty)
import ExcelJS from 'exceljs';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './config.js';
import { openDb, normalizeName } from './db.js';
import { regionForCountry, countryFromLocation } from './classify.js';

const cellText = v => (v == null ? '' : typeof v === 'object' ? String(v.text ?? v.hyperlink ?? v.result ?? '') : String(v)).trim();

export async function seedCompanies(db, log = console.log) {
  const parent = path.resolve(ROOT, '..');
  const files = readdirSync(parent).filter(f => /^Pharma & MedDevice Targets.*\.xlsx$/i.test(f));
  let added = 0;
  const insert = db.prepare(`INSERT OR IGNORE INTO companies (name, name_key, country, region, segment, website, origin)
                             VALUES (?,?,?,?,?,?,?)`);
  for (const f of files) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(path.join(parent, f));
    for (const ws of wb.worksheets) {
      const header = Array.from(ws.getRow(1).values || [], cellText);
      const col = name => header.findIndex(h => h.toLowerCase() === name);
      const cCompany = col('company');
      if (cCompany < 0) continue;                    // e.g. the Summary sheet
      const cCountry = col('country'), cCity = col('city'), cSeg = col('segment'), cWeb = col('website');
      for (let r = 2; r <= ws.rowCount; r++) {
        const v = ws.getRow(r).values || [];
        const name = cellText(v[cCompany]);
        if (!name) continue;
        // Country-per-sheet files (Middle East list) have no Country column: use the sheet name.
        const country = countryFromLocation(cCountry > 0 ? cellText(v[cCountry]) : ws.name)
          || countryFromLocation(cCity > 0 ? cellText(v[cCity]) : '');
        const res = insert.run(name, normalizeName(name), country, regionForCountry(country),
          cSeg > 0 ? cellText(v[cSeg]) : null, cWeb > 0 ? cellText(v[cWeb]) : null, `${f} / ${ws.name}`);
        added += Number(res.changes);
      }
    }
  }
  log(`Target companies loaded: ${added} new (${files.length} spreadsheet(s) found)`);
  return added;
}

// Returns a function company -> boolean (is it one of the target companies?)
export function targetLookup(db) {
  const keys = db.prepare('SELECT name_key FROM companies').all().map(r => r.name_key).filter(k => k.length >= 4);
  const set = new Set(keys);
  return company => {
    const k = normalizeName(company);
    if (!k) return false;
    if (set.has(k)) return true;
    // "Hikma Pharmaceuticals (Jordan operations)" vs "Hikma": match on a leading whole word sequence
    return keys.some(t => k.startsWith(`${t} `) || t.startsWith(`${k} `));
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'src', 'seed-companies.js')) {
  const db = openDb();
  await seedCompanies(db);
  db.close();
}
