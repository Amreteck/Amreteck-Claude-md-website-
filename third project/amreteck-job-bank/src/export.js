// Exports the Job Bank to "Amreteck Job Bank.xlsx": an All Jobs sheet plus one sheet per category.
// Run: npm run export
import ExcelJS from 'exceljs';
import path from 'node:path';
import { ROOT } from './config.js';
import { openDb } from './db.js';

const COLUMNS = [
  { header: 'Posted', key: 'posted_date', width: 12 },
  { header: 'Title', key: 'title', width: 48 },
  { header: 'Company', key: 'company', width: 28 },
  { header: 'Location', key: 'location', width: 28 },
  { header: 'Country', key: 'country', width: 16 },
  { header: 'Region', key: 'region', width: 14 },
  { header: 'Category', key: 'category', width: 14 },
  { header: 'Seniority', key: 'seniority', width: 16 },
  { header: 'Target company', key: 'target', width: 10 },
  { header: 'Status', key: 'status', width: 14 },
  { header: 'Notes', key: 'notes', width: 30 },
  { header: 'Source', key: 'source', width: 22 },
  { header: 'Active', key: 'active', width: 8 },
  { header: 'First seen', key: 'first_seen', width: 12 },
  { header: 'Link', key: 'url', width: 40 },
];

export async function buildWorkbook(db, where = 'is_active = 1', args = []) {
  const rows = db.prepare(`SELECT * FROM jobs WHERE ${where} ORDER BY COALESCE(posted_date, substr(first_seen,1,10)) DESC`).all(...args);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Amreteck Job Bank';
  const addSheet = (name, list) => {
    const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    ws.columns = COLUMNS;
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B3C5D' } };
    for (const r of list) {
      const row = ws.addRow({
        ...r,
        target: r.is_target_company ? 'Yes' : '',
        active: r.is_active ? 'Yes' : 'No',
        first_seen: String(r.first_seen).slice(0, 10),
        url: r.url ? { text: 'Open posting', hyperlink: r.url } : '',
      });
      if (r.url) row.getCell('url').font = { color: { argb: 'FF1565C0' }, underline: true };
    }
    ws.autoFilter = { from: 'A1', to: { row: 1, column: COLUMNS.length } };
  };
  addSheet('All Jobs', rows);
  for (const cat of [...new Set(rows.map(r => r.category).filter(Boolean))].sort()) {
    addSheet(cat.replace(/[\\/*?:[\]]/g, '-').slice(0, 31), rows.filter(r => r.category === cat));
  }
  return wb;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'src', 'export.js')) {
  const db = openDb();
  const wb = await buildWorkbook(db);
  const file = path.join(ROOT, 'Amreteck Job Bank.xlsx');
  await wb.xlsx.writeFile(file);
  console.log(`Saved ${file}`);
  db.close();
}
