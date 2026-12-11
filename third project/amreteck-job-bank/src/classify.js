// Decides whether a raw posting belongs in the Job Bank, and fills category, country, region,
// seniority and remote fields.

const REGION_BY_COUNTRY = {};
function addRegion(region, list) { for (const c of list) REGION_BY_COUNTRY[c] = region; }
addRegion('USA', ['United States', 'Puerto Rico']);
addRegion('Canada', ['Canada']);
addRegion('Europe', ['United Kingdom', 'Ireland', 'Germany', 'France', 'Netherlands', 'Belgium', 'Luxembourg',
  'Switzerland', 'Austria', 'Italy', 'Spain', 'Portugal', 'Denmark', 'Sweden', 'Norway', 'Finland', 'Iceland',
  'Poland', 'Czech Republic', 'Slovakia', 'Hungary', 'Slovenia', 'Croatia', 'Serbia', 'Romania', 'Bulgaria',
  'Greece', 'Malta', 'Cyprus', 'Estonia', 'Latvia', 'Lithuania', 'Bosnia and Herzegovina', 'North Macedonia',
  'Albania', 'Montenegro', 'Ukraine']);
addRegion('Australia & NZ', ['Australia', 'New Zealand']);
addRegion('Middle East', ['Saudi Arabia', 'United Arab Emirates', 'Qatar', 'Kuwait', 'Bahrain', 'Oman', 'Jordan',
  'Egypt', 'Lebanon', 'Israel', 'Turkey', 'Iraq']);
addRegion('Bangladesh', ['Bangladesh']);
addRegion('India', ['India']);

// alias (lower case) -> canonical country
const COUNTRY_ALIASES = {
  'united states of america': 'United States', 'united states': 'United States', 'usa': 'United States',
  'u.s.': 'United States', 'us': 'United States', 'america': 'United States',
  'uk': 'United Kingdom', 'u.k.': 'United Kingdom', 'great britain': 'United Kingdom', 'england': 'United Kingdom',
  'scotland': 'United Kingdom', 'wales': 'United Kingdom', 'northern ireland': 'United Kingdom', 'gb': 'United Kingdom',
  'deutschland': 'Germany', 'czechia': 'Czech Republic', 'the netherlands': 'Netherlands', 'holland': 'Netherlands',
  'schweiz': 'Switzerland', 'suisse': 'Switzerland', 'österreich': 'Austria', 'españa': 'Spain', 'italia': 'Italy',
  'uae': 'United Arab Emirates', 'u.a.e.': 'United Arab Emirates', 'ksa': 'Saudi Arabia', 'kingdom of saudi arabia': 'Saudi Arabia',
  'türkiye': 'Turkey', 'bharat': 'India', 'jpn': 'Japan', 'chn': 'China', 'ind': 'India', 'aus': 'Australia', 'bgd': 'Bangladesh', 'usa pr': 'Puerto Rico', 'turkiye': 'Turkey', 'korea, republic of': 'South Korea',
};
const OTHER_COUNTRIES = ['China', 'Japan', 'Singapore', 'Malaysia', 'Philippines', 'Indonesia', 'Thailand',
  'Vietnam', 'South Korea', 'Taiwan', 'Hong Kong', 'Pakistan', 'Sri Lanka', 'Brazil', 'Mexico', 'Argentina',
  'Colombia', 'Chile', 'Peru', 'Costa Rica', 'Puerto Rico', 'Dominican Republic', 'South Africa', 'Nigeria', 'Kenya',
  'Morocco', 'Tunisia', 'Algeria', 'Russia'];
for (const c of [...Object.keys(REGION_BY_COUNTRY), ...OTHER_COUNTRIES]) COUNTRY_ALIASES[c.toLowerCase()] = c;

const US_STATES = {
  AL: 'alabama', AK: 'alaska', AZ: 'arizona', AR: 'arkansas', CA: 'california', CO: 'colorado', CT: 'connecticut',
  DE: 'delaware', FL: 'florida', GA: 'georgia', HI: 'hawaii', ID: 'idaho', IL: 'illinois', IN: 'indiana', IA: 'iowa',
  KS: 'kansas', KY: 'kentucky', LA: 'louisiana', ME: 'maine', MD: 'maryland', MA: 'massachusetts', MI: 'michigan',
  MN: 'minnesota', MS: 'mississippi', MO: 'missouri', MT: 'montana', NE: 'nebraska', NV: 'nevada', NH: 'new hampshire',
  NJ: 'new jersey', NM: 'new mexico', NY: 'new york', NC: 'north carolina', ND: 'north dakota', OH: 'ohio',
  OK: 'oklahoma', OR: 'oregon', PA: 'pennsylvania', RI: 'rhode island', SC: 'south carolina', SD: 'south dakota',
  TN: 'tennessee', TX: 'texas', UT: 'utah', VT: 'vermont', VA: 'virginia', WA: 'washington', WV: 'west virginia',
  WI: 'wisconsin', WY: 'wyoming', DC: 'district of columbia',
};
const CA_PROVINCES = {
  ON: 'ontario', QC: 'quebec', BC: 'british columbia', AB: 'alberta', MB: 'manitoba', SK: 'saskatchewan',
  NS: 'nova scotia', NB: 'new brunswick', NL: 'newfoundland', PE: 'prince edward island',
};
const CITY_HINTS = {
  'bengaluru': 'India', 'bangalore': 'India', 'hyderabad': 'India', 'mumbai': 'India', 'pune': 'India', 'chennai': 'India',
  'ahmedabad': 'India', 'vadodara': 'India', 'gurugram': 'India', 'gurgaon': 'India', 'noida': 'India', 'new delhi': 'India',
  'goa': 'India', 'visakhapatnam': 'India', 'vizag': 'India', 'kolkata': 'India', 'navi mumbai': 'India', 'thane': 'India',
  'baddi': 'India', 'sikkim': 'India', 'aurangabad': 'India', 'nashik': 'India', 'indore': 'India', 'sanand': 'India',
  'savar': 'Bangladesh', 'narayanganj': 'Bangladesh', 'tongi': 'Bangladesh', 'mirpur': 'Bangladesh', 'sylhet': 'Bangladesh', 'khulna': 'Bangladesh',
  'port melbourne': 'Australia', 'port melboune': 'Australia', 'canberra': 'Australia', 'hobart': 'Australia', 'gold coast': 'Australia', 'parkville': 'Australia', 'broadmeadows': 'Australia',
  'macquarie park': 'Australia', 'north ryde': 'Australia', 'bella vista': 'Australia', 'new south wales': 'Australia',
  'victoria, australia': 'Australia', 'queensland': 'Australia', 'western australia': 'Australia', 'south australia': 'Australia',
  'humacao': 'Puerto Rico', 'anasco': 'Puerto Rico', 'añasco': 'Puerto Rico', 'san juan, pr': 'Puerto Rico',
  'dhaka': 'Bangladesh', 'chattogram': 'Bangladesh', 'chittagong': 'Bangladesh', 'gazipur': 'Bangladesh',
  'riyadh': 'Saudi Arabia', 'jeddah': 'Saudi Arabia', 'dammam': 'Saudi Arabia', 'dubai': 'United Arab Emirates',
  'abu dhabi': 'United Arab Emirates', 'sharjah': 'United Arab Emirates', 'doha': 'Qatar', 'kuwait city': 'Kuwait',
  'manama': 'Bahrain', 'muscat': 'Oman', 'amman': 'Jordan', 'cairo': 'Egypt', 'alexandria, egypt': 'Egypt',
  'london': 'United Kingdom', 'dublin': 'Ireland', 'cork': 'Ireland', 'berlin': 'Germany', 'munich': 'Germany',
  'münchen': 'Germany', 'frankfurt': 'Germany', 'hamburg': 'Germany', 'paris': 'France', 'basel': 'Switzerland',
  'zurich': 'Switzerland', 'zürich': 'Switzerland', 'geneva': 'Switzerland', 'amsterdam': 'Netherlands',
  'leiden': 'Netherlands', 'brussels': 'Belgium', 'copenhagen': 'Denmark', 'stockholm': 'Sweden', 'vienna': 'Austria',
  'wien': 'Austria', 'milan': 'Italy', 'madrid': 'Spain', 'barcelona': 'Spain', 'warsaw': 'Poland', 'prague': 'Czech Republic',
  'sydney': 'Australia', 'melbourne': 'Australia', 'brisbane': 'Australia', 'perth': 'Australia', 'adelaide': 'Australia',
  'auckland': 'New Zealand', 'lausanne': 'Switzerland', 'lucerne': 'Switzerland', 'luzern': 'Switzerland',
  'bern': 'Switzerland', 'zug': 'Switzerland', 'st. gallen': 'Switzerland', 'visp': 'Switzerland',
  'biot': 'France', 'lyon': 'France', 'leverkusen': 'Germany', 'darmstadt': 'Germany', 'mainz': 'Germany',
  'biberach': 'Germany', 'ingelheim': 'Germany', 'marburg': 'Germany', 'cologne': 'Germany', 'köln': 'Germany', 'toronto': 'Canada', 'montreal': 'Canada', 'montréal': 'Canada', 'vancouver': 'Canada',
};

export function countryFromLocation(location) {
  if (!location) return null;
  const loc = String(location);
  const lower = loc.toLowerCase();
  // 1. explicit country names or aliases as whole tokens
  const parts = lower.split(/\s*[-,/|·;()]\s*|\s{2,}/).map(s => s.trim()).filter(Boolean);
  for (const p of parts) if (COUNTRY_ALIASES[p]) return COUNTRY_ALIASES[p];
  for (const [alias, country] of Object.entries(COUNTRY_ALIASES)) {
    if (alias.length > 3 && new RegExp(`\\b${alias.replace(/[.]/g, '\\.')}\\b`).test(lower)) return country;
  }
  // 2. US state / Canadian province codes ("Durham, NC") and names
  const codes = loc.match(/\b[A-Z]{2}\b/g) || [];
  for (const c of codes) { if (US_STATES[c]) return 'United States'; if (CA_PROVINCES[c]) return 'Canada'; }
  for (const p of parts) {
    if (Object.values(US_STATES).includes(p)) return 'United States';
    if (Object.values(CA_PROVINCES).includes(p)) return 'Canada';
  }
  // 3. well-known cities
  for (const [city, country] of Object.entries(CITY_HINTS)) if (lower.includes(city)) return country;
  return null;
}

export const regionForCountry = c => (c ? REGION_BY_COUNTRY[c] || 'Other' : 'Unknown');

// Keyword match on word boundaries. Short keywords (<= 4 chars, e.g. "qa", "mes", "csv") must be whole
// words; longer ones may be word prefixes ("microbiolog" matches "microbiology").
const reCache = new Map();
function kwRegex(kw) {
  const k = kw.trim().toLowerCase();
  if (!reCache.has(k)) {
    const esc = k.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    reCache.set(k, new RegExp(`(^|[^\\p{L}\\p{N}])${esc}${k.length <= 4 ? '(?![\\p{L}\\p{N}])' : ''}`, 'u'));
  }
  return reCache.get(k);
}
export const hasKeyword = (text, kw) => kwRegex(kw).test(String(text || '').toLowerCase());
const countKeywords = (text, kws) => kws.filter(k => hasKeyword(text, k)).length;

// trusted = the posting comes from a pharma / med-device company or an alert the user set up,
// so broad words like "engineer" or "quality" are enough. Untrusted general job boards need a specific keyword.
export function categorize(title, cfg, trusted = true) {
  const generic = cfg.genericTitleKeywords || [];
  for (const [cat, kws] of Object.entries(cfg.categories)) {
    if (kws.some(k => (trusted || !generic.includes(k)) && hasKeyword(title, k))) return cat;
  }
  return null;
}

// Always-skipped titles, plus general IT titles unless the job is in the AI category.
export function isExcluded(title, cfg, category) {
  if (cfg.excludeTitleKeywords.some(k => hasKeyword(title, k))) return true;
  return category !== 'AI' && (cfg.techExcludeKeywords || []).some(k => hasKeyword(title, k));
}

// General job boards: the title/company must name the industry, or the description must mention it twice.
export function mentionsIndustry(titleAndCompany, description, cfg) {
  return countKeywords(titleAndCompany, cfg.industryKeywords) >= 1 || countKeywords(description, cfg.industryKeywords) >= 2;
}

export function seniorityOf(title) {
  const t = String(title || '').toLowerCase();
  if (/\b(vp|vice president|head of|director|chief)\b/.test(t)) return 'Director+';
  if (/\b(manager|lead|principal|supervisor)\b/.test(t)) return 'Manager / Lead';
  if (/\b(senior|sr\.?|iii|staff)\b/.test(t)) return 'Senior';
  if (/\b(junior|jr\.?|associate|entry|graduate|trainee|i)\b/.test(t)) return 'Entry / Associate';
  return 'Mid';
}

export function remoteOf(text) {
  const t = String(text || '').toLowerCase();
  if (/\bhybrid\b/.test(t)) return 'hybrid';
  if (/\b(remote|work from home|wfh)\b/.test(t)) return 'remote';
  return 'onsite';
}

const ISO = {
  us: 'United States', ca: 'Canada', gb: 'United Kingdom', uk: 'United Kingdom', ie: 'Ireland', de: 'Germany',
  fr: 'France', nl: 'Netherlands', be: 'Belgium', ch: 'Switzerland', at: 'Austria', it: 'Italy', es: 'Spain',
  pt: 'Portugal', dk: 'Denmark', se: 'Sweden', no: 'Norway', fi: 'Finland', pl: 'Poland', cz: 'Czech Republic',
  hu: 'Hungary', hr: 'Croatia', ro: 'Romania', bg: 'Bulgaria', gr: 'Greece', si: 'Slovenia', sk: 'Slovakia',
  au: 'Australia', nz: 'New Zealand', sa: 'Saudi Arabia', ae: 'United Arab Emirates', qa: 'Qatar', kw: 'Kuwait',
  bh: 'Bahrain', om: 'Oman', jo: 'Jordan', eg: 'Egypt', il: 'Israel', tr: 'Turkey', bd: 'Bangladesh', in: 'India',
  sg: 'Singapore', cn: 'China', jp: 'Japan', br: 'Brazil', mx: 'Mexico', za: 'South Africa',
};
export const countryFromIso = code => (code ? ISO[String(code).toLowerCase()] || null : null);

export const stripHtml = s => String(s || '')
  .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/\s+/g, ' ').trim();

/**
 * raw: { title, company, location, country?, description?, ... , industryTrusted?: boolean }
 * Returns the enriched job, or null when it does not belong in the Job Bank.
 * industryTrusted = the source is a pharma/med-device company, a target company, or an alert the user set up.
 */
export function classify(raw, cfg, targetLookup) {
  if (!raw.title) return null;
  const isTarget = targetLookup ? targetLookup(raw.company) : false;
  const trusted = !!raw.industryTrusted || isTarget;
  let category = categorize(raw.title, cfg, trusted);
  if (isExcluded(raw.title, cfg, category)) return null;
  if (!category) {
    if (!raw.keepUncategorized) return null;
    category = 'Other';
  }
  const desc = stripHtml(raw.description);
  if (!trusted && !mentionsIndustry(`${raw.title} ${raw.company}`, desc, cfg)) return null;

  const country = raw.country || countryFromLocation(raw.location) || raw.defaultCountry || null;
  return {
    ...raw,
    category,
    country,
    region: raw.region || regionForCountry(country),
    seniority: seniorityOf(raw.title),
    remote: raw.remote || remoteOf(`${raw.title} ${raw.location} ${raw.remoteHint || ''}`),
    description_snippet: desc ? desc.slice(0, 400) : null,
    is_target_company: isTarget,
  };
}
