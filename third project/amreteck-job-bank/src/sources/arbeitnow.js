// Arbeitnow free public job board API (mostly Germany / EU): https://www.arbeitnow.com/api/job-board-api
import { fetchJson, sleep, isoDate } from '../http.js';

export async function fetchJobs(cfg, log) {
  const out = [];
  try {
    for (let page = 1; page <= (cfg.sources.arbeitnow.pages || 3); page++) {
      await sleep(cfg.requestDelayMs);
      const data = await fetchJson(`https://www.arbeitnow.com/api/job-board-api?page=${page}`);
      for (const j of data.data || []) {
        out.push({
          source: 'arbeitnow',
          source_job_id: j.slug,
          title: j.title,
          company: j.company_name,
          location: j.location,
          description: `${(j.tags || []).join(' ')} ${j.description || ''}`,
          url: j.url,
          remoteHint: j.remote ? 'remote' : '',
          employment_type: (j.job_types || []).join(', ') || null,
          posted_date: isoDate(j.created_at * 1000),
          defaultCountry: 'Germany',
        });
      }
      if (!data.links?.next) break;
    }
    log(`  arbeitnow: ${out.length} postings scanned`);
  } catch (e) {
    log(`  arbeitnow: ERROR ${e.message}`);
    out.errors = [e.message];
  }
  return out;
}
