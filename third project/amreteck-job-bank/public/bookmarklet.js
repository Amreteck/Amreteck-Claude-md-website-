/* "Add to Job Bank" bookmark button.
   Runs only when you click it, on the job page you are viewing. It reads the job title, company,
   location and link from that page and opens the Job Bank quick-add window with them filled in.
   Nothing is saved until you click Save there. The app turns this file into a javascript: bookmark;
   __JOB_BANK__ is replaced with the app's address. Use block comments only (no line comments). */
(function () {
  var d = document, loc = location.href;
  function txt(sel) {
    var parts = sel.split('|');
    for (var i = 0; i < parts.length; i++) {
      var el = d.querySelector(parts[i]);
      if (el && el.innerText && el.innerText.trim()) return el.innerText.replace(/\s+/g, ' ').trim();
    }
    return '';
  }
  function meta(name) {
    var el = d.querySelector('meta[property="' + name + '"],meta[name="' + name + '"]');
    return el ? (el.getAttribute('content') || '').trim() : '';
  }
  var job = { url: loc, title: '', company: '', location: '' };
  var params = new URLSearchParams(location.search);

  if (/(^|\.)linkedin\.com$/.test(location.hostname)) {
    var id = (loc.match(/\/jobs\/view\/(?:[^/?]*-)?(\d{6,})/) || [])[1] || params.get('currentJobId');
    if (id) job.url = 'https://www.linkedin.com/jobs/view/' + id + '/';
    job.title = txt('.job-details-jobs-unified-top-card__job-title h1|.job-details-jobs-unified-top-card__job-title|.jobs-unified-top-card__job-title|.top-card-layout__title|.jobs-details h1|main h1');
    job.company = txt('.job-details-jobs-unified-top-card__company-name a|.job-details-jobs-unified-top-card__company-name|.jobs-unified-top-card__company-name|.topcard__org-name-link|.top-card-layout__second-subline a');
    job.location = txt('.job-details-jobs-unified-top-card__primary-description-container .tvm__text|.job-details-jobs-unified-top-card__primary-description-container|.job-details-jobs-unified-top-card__bullet|.jobs-unified-top-card__bullet|.topcard__flavor--bullet').split(' · ')[0];
    if (!job.title) {
      var t = d.title.replace(/^\(\d+\)\s*/, '').split(' | ');
      if (t.length >= 3) { job.title = t[0]; job.company = job.company || t[1]; }
    }
  } else if (/(^|\.)indeed\.[a-z.]+$/.test(location.hostname)) {
    var jk = params.get('vjk') || params.get('jk');
    if (jk) job.url = 'https://' + location.hostname + '/viewjob?jk=' + jk;
    job.title = txt('[data-testid="jobsearch-JobInfoHeader-title"]|h1.jobsearch-JobInfoHeader-title|.jobsearch-JobInfoHeader-title|main h1').replace(/\s*-\s*job post$/i, '');
    job.company = txt('[data-testid="inlineHeader-companyName"]|[data-company-name]|.jobsearch-CompanyInfoContainer a');
    job.location = txt('[data-testid="inlineHeader-companyLocation"]|[data-testid="job-location"]|[data-testid="jobsearch-JobInfoHeader-companyLocation"]');
  }

  if (!job.title) job.title = meta('og:title') || txt('h1') || d.title;
  if (!job.company) job.company = meta('og:site_name');

  var q = [];
  for (var k in job) if (job[k]) q.push(k + '=' + encodeURIComponent(String(job[k]).slice(0, 300)));
  var w = window.open('__JOB_BANK__/add?' + q.join('&'), 'amreteckJobBank', 'width=560,height=720');
  if (!w) alert('Amreteck Job Bank: allow pop-ups for this site, then click the button again.');
})();
