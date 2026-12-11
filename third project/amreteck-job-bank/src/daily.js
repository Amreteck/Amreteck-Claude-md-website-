// The daily run used by the scheduled task: collect new jobs, write the website listings,
// then push them to the live websites.
// Run: npm run daily
import { mkdirSync, appendFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, loadConfig } from './config.js';
import { collect } from './collect.js';
import { publishSite } from './publish-site.js';
import { deploySite } from './deploy-site.js';

const logDir = path.join(ROOT, 'logs');
mkdirSync(logDir, { recursive: true });
const logFile = path.join(logDir, `collect-${new Date().toISOString().slice(0, 10)}.log`);
const log = msg => { const line = `[${new Date().toLocaleTimeString()}] ${msg}`; console.log(line); appendFileSync(logFile, line + '\n'); };

try {
  await collect();
  const cfg = loadConfig();
  if (cfg.publish?.autoDeploy === false) {
    log('Website update skipped ("autoDeploy" is false in config.json).');
  } else {
    log('=== Updating the websites ===');
    publishSite(cfg, log);
    const pushed = deploySite(cfg, log);
    log(`=== Websites done: ${pushed} site(s) updated ===`);
  }
} catch (e) {
  log(`ERROR ${e.stack || e.message}`);
  process.exitCode = 1;
}
