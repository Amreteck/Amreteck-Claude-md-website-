# Amreteck Job Bank

A local database of job postings in **pharmaceuticals and medical devices** for:

| Category | Examples |
|---|---|
| CSV | Computer system validation / CSA, GAMP, Part 11 / Annex 11, IT quality, digital validation |
| CQV | Commissioning & qualification, C&Q, IQ/OQ/PQ, equipment / facility / utilities qualification |
| Validation | Cleaning, process, method and sterilization validation, and other validation roles |
| AI | AI, machine learning, data science, GenAI / LLM roles in pharma and med-device companies |
| Quality / QA | Quality assurance, QMS, CAPA, deviations, batch release, supplier quality |
| QC | Quality control, microbiology, analytical / stability labs |
| Engineering | Process, manufacturing, automation, MES, MSAT, facilities engineers |
| PM | Project / program managers, project engineers, capital projects |

It covers the USA, Canada, Europe, Australia & NZ, the Middle East and Bangladesh, collects new postings every day, and gives you a search page to track what you've applied to.

## Quick start

```powershell
cd amreteck-job-bank
npm install
npm run collect      # collect jobs now (takes ~10 minutes the first time)
npm start            # open http://localhost:4321
```

Collect every morning automatically and update the live websites (Windows Task Scheduler, 7:00 AM, runs `npm run daily`):

```powershell
.\scripts\install-schedule.ps1
```

`.\scripts\install-schedule.ps1 -Time 6:30` changes the time; `-Remove` removes it.

Start the app automatically, with no window, every time you sign in to Windows:

```powershell
.\scripts\install-app-startup.ps1
```

Then http://localhost:4321 is always available while you are signed in. `-Remove` turns this off. The app writes to `logs\server.log`.

## Where the jobs come from

LinkedIn and Indeed do not allow automated collection (accounts get banned), so the Job Bank uses official feeds, plus your own job alerts for LinkedIn / Indeed.

| Source | What it covers | Setup |
|---|---|---|
| **Workday career sites** | Pfizer, BMS, GSK, Medtronic, Baxter, BD, Thermo Fisher, Danaher / Cepheid, Gilead (more listed in `config.json`, switched off until verified) | none |
| **Greenhouse / Lever / SmartRecruiters** | Biotech and pharma companies that post on these job boards | add company ids in `config.json` |
| **Adzuna** | General job search across US, Canada, UK, Ireland, Western Europe, Australia, NZ | free key (below) |
| **USAJOBS** | US federal jobs (FDA, VA, DoD labs) | free key (below) |
| **Arbeitnow** | Germany / EU job board | none |
| **RSS feeds** | Any job feed you add | add feed URLs in `config.json` |
| **Job-alert emails** | LinkedIn, Indeed, Glassdoor, Bayt alerts | save alert emails as `.eml` into `inbox/` |
| **Add job** button | Anything you find yourself (BDJobs, company sites, referrals) | none |

### API keys (free)

Create `config.local.json` next to `config.json` (it is not committed to git):

```json
{
  "sources": {
    "adzuna":  { "appId": "YOUR_ID", "appKey": "YOUR_KEY" },
    "usajobs": { "apiKey": "YOUR_KEY", "email": "the email you registered with" }
  }
}
```

- Adzuna: https://developer.adzuna.com (Register, then copy the App ID and Key)
- USAJOBS: https://developer.usajobs.gov (Request an API key)

Sources without keys are skipped.

### "Add to Job Bank" bookmark button

Save single jobs from LinkedIn, Indeed or any job site with one click:

1. In the app, click **Bookmark button** and drag the gold **+ Add to Job Bank** button onto your browser's bookmarks bar (Ctrl + Shift + B shows the bar).
2. Open a job on LinkedIn or Indeed and click **+ Add to Job Bank**.
3. A small window opens with the title, company, location and link filled in. Check them and click **Save**.

The Job Bank must be running (`npm start`). The button reads only the job page you're viewing, and only when you click it. If the details come up blank because a site changed its layout, type them in before saving.

### LinkedIn and Indeed alerts

1. On LinkedIn / Indeed, create job alerts for searches such as *"validation engineer pharmaceutical"*, *"CQV"*, *"QA specialist GMP"*, for each country you want.
2. When an alert email arrives, save it as an `.eml` file into `amreteck-job-bank/inbox/` (see `inbox/README.txt`).
3. The next collection reads it and adds the jobs with source `linkedin-email` / `indeed-email`.

## Using the app (http://localhost:4321)

- **Search and filters**: category, region, country, status, source, posted date, target companies only, new since your last visit.
- **Status** per job: New, Saved, Applied, Interviewing, Offer, Rejected, Not interested. **Notes** save as you type.
- **Refresh now** runs a collection and shows its log, then updates the websites if the job list changed.
- **Add job** saves a posting you found yourself (paste the LinkedIn / Indeed link).
- **Export to Excel** downloads the jobs matching your current filters, one sheet per category.
- Jobs not seen in any feed for 14 days are marked *closed* (kept, hidden unless you tick "Include closed").
- **target** badge: the company is in one of your `Pharma & MedDevice Targets` spreadsheets (loaded automatically from the parent folder; reload with `npm run seed`).

## Public "Amreteck Job Bank" page on the websites

Both websites (`amreteck/` and `ai-implementation/`) have an **Amreteck Job Bank** tab (`job-bank.html`) that lists the open jobs with search and filters. It shows only public job details (title, company, location, category, posted date and link), never your statuses or notes.

**The websites update themselves whenever the job list changes.** This happens after:

- every collection: the 7:00 AM task (`npm run daily`), `npm run collect`, and the app's **Refresh now** button;
- adding, deleting or re-categorising a job in the app (2 minutes after your last such change, so several edits become one update).

Each update (`npm run update-websites`):

1. rewrites `job-bank-data.js` in both website folders on this computer and in the `/amreteck/` section of the AI Implementation site, but only if the list of published jobs changed (`npm run publish-site` always rewrites),
2. pushes those listing files to the GitHub repositories behind amreteck.com and aiimplementationbyamreteck.com (`npm run deploy-site`). GitHub Pages rebuilds the sites a few minutes later. If nothing changed, nothing is pushed.

To update the websites now, run `npm run update-websites`. To collect without touching the websites, run `npm run collect -- --local`. Status and notes changes are never published, so they don't trigger an update.

Notes:

- Only the listings file is pushed. Changes to page designs or text are still published by hand.
- The push uses the GitHub sign-in already set up on this computer, and only runs when the computer is on (or as soon as it wakes up).
- Safety check: the live listings are not replaced if the new list has less than half as many jobs (`publish.minShareOfLiveJobs`), for example after a run where most sources failed. The log says so when this happens.
- To stop updating the websites automatically, set `publish.autoDeploy` to `false` in `config.json`. Collection keeps running.
- The website repositories are kept in `site-repos/` (not committed). Only the listings files are downloaded there, not the videos.
- Results are in `logs/collect-YYYY-MM-DD.log` and `logs/scheduled.log`.

## Tuning what gets kept

Edit `config.json`:

- `categories`: title keywords for each category. A job goes in the first category that matches, in the order listed. After editing, run `npm run reclassify` (collections also do this automatically).
- `techExcludeKeywords`: general IT titles (software engineer, devops…) skipped unless the title is an AI job.
- `genericTitleKeywords`: broad words (like "engineer", "quality") accepted only from pharma companies, target companies and your own alerts.
- `excludeTitleKeywords`: titles to always skip (sales, software, nursing…).
- `industryKeywords`: for general job boards, the job must mention one of these in its title/company, or twice in its description.
- `searchTerms`: what is searched on Workday career sites.
- `sources.*.companies`: add more companies. Workday: copy `host`, `tenant` and `site` from the careers URL `https://{host}/en-US/{site}`; `tenant` is usually the first part of the host.

## Files

```
amreteck-job-bank/
├── amreteck-job-bank.db     # the database (SQLite) - created on first run
├── config.json              # sources, keywords, companies
├── config.local.json        # your API keys (you create it; not in git)
├── db/schema.sql            # tables: jobs, companies, runs
├── src/collect.js           # collector (npm run collect [source ...])
├── src/sources/*.js         # one file per source
├── src/classify.js          # category, country / region, seniority detection
├── src/server.js            # web app + API (npm start)
├── src/export.js            # Excel export (npm run export)
├── src/seed-companies.js    # loads the target-company spreadsheets
├── public/                  # web page
├── inbox/                   # drop job-alert .eml files here
├── logs/                    # collection logs
└── scripts/install-schedule.ps1
```

The database can also be opened with any SQLite tool (for example *DB Browser for SQLite*).
