// Pushes the published listings (job-bank-data.js) to the GitHub repositories behind the live websites.
// GitHub Pages then rebuilds the sites within a few minutes. Only the listings file changes: page
// designs and text are still updated by hand.
// Run: npm run deploy-site   (after npm run publish-site; the daily run does both)
//
// Each website repository is kept in site-repos/ (not committed). It is a partial checkout that
// downloads only the listings files, so the large videos on the sites are never fetched.
import { existsSync, mkdirSync, readFileSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { ROOT, loadConfig } from './config.js';

const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const jobCount = file => {
  if (!existsSync(file)) return 0;
  const m = readFileSync(file, 'utf8').match(/window\.AMRETECK_JOB_BANK = (.*);\s*$/s);
  try { return m ? JSON.parse(m[1]).jobs.length : 0; } catch { return 0; }
};

export function deploySite(cfg = loadConfig(), log = console.log) {
  const repos = (cfg.publish && cfg.publish.liveRepos) || [];
  const minShare = cfg.publish?.minShareOfLiveJobs ?? 0.5;
  const base = path.join(ROOT, 'site-repos');
  mkdirSync(base, { recursive: true });
  let pushed = 0;
  for (const repo of repos) {
    if (repo.enabled === false) continue;
    const dir = path.join(base, repo.name);
    const branch = repo.branch || 'main';
    const files = Object.entries(repo.files || {});
    try {
      if (!existsSync(path.join(dir, '.git'))) {
        log(`  ${repo.name}: setting up a copy of ${repo.url}`);
        git(['clone', '--filter=blob:none', '--no-checkout', '--branch', branch, repo.url, dir]);
        git(['sparse-checkout', 'set', '--no-cone', ...files.map(([to]) => '/' + to)], dir);
        git(['checkout', branch], dir);
      }
      git(['fetch', '--quiet', 'origin', branch], dir);
      git(['reset', '--quiet', '--hard', `origin/${branch}`], dir);

      // Safety check: never replace the live listings with a much shorter list (for example after a failed run).
      const [firstTo, firstFrom] = files[0];
      const live = jobCount(path.join(dir, firstTo));
      const next = jobCount(path.resolve(ROOT, firstFrom));
      if (!next || (live && next < live * minShare)) {
        log(`  ${repo.name}: NOT updated - the new list has ${next} jobs and the live site has ${live}. Check the collection log.`);
        continue;
      }
      for (const [to, from] of files) copyFileSync(path.resolve(ROOT, from), path.join(dir, to));
      git(['add', '--', ...files.map(([to]) => to)], dir);
      if (!git(['diff', '--cached', '--name-only'], dir)) { log(`  ${repo.name}: already up to date`); continue; }
      git(['commit', '--quiet', '-m', `Update the Amreteck Job Bank listings (${next} jobs)`], dir);
      git(['push', '--quiet', 'origin', `HEAD:${branch}`], dir);
      log(`  ${repo.name}: pushed ${next} jobs (was ${live})`);
      pushed++;
    } catch (e) {
      log(`  ${repo.name}: ERROR ${String(e.stderr || e.message).trim().split('\n').pop()}`);
    }
  }
  return pushed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(ROOT, 'src', 'deploy-site.js')) deploySite();
