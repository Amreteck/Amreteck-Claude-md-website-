// Adzuna job search API (free key): https://developer.adzuna.com
// Covers US, Canada, UK and most of Western Europe, Australia and NZ.
import { fetchJson, sleep, isoDate } from '../http.js';
import { countryFromIso } from '../classify.js';

export async function fetchJobs(cfg, log) {
  const a = cfg.sources.adzuna;
  if (!a.appId || !a.appKey) { log('  adzuna: skipped (add appId/appKey to config.local.json)'); return []; }
  const out = [];
  for (const cc of a.countries) {
    let n = 0;
    try {
      for (const term of a.terms) {
        for (let page = 1; page <= (a.pages || 1); page++) {
          await sleep(Math.max(cfg.requestDelayMs, 2500));
          const qs = new URLSearchParams({
            app_id: a.appId, app_key: a.appKey, what: term, results_per_page: '50',
            max_days_old: String(a.maxDaysOld || 14), sort_by: 'date',
          });
          const data = await fetchJson(`https://api.adzuna.com/v1/api/jobs/${cc}/search/${page}?${qs}`);
          for (const j of data.results || []) {
            n++;
            out.push({
              source: 'adzuna',
              source_job_id: j.id,
              title: String(j.title || '').replace(/<\/?strong>/g, ''),
              company: j.company?.display_name,
              location: j.location?.display_name,
              country: countryFromIso(cc),
              description: j.description,
              url: j.redirect_url,
              salary_text: j.salary_min ? `${Math.round(j.salary_min)}-${Math.round(j.salary_max || j.salary_min)} (${cc.toUpperCase()})` : null,
              employment_type: [j.contract_time, j.contract_type].filter(Boolean).join(', ') || null,
              posted_date: isoDate(j.created),
            });
          }
          if ((data.results || []).length < 50) break;
        }
      }
      log(`  adzuna ${cc}: ${n} postings`);
    } catch (e) {
      log(`  adzuna ${cc}: ERROR ${e.message}`);
      out.errors = [...(out.errors || []), `${cc}: ${e.message}`];
    }
  }
  return out;
}
