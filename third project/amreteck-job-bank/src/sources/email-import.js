// Imports job-alert emails (LinkedIn, Indeed, Glassdoor, Bayt, ...) saved as .eml files in the inbox folder.
// Processed files are moved to inbox/processed so they are read only once.
import { readdirSync, readFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../config.js';
import { stripHtml } from '../classify.js';
import { isoDate } from '../http.js';

// ---- minimal MIME parsing -------------------------------------------------------------
function decodeQP(s) {
  const bytes = [];
  const str = s.replace(/=\r?\n/g, '');
  for (let i = 0; i < str.length; i++) {
    if (str[i] === '=' && /^[0-9A-F]{2}$/i.test(str.slice(i + 1, i + 3))) { bytes.push(parseInt(str.slice(i + 1, i + 3), 16)); i += 2; }
    else bytes.push(...Buffer.from(str[i], 'utf8'));
  }
  return Buffer.from(bytes).toString('utf8');
}

function splitHeaders(raw) {
  const idx = raw.search(/\r?\n\r?\n/);
  const head = idx === -1 ? raw : raw.slice(0, idx);
  const body = idx === -1 ? '' : raw.slice(idx).replace(/^\r?\n\r?\n/, '');
  const headers = {};
  for (const line of head.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) {
    const m = line.match(/^([\w-]+):\s*(.*)$/);
    if (m) headers[m[1].toLowerCase()] = m[2];
  }
  return { headers, body };
}

function decodeBody(headers, body) {
  const enc = (headers['content-transfer-encoding'] || '').toLowerCase();
  if (enc === 'base64') return Buffer.from(body.replace(/\s+/g, ''), 'base64').toString('utf8');
  if (enc === 'quoted-printable') return decodeQP(body);
  return body;
}

// Returns { subject, from, date, text, html }
export function parseEml(raw) {
  const { headers, body } = splitHeaders(raw);
  const out = { subject: headers.subject || '', from: headers.from || '', date: headers.date || '', text: '', html: '' };
  const walk = (hdrs, content) => {
    const ct = hdrs['content-type'] || 'text/plain';
    const boundary = ct.match(/boundary="?([^";]+)"?/i);
    if (/^multipart\//i.test(ct) && boundary) {
      for (const part of content.split(`--${boundary[1]}`).slice(1)) {
        if (part.startsWith('--')) break;
        const p = splitHeaders(part.replace(/^\r?\n/, ''));
        walk(p.headers, p.body);
      }
    } else if (/text\/html/i.test(ct)) out.html += decodeBody(hdrs, content);
    else if (/text\/plain/i.test(ct)) out.text += decodeBody(hdrs, content);
  };
  walk(headers, body);
  return out;
}

// ---- job extraction ---------------------------------------------------------------------
const PATTERNS = [
  { site: 'linkedin', re: /https?:\/\/(?:[a-z]+\.)?linkedin\.com\/(?:comm\/)?jobs\/view\/(?:[^/\s"'<>?]*-)?(\d{6,})/i,
    url: id => `https://www.linkedin.com/jobs/view/${id}/` },
  { site: 'indeed', re: /https?:\/\/(?:[a-z]+\.)?indeed\.[a-z.]+\/[^\s"'<>]*?[?&]jk=([0-9a-f]{8,})/i,
    url: id => `https://www.indeed.com/viewjob?jk=${id}` },
  { site: 'glassdoor', re: /https?:\/\/(?:[a-z]+\.)?glassdoor\.[a-z.]+\/[^\s"'<>]*?(?:jobListingId|jl)=(\d{6,})/i,
    url: id => `https://www.glassdoor.com/job-listing/index.htm?jl=${id}` },
  { site: 'bayt', re: /https?:\/\/(?:[a-z]+\.)?bayt\.com\/[^\s"'<>]*?jobs\/[^\s"'<>]*?-(\d{6,})\/?/i,
    url: id => `https://www.bayt.com/en/job/${id}/` },
  { site: 'bdjobs', country: 'Bangladesh', re: /https?:\/\/(?:[a-z]+\.)?bdjobs\.com\/[^\s"'<>]*?(?:[?&]id=|details\/)(\d{5,})/i,
    url: id => `https://jobs.bdjobs.com/jobdetails.asp?id=${id}` },
  { site: 'naukri', country: 'India', re: /https?:\/\/(?:[a-z]+\.)?naukri\.com\/job-listings-[^\s"'<>?]*?-(\d{9,})/i,
    url: (id, link) => link.split('?')[0] },
  { site: 'seek', country: 'Australia', re: /https?:\/\/(?:[a-z]+\.)?seek\.com\.au\/job\/(\d{6,})/i,
    url: id => `https://www.seek.com.au/job/${id}` },
];

const NOISE = /^(view job|apply|apply now|easy apply|see more jobs|see all jobs|promoted|actively recruiting|be an early applicant|new|\d+ (applicants?|connections?)|.*school alumni.*|.*connection works here.*|unsubscribe|.*job alert.*|jobs similar to.*)$/i;

function guessSite(from) {
  for (const p of PATTERNS) if (from.toLowerCase().includes(p.site)) return p.site;
  return null;
}

// From an HTML alert: each job link's text is the title; the next text lines are company and location.
function jobsFromHtml(html) {
  const jobs = new Map();
  const anchor = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = anchor.exec(html))) {
    const href = m[1].replace(/&amp;/g, '&');
    for (const p of PATTERNS) {
      const mm = href.match(p.re), id = mm?.[1];
      if (!id) continue;
      const key = `${p.site}:${id}`;
      const title = stripHtml(m[2]);
      const job = jobs.get(key) || { site: p.site, id, url: p.url(id, mm[0]), country: p.country, title: '', company: '', location: '' };
      if (!job.title && title && !NOISE.test(title) && title.length < 140) {
        job.title = title;
        const after = html.slice(anchor.lastIndex, anchor.lastIndex + 1500)
          .replace(/<\/(p|div|td|tr|li|span|br|h\d)>|<br\s*\/?>/gi, '\n');
        const lines = stripHtml(after.replace(/\n/g, ' \u0001 ')).split('\u0001').map(s => s.trim())
          .filter(s => s && !NOISE.test(s) && s.length < 120);
        const parts = lines[0]?.includes(' · ') ? lines[0].split(' · ') : lines;
        job.company = parts[0] || '';
        job.location = parts[1] || '';
      }
      jobs.set(key, job);
    }
  }
  return [...jobs.values()].filter(j => j.title);
}

// From a plain-text alert: lines before each job link are title / company / location.
function jobsFromText(text) {
  const jobs = new Map();
  const lines = text.split(/\r?\n/).map(s => s.trim());
  lines.forEach((line, i) => {
    for (const p of PATTERNS) {
      const mm = line.match(p.re), id = mm?.[1];
      if (!id || jobs.has(`${p.site}:${id}`)) continue;
      const prev = [];
      for (let k = i - 1; k >= 0 && prev.length < 3; k--) {
        const l = lines[k].replace(/^view job:?\s*/i, '');
        if (!l) { if (prev.length) break; continue; }
        if (NOISE.test(l) || /https?:\/\//.test(l) || /^-{3,}$/.test(l)) { if (prev.length) break; continue; }
        prev.unshift(l);
      }
      if (!prev.length) continue;
      let [title, company = '', location = ''] = prev;
      if (prev.length === 2 && / [-·] /.test(company)) [company, location] = company.split(/ [-·] /);
      jobs.set(`${p.site}:${id}`, { site: p.site, id, url: p.url(id, mm[0]), country: p.country, title, company, location });
    }
  });
  return [...jobs.values()];
}

export function jobsFromEml(raw) {
  const mail = parseEml(raw);
  let found = mail.text ? jobsFromText(mail.text) : [];
  if (!found.length && mail.html) found = jobsFromHtml(mail.html);
  return { mail, jobs: found, site: guessSite(mail.from) };
}

export async function fetchJobs(cfg, log) {
  const dir = path.join(ROOT, cfg.sources.email.inboxDir || 'inbox');
  const done = path.join(dir, 'processed');
  if (!existsSync(dir)) return [];
  mkdirSync(done, { recursive: true });
  const out = [];
  for (const f of readdirSync(dir).filter(n => /\.eml$/i.test(n))) {
    try {
      const { mail, jobs } = jobsFromEml(readFileSync(path.join(dir, f), 'utf8'));
      for (const j of jobs) {
        out.push({
          source: `${j.site}-email`,
          source_job_id: j.id,
          title: j.title,
          company: j.company || null,
          location: j.location || null,
          url: j.url,
          defaultCountry: j.country,
          posted_date: isoDate(mail.date) || isoDate(new Date()),
          industryTrusted: true,      // the user set these alerts up for their own search
          keepUncategorized: true,
        });
      }
      renameSync(path.join(dir, f), path.join(done, f));
      log(`  email ${f}: ${jobs.length} jobs`);
    } catch (e) {
      log(`  email ${f}: ERROR ${e.message}`);
      out.errors = [...(out.errors || []), `${f}: ${e.message}`];
    }
  }
  if (!out.length) log('  email: no new .eml files in inbox');
  return out;
}
