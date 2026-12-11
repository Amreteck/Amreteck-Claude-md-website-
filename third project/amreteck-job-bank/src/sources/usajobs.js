// USAJOBS (US federal jobs, e.g. FDA) - free key: https://developer.usajobs.gov
import { fetchJson, sleep, isoDate } from '../http.js';

export async function fetchJobs(cfg, log) {
  const u = cfg.sources.usajobs;
  if (!u.apiKey || !u.email) { log('  usajobs: skipped (add apiKey/email to config.local.json)'); return []; }
  const out = [];
  for (const term of u.terms) {
    try {
      await sleep(cfg.requestDelayMs);
      const qs = new URLSearchParams({ Keyword: term, ResultsPerPage: '250', DatePosted: '14' });
      const data = await fetchJson(`https://data.usajobs.gov/api/search?${qs}`, {
        headers: { 'User-Agent': u.email, 'Authorization-Key': u.apiKey },
      });
      const items = data.SearchResult?.SearchResultItems || [];
      for (const it of items) {
        const d = it.MatchedObjectDescriptor || {};
        const pay = d.PositionRemuneration?.[0];
        out.push({
          source: 'usajobs',
          source_job_id: it.MatchedObjectId || d.PositionID,
          title: d.PositionTitle,
          company: [d.OrganizationName, d.DepartmentName].filter(Boolean).join(' - '),
          location: d.PositionLocationDisplay,
          country: 'United States',
          description: d.UserArea?.Details?.JobSummary || d.QualificationSummary,
          url: d.PositionURI,
          salary_text: pay ? `$${pay.MinimumRange}-$${pay.MaximumRange} ${pay.Description || ''}`.trim() : null,
          employment_type: d.PositionSchedule?.[0]?.Name,
          posted_date: isoDate(d.PublicationStartDate),
        });
      }
      log(`  usajobs "${term}": ${items.length} postings`);
    } catch (e) {
      log(`  usajobs "${term}": ERROR ${e.message}`);
      out.errors = [...(out.errors || []), `${term}: ${e.message}`];
    }
  }
  return out;
}
