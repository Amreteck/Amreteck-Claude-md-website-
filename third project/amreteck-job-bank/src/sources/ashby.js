// Ashby public job boards: https://api.ashbyhq.com/posting-api/job-board/{board}
// Board name = the word after jobs.ashbyhq.com/ in a company's careers link.
import { fetchJson, sleep, isoDate } from '../http.js';
import { countryFromIso, countryFromLocation } from '../classify.js';

export async function fetchJobs(cfg, log) {
  const out = [];
  for (const co of cfg.sources.ashby.companies) {
    try {
      await sleep(cfg.requestDelayMs);
      const data = await fetchJson(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(co.board)}`);
      const jobs = (data.jobs || []).filter(j => j.isListed !== false);
      for (const j of jobs) {
        const addr = j.address?.postalAddress || {};
        out.push({
          source: `ashby:${co.name}`,
          source_job_id: j.id,
          title: j.title,
          company: co.name,
          location: j.location || [addr.addressLocality, addr.addressRegion, addr.addressCountry].filter(Boolean).join(', '),
          country: countryFromIso(addr.addressCountry) || countryFromLocation(addr.addressCountry) || undefined,
          employment_type: j.employmentType,
          remoteHint: j.isRemote ? 'remote' : (j.workplaceType || ''),
          url: j.jobUrl,
          description: j.descriptionPlain,
          posted_date: isoDate(j.publishedAt),
          industryTrusted: co.trusted !== false,
        });
      }
      log(`  ashby ${co.name}: ${jobs.length} postings`);
    } catch (e) {
      log(`  ashby ${co.name}: ERROR ${e.message}`);
      out.errors = [...(out.errors || []), `${co.name}: ${e.message}`];
    }
  }
  return out;
}
