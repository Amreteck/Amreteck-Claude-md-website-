// Greenhouse public job boards: https://boards-api.greenhouse.io/v1/boards/{token}/jobs
import { fetchJson, sleep, isoDate } from '../http.js';

export async function fetchJobs(cfg, log) {
  const out = [];
  for (const co of cfg.sources.greenhouse.companies) {
    try {
      await sleep(cfg.requestDelayMs);
      const data = await fetchJson(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(co.token)}/jobs`);
      for (const j of data.jobs || []) {
        out.push({
          source: `greenhouse:${co.name}`,
          source_job_id: j.id,
          title: j.title,
          company: j.company_name || co.name,
          location: j.location?.name,
          url: j.absolute_url,
          posted_date: isoDate(j.first_published || j.updated_at),
          industryTrusted: co.trusted !== false,
        });
      }
      log(`  greenhouse ${co.name}: ${(data.jobs || []).length} postings`);
    } catch (e) {
      log(`  greenhouse ${co.name}: ERROR ${e.message}`);
      out.errors = [...(out.errors || []), `${co.name}: ${e.message}`];
    }
  }
  return out;
}
