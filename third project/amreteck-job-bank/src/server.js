// Amreteck Job Bank web app: http://localhost:4321  (listens on this computer only)
// Run: npm start
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { ROOT, loadConfig } from './config.js';
import { openDb, upsertJob, STATUSES, nowIso } from './db.js';
import { countryFromLocation, regionForCountry, categorize, seniorityOf, remoteOf } from './classify.js';
import { targetLookup } from './seed-companies.js';
import { buildWorkbook } from './export.js';

const cfg = loadConfig();
const db = openDb();
const PUBLIC = path.join(ROOT, 'public');
const STATIC = {
  '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/styles.css': 'styles.css',
  '/add': 'add.html', '/add.js': 'add.js', '/bookmarklet.js': 'bookmarklet.js',
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

let collectRun = { running: false, startedAt: null, finishedAt: null, exitCode: null, output: '' };

// After a job is added, deleted or moved to another category here, update the live websites once the
// changes stop for a couple of minutes (several quick edits become one push). Collections update the
// websites themselves (collect.js). Nothing is pushed if the published list did not change.
const WEBSITE_DELAY_MS = 2 * 60 * 1000;
let websiteTimer = null;
const scheduleWebsiteUpdate = () => {
  if (cfg.publish?.autoDeploy === false) return;
  clearTimeout(websiteTimer);
  websiteTimer = setTimeout(() => {
    websiteTimer = null;
    spawn(process.execPath, [path.join(ROOT, 'src', 'update-websites.js')], { cwd: ROOT, stdio: 'ignore' })
      .on('error', e => console.error('Website update failed to start:', e.message));
  }, WEBSITE_DELAY_MS);
};

const send = (res, code, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};

async function readBody(req) {
  let data = '';
  for await (const chunk of req) { data += chunk; if (data.length > 100000) throw new Error('Request too large'); }
  return data ? JSON.parse(data) : {};
}

const safeUrl = u => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; } };

// Builds the WHERE clause from the filter query string.
function filters(q) {
  const where = [], args = [];
  if (q.get('active') !== 'all') where.push('is_active = 1');
  for (const col of ['category', 'region', 'country', 'status', 'source']) {
    const v = q.get(col);
    if (v) { where.push(col === 'source' ? 'source LIKE ?' : `${col} = ?`); args.push(col === 'source' ? `${v}%` : v); }
  }
  const days = Number(q.get('days'));
  if (days > 0) {
    where.push("COALESCE(posted_date, substr(first_seen,1,10)) >= ?");
    args.push(new Date(Date.now() - days * 86400000).toISOString().slice(0, 10));
  }
  if (q.get('target') === '1') where.push('is_target_company = 1');
  if (q.get('since')) { where.push('first_seen > ?'); args.push(q.get('since')); }
  const text = (q.get('q') || '').trim();
  if (text) {
    for (const word of text.split(/\s+/).slice(0, 6)) {
      where.push("(title LIKE ? OR company LIKE ? OR location LIKE ? OR notes LIKE ?)");
      const w = `%${word}%`; args.push(w, w, w, w);
    }
  }
  return { sql: where.length ? where.join(' AND ') : '1=1', args };
}

const SORTS = {
  posted: "COALESCE(posted_date, substr(first_seen,1,10)) DESC, id DESC",
  found: 'first_seen DESC, id DESC',
  company: 'company COLLATE NOCASE, title COLLATE NOCASE',
  title: 'title COLLATE NOCASE',
};

async function api(req, res, url) {
  const q = url.searchParams;
  const p = url.pathname;

  if (p === '/api/jobs' && req.method === 'GET') {
    const f = filters(q);
    const limit = Math.min(Number(q.get('limit')) || 100, 500);
    const offset = Math.max(Number(q.get('offset')) || 0, 0);
    const total = db.prepare(`SELECT COUNT(*) AS n FROM jobs WHERE ${f.sql}`).get(...f.args).n;
    const rows = db.prepare(`SELECT * FROM jobs WHERE ${f.sql} ORDER BY ${SORTS[q.get('sort')] || SORTS.posted} LIMIT ? OFFSET ?`)
      .all(...f.args, limit, offset);
    return send(res, 200, { total, rows });
  }

  if (p === '/api/meta') {
    const count = col => db.prepare(`SELECT ${col} AS v, COUNT(*) AS n FROM jobs WHERE is_active = 1 AND ${col} IS NOT NULL GROUP BY ${col} ORDER BY n DESC`).all();
    const sources = db.prepare(`SELECT CASE WHEN instr(source, ':') > 0 THEN substr(source, 1, instr(source, ':') - 1) ELSE source END AS v,
                                COUNT(*) AS n FROM jobs WHERE is_active = 1 GROUP BY v ORDER BY n DESC`).all();
    const lastRuns = db.prepare(`SELECT source, MAX(finished_at) AS finished_at, fetched, kept, new_jobs, error FROM runs GROUP BY source ORDER BY source`).all();
    const totals = db.prepare(`SELECT COUNT(*) AS total, SUM(is_active) AS active FROM jobs`).get();
    return send(res, 200, {
      statuses: STATUSES, categories: Object.keys(cfg.categories).concat('Other'),
      byCategory: count('category'), byRegion: count('region'), byCountry: count('country'), byStatus: count('status'),
      bySource: sources, lastRuns, totals, collect: collectRun,
    });
  }

  const m = p.match(/^\/api\/jobs\/(\d+)$/);
  if (m && req.method === 'PATCH') {
    const b = await readBody(req);
    const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(Number(m[1]));
    if (!job) return send(res, 404, { error: 'Not found' });
    if (b.status !== undefined) {
      if (!STATUSES.includes(b.status)) return send(res, 400, { error: 'Unknown status' });
      db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(b.status, job.id);
    }
    if (b.notes !== undefined) db.prepare('UPDATE jobs SET notes = ? WHERE id = ?').run(String(b.notes).slice(0, 4000), job.id);
    if (b.category !== undefined) { db.prepare('UPDATE jobs SET category = ? WHERE id = ?').run(String(b.category).slice(0, 40), job.id); scheduleWebsiteUpdate(); }
    return send(res, 200, db.prepare('SELECT * FROM jobs WHERE id = ?').get(job.id));
  }
  if (m && req.method === 'DELETE') {
    const r = db.prepare("DELETE FROM jobs WHERE id = ? AND source = 'manual'").run(Number(m[1]));
    if (r.changes) scheduleWebsiteUpdate();
    return send(res, r.changes ? 200 : 400, r.changes ? { ok: true } : { error: 'Only jobs you added by hand can be deleted; set others to "Not interested".' });
  }

  if (p === '/api/jobs' && req.method === 'POST') {
    const b = await readBody(req);
    const link = safeUrl(b.url);
    if (!b.title || !String(b.title).trim()) return send(res, 400, { error: 'Title is required' });
    if (b.url && !link) return send(res, 400, { error: 'Link must start with http:// or https://' });
    const host = link ? new URL(link).hostname.replace(/^www\./, '') : '';
    const linkedinId = link && link.match(/linkedin\.com\/(?:comm\/)?jobs\/view\/(?:[^/?]*-)?(\d{6,})/)?.[1];
    const title = String(b.title).trim().slice(0, 200);
    const country = (b.country && String(b.country).trim()) || countryFromLocation(b.location);
    const job = {
      source: 'manual',
      source_job_id: linkedinId ? `linkedin:${linkedinId}` : (link || `manual:${Date.now()}`),
      title,
      company: String(b.company || '').trim().slice(0, 200) || null,
      location: String(b.location || '').trim().slice(0, 200) || null,
      country,
      region: regionForCountry(country),
      category: b.category || categorize(title, cfg, true) || 'Other',
      seniority: seniorityOf(title),
      remote: remoteOf(`${title} ${b.location || ''}`),
      url: link,
      posted_date: b.posted_date || nowIso().slice(0, 10),
      notes: String(b.notes || '').slice(0, 4000) + (host && !b.notes ? `Added from ${host}` : ''),
      status: STATUSES.includes(b.status) ? b.status : 'Saved',
      is_target_company: targetLookup(db)(b.company),
    };
    const result = upsertJob(db, job);
    scheduleWebsiteUpdate();
    return send(res, result === 'new' ? 201 : 200, { result });
  }

  if (p === '/api/collect' && req.method === 'POST') {
    if (collectRun.running) return send(res, 409, { error: 'A collection is already running' });
    collectRun = { running: true, startedAt: nowIso(), finishedAt: null, exitCode: null, output: '' };
    const child = spawn(process.execPath, [path.join(ROOT, 'src', 'collect.js')], { cwd: ROOT });
    const add = d => { collectRun.output = (collectRun.output + d).slice(-20000); };
    child.stdout.on('data', add); child.stderr.on('data', add);
    child.on('close', code => Object.assign(collectRun, { running: false, finishedAt: nowIso(), exitCode: code }));
    return send(res, 202, { started: true });
  }
  if (p === '/api/collect' && req.method === 'GET') return send(res, 200, collectRun);

  if (p === '/api/export') {
    const f = filters(q);
    const wb = await buildWorkbook(db, f.sql, f.args);
    const buf = Buffer.from(await wb.xlsx.writeBuffer());
    res.writeHead(200, {
      'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'content-disposition': `attachment; filename="Amreteck Job Bank ${nowIso().slice(0, 10)}.xlsx"`,
    });
    return res.end(buf);
  }

  return send(res, 404, { error: 'Not found' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    // Only accept requests addressed to this machine (blocks DNS-rebinding from other web pages).
    const host = String(req.headers.host || '').replace(/:\d+$/, '');
    if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) return send(res, 403, { error: 'Forbidden' });
    if (req.method !== 'GET' && req.headers.origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.origin)) {
      return send(res, 403, { error: 'Forbidden' });
    }
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const file = STATIC[url.pathname];
    if (!file) return send(res, 404, 'Not found', 'text/plain');
    return send(res, 200, await readFile(path.join(PUBLIC, file)), TYPES[path.extname(file)]);
  } catch (e) {
    return send(res, 500, { error: e.message });
  }
});

const { host, port } = cfg.server;
server.listen(port, host, () => console.log(`Amreteck Job Bank running at http://localhost:${port}`));
