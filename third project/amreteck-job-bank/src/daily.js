// The daily run used by the scheduled task: collect new jobs, then update the live websites if the
// job list changed (see update-websites.js).
// Run: npm run daily
import { collect } from './collect.js';
import { updateWebsites, fileLog } from './update-websites.js';

const log = fileLog();

try {
  await collect();
  updateWebsites(undefined, log);
} catch (e) {
  log(`ERROR ${e.stack || e.message}`);
  process.exitCode = 1;
}
