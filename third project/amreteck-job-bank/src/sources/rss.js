// Generic RSS 2.0 / Atom job feeds listed in config.sources.rss.feeds:
// { "name": "My feed", "url": "https://...", "company": "optional", "country": "optional", "trusted": false }
import { XMLParser } from 'fast-xml-parser';
import { fetchText, sleep, isoDate } from '../http.js';

const asArray = x => (x == null ? [] : Array.isArray(x) ? x : [x]);
const text = x => (x == null ? '' : typeof x === 'object' ? String(x['#text'] ?? '') : String(x));

export async function fetchJobs(cfg, log) {
  const out = [];
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });
  for (const feed of cfg.sources.rss.feeds.filter(f => f.enabled !== false)) {
    try {
      await sleep(cfg.requestDelayMs);
      const xml = parser.parse(await fetchText(feed.url));
      const rssItems = asArray(xml.rss?.channel?.item);
      const items = rssItems.length ? rssItems : asArray(xml.feed?.entry);
      for (const it of items) {
        const link = typeof it.link === 'object' ? (asArray(it.link)[0]?.href || '') : text(it.link);
        out.push({
          source: `rss:${feed.name}`,
          source_job_id: text(it.guid) || text(it.id) || link,
          title: text(it.title),
          company: feed.company || text(it['job:company']) || text(it.author?.name) || null,
          location: text(it['job:location']) || text(it.location) || null,
          country: feed.country,
          description: text(it.description) || text(it.summary) || text(it.content),
          url: link,
          posted_date: isoDate(text(it.pubDate) || text(it.published) || text(it.updated)),
          industryTrusted: !!feed.trusted,
        });
      }
      log(`  rss ${feed.name}: ${items.length} items`);
    } catch (e) {
      log(`  rss ${feed.name}: ERROR ${e.message}`);
      out.errors = [...(out.errors || []), `${feed.name}: ${e.message}`];
    }
  }
  return out;
}
