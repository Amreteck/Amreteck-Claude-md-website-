// Small fetch helper: polite User-Agent, timeout, one retry on 429/5xx.
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AmreteckJobBank/1.0';

export async function fetchJson(url, opts = {}, { retries = 1, backoffMs = 20000 } = {}) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      ...opts,
      headers: { 'user-agent': UA, accept: 'application/json', ...(opts.headers || {}) },
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok) return res.json();
    if ((res.status === 429 || res.status >= 500) && attempt < retries) { await sleep(backoffMs); continue; }
    throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
  }
}

export async function fetchText(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { 'user-agent': UA, ...(opts.headers || {}) }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
  return res.text();
}

export const isoDate = d => {
  const x = d instanceof Date ? d : new Date(d);
  return Number.isNaN(x.getTime()) ? null : x.toISOString().slice(0, 10);
};
