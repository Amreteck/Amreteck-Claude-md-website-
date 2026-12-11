// Lever public postings: https://api.lever.co/v0/postings/{company}?mode=json
import { fetchJson, sleep, isoDate } from '../http.js';

export async function fetchJobs(cfg, log) {
  const out = [];
  for (const co of cfg.sources.lever.companies) {
    try {
      await sleep(cfg.requestDelayMs);
      const data = await fetchJson(`https://api.lever.co/v0/postings/${encodeURIComponent(co.id)}?mode=json`);
      for (const j of data) {
        out.push({
          source: `lever:${co.name}`,
          source_job_id: j.id,
          title: j.text,
          company: co.name,
          location: j.categories?.location,
          employment_type: j.categories?.commitment,
          remoteHint: j.workplaceType,
          url: j.hostedUrl,
          description: j.descriptionPlain,
          posted_date: isoDate(j.createdAt),
          industryTrusted: co.trusted !== false,
        });
      }
      log(`  lever ${co.name}: ${data.length} postings`);
    } catch (e) {
      log(`  lever ${co.name}: ERROR ${e.message}`);
      out.errors = [...(out.errors || []), `${co.name}: ${e.message}`];
    }
  }
  return out;
}
