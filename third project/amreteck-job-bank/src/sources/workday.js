// Company career sites hosted on Workday (the same public search the careers page itself uses).
import { fetchJson, sleep, isoDate } from '../http.js';

function postedDate(text) {
  const t = String(text || '').toLowerCase();
  const d = new Date();
  if (t.includes('today')) return isoDate(d);
  if (t.includes('yesterday')) return isoDate(new Date(d - 86400000));
  const m = t.match(/(\d+)\+?\s*days?/);
  return m ? isoDate(new Date(d - Number(m[1]) * 86400000)) : null;
}

// Workday shows "Country - State - City"; reorder to "City, State, Country" for readability.
function prettyLocation(s) {
  if (!s) return s;
  const parts = s.split(/\s+-\s+/);
  return parts.length > 1 ? parts.reverse().join(', ') : s;
}

export async function fetchJobs(cfg, log) {
  const src = cfg.sources.workday;
  const out = [];
  for (const co of src.companies.filter(c => c.enabled !== false)) {
    const seen = new Set();
    const url = `https://${co.host}/wday/cxs/${co.tenant}/${co.site}/jobs`;
    try {
      for (const term of cfg.searchTerms) {
        for (let page = 0; page < (src.maxPagesPerTerm || 3); page++) {
          await sleep(src.delayMs || 4000);
          // No retry: if the site asks us to slow down (HTTP 429), skip this company until the next run.
          const data = await fetchJson(url, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ appliedFacets: {}, limit: 20, offset: page * 20, searchText: term }),
          }, { retries: 0 });
          const posts = data.jobPostings || [];
          for (const p of posts) {
            const id = (p.bulletFields && p.bulletFields[0]) || p.externalPath;
            if (seen.has(id)) continue;
            seen.add(id);
            out.push({
              source: `workday:${co.name}`,
              source_job_id: id,
              title: p.title,
              company: co.name,
              location: /^\d+ Locations$/i.test(p.locationsText || '') ? `${p.locationsText} (see posting)` : prettyLocation(p.locationsText),
              url: `https://${co.host}/en-US/${co.site}${p.externalPath}`,
              posted_date: postedDate(p.postedOn),
              industryTrusted: true,
            });
          }
          if (posts.length < 20 || (page + 1) * 20 >= (data.total || 0)) break;
        }
      }
      log(`  workday ${co.name}: ${seen.size} postings`);
    } catch (e) {
      log(`  workday ${co.name}: ERROR ${e.message}${/429/.test(e.message) ? ' (site asked to slow down; skipped until next run)' : ''} - kept ${seen.size} postings`);
      out.errors = [...(out.errors || []), `${co.name}: ${e.message}`];
    }
  }
  return out;
}
