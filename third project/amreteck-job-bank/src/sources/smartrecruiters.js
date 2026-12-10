// SmartRecruiters public postings: https://api.smartrecruiters.com/v1/companies/{id}/postings
import { fetchJson, sleep, isoDate } from '../http.js';
import { countryFromIso } from '../classify.js';

export async function fetchJobs(cfg, log) {
  const out = [];
  for (const co of cfg.sources.smartrecruiters.companies) {
    try {
      let offset = 0, total = 0, count = 0;
      do {
        await sleep(cfg.requestDelayMs);
        const data = await fetchJson(`https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(co.id)}/postings?limit=100&offset=${offset}`);
        total = data.totalFound || 0;
        for (const j of data.content || []) {
          count++;
          const l = j.location || {};
          out.push({
            source: `smartrecruiters:${co.name}`,
            source_job_id: j.id,
            title: j.name,
            company: j.company?.name || co.name,
            location: [l.city, l.region].filter(Boolean).join(', '),
            country: countryFromIso(l.country),
            remoteHint: l.remote ? 'remote' : '',
            employment_type: j.typeOfEmployment?.label,
            url: `https://jobs.smartrecruiters.com/${encodeURIComponent(co.id)}/${j.id}`,
            posted_date: isoDate(j.releasedDate),
            industryTrusted: co.trusted !== false,
          });
        }
        offset += 100;
      } while (offset < total && offset < 1000);
      log(`  smartrecruiters ${co.name}: ${count} postings`);
    } catch (e) {
      log(`  smartrecruiters ${co.name}: ERROR ${e.message}`);
      out.errors = [...(out.errors || []), `${co.name}: ${e.message}`];
    }
  }
  return out;
}
