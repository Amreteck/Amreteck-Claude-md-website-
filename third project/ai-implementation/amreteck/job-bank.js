// Amreteck Job Bank public listings: search and filter the jobs in job-bank-data.js.
// Job text is inserted with textContent only, and links must be http(s).
(function () {
  var data = window.AMRETECK_JOB_BANK || { updated: null, jobs: [] };
  var jobs = data.jobs || [];
  var $ = function (id) { return document.getElementById(id); };
  var PAGE = 50, shown = PAGE;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function safeHref(u) {
    try { var x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch (e) { return null; }
  }
  function fill(id, values, label) {
    var sel = $(id);
    sel.appendChild(new Option(label, ''));
    values.forEach(function (v) { sel.appendChild(new Option(v[0] + ' (' + v[1] + ')', v[0])); });
  }
  function counts(key) {
    var m = {};
    jobs.forEach(function (j) { if (j[key]) m[j[key]] = (m[j[key]] || 0) + 1; });
    return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
  }

  function matches(j) {
    var q = $('jb-q').value.trim().toLowerCase();
    var days = Number($('jb-days').value);
    if ($('jb-category').value && j.k !== $('jb-category').value) return false;
    if ($('jb-region').value && j.r !== $('jb-region').value) return false;
    if (days && j.d < new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)) return false;
    if (q) {
      var hay = (j.t + ' ' + j.c + ' ' + j.l + ' ' + j.n).toLowerCase();
      if (!q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; })) return false;
    }
    return true;
  }

  function card(j) {
    var li = el('li', 'jb-card');
    var href = safeHref(j.u);
    var h = el('h3');
    if (href) {
      var a = el('a', null, j.t);
      a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer nofollow';
      h.appendChild(a);
    } else h.textContent = j.t;
    li.appendChild(h);
    li.appendChild(el('p', 'jb-company', j.c));
    li.appendChild(el('p', 'jb-meta', [j.l || j.n, j.r && j.r !== 'Unknown' && j.r !== 'Other' ? j.r : ''].filter(Boolean).join(' · ')));
    var foot = el('div', 'jb-foot');
    foot.appendChild(el('span', 'jb-tag', j.k));
    foot.appendChild(el('span', 'jb-date', 'Posted ' + j.d));
    if (href) {
      var view = el('a', 'jb-view', 'View posting');
      view.href = href; view.target = '_blank'; view.rel = 'noopener noreferrer nofollow';
      foot.appendChild(view);
    }
    li.appendChild(foot);
    return li;
  }

  function render() {
    var list = jobs.filter(matches);
    var ul = $('jb-list');
    ul.textContent = '';
    list.slice(0, shown).forEach(function (j) { ul.appendChild(card(j)); });
    if (!list.length) ul.appendChild(el('li', 'jb-empty', 'No jobs match your search. Try a different word or clear the filters.'));
    $('jb-count').textContent = list.length + (list.length === 1 ? ' open job' : ' open jobs');
    $('jb-more').hidden = list.length <= shown;
  }

  fill('jb-category', counts('k'), 'All categories');
  fill('jb-region', counts('r').filter(function (r) { return r[0] !== 'Unknown' && r[0] !== 'Other'; }), 'All regions');
  if (data.updated) $('jb-updated').textContent = 'Last updated ' + new Date(data.updated).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

  var timer;
  $('jb-q').addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { shown = PAGE; render(); }, 250); });
  ['jb-category', 'jb-region', 'jb-days'].forEach(function (id) { $(id).addEventListener('change', function () { shown = PAGE; render(); }); });
  $('jb-clear').addEventListener('click', function () {
    $('jb-q').value = ''; $('jb-category').value = ''; $('jb-region').value = ''; $('jb-days').value = '';
    shown = PAGE; render();
  });
  $('jb-more').addEventListener('click', function () { shown += PAGE; render(); });
  render();
})();
