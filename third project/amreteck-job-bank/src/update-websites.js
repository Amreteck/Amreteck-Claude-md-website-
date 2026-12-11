// Updates the live websites when the job list has changed: writes job-bank-data.js (publish-site.js) and, if any
// file changed, pushes it to the website repositories (deploy-site.js). Nothing is pushed when nothing changed.
// Called after every collection (the 7 AM daily run, npm run collect, the page's "Refresh now" button) and,
// a short while after the last change, when a job is added, removed or re-categorised on the Job Bank page.
// Run on its own: npm run update-websites
// Set publish.autoDeploy to false in config.json to stop all automatic website updates.
import { mkdirSync, appendFileSync, openSync, closeSync, unlinkSync, statSync } from 'node:fs';
import path from 'node:path';
import { ROOT, loadConfig } from './config.js';
import { publishSite } from './publish-site.js';
import { deploySite } from './deploy-site.js';

const LOCK = path.join(ROOT, 'site-repos', '.update.lock');
const STALE_MS = 15 * 60 * 1000;   // a lock older than this is left over from a crashed run
const WAIT_MS = 10 * 60 * 1000;    // how long to wait for another update to finish
const pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function fileLog() {
  const logDir = path.join(ROOT, 'logs');
  mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, `collect-${new Date().toISOString().slice(0, 10)}.log`);
  return msg => { const line = `[${new Date().toLocaleTimeString()}] ${msg}`; console.log(line); appendFileSync(logFile, line + '\n'); };
}

function takeLock(log) {
  mkdirSync(path.dirname(LOCK), { recursive: true });
  const until = Date.now() + WAIT_MS;
  for (;;) {
    try { closeSync(openSync(LOCK, 'wx')); return true; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    try { if (Date.now() - statSync(LOCK).mtimeMs > STALE_MS) { unlinkSync(LOCK); continue; } } catch { continue; }
    if (Date.now() > until) { log('Website update skipped: another update is still running.'); return false; }
    pause(2000);
  }
}

// Returns the number of websites pushed.
export function updateWebsites(cfg = loadConfig(), log = fileLog()) {
  if (cfg.publish?.autoDeploy === false) { log('Website update skipped ("autoDeploy" is false in config.json).'); return 0; }
  if (!takeLock(log)) return 0;
  try {
    log('=== Updating the websites ===');
    publishSite(cfg, log);
    const pushed = deploySite(cfg, log);
    log(`=== Websites done: ${pushed} site(s) updated ===`);
    return pushed;
  } finally {
    try { unlinkSync(LOCK); } catch {}
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'src', 'update-websites.js')) {
  try { updateWebsites(); } catch (e) { console.error(e); process.exitCode = 1; }
}
