// Amreteck Job Bank - browser UI. All job text is inserted with textContent (never as HTML).
const $ = id => document.getElementById(id);
const PAGE = 100;
let offset = 0;
let meta = null;

// "New since last visit": remember the previous visit time in this browser.
const prevVisit = localStorage.getItem('ajb:lastVisit') || '';
localStorage.setItem('ajb:lastVisit', new Date().toISOString());

const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) n[k] = v;
  }
  for (const kid of kids) if (kid !== null && kid !== undefined && kid !== false) n.append(kid);
  return n;
};
const safeHref = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch { return null; } };

async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'content-type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function params() {
  const p = new URLSearchParams();
  for (const id of ['q', 'category', 'region', 'country', 'status', 'source', 'days', 'sort']) if ($(id).value) p.set(id, $(id).value);
  if ($('target').checked) p.set('target', '1');
  if ($('showInactive').checked) p.set('active', 'all');
  if ($('newOnly').checked && prevVisit) p.set('since', prevVisit);
  return p;
}

function fillSelect(id, items, label) {
  const sel = $(id), keep = sel.value;
  sel.replaceChildren(el('option', { value: '', textContent: label }));
  for (const it of items) sel.append(el('option', { value: it.v, textContent: it.n != null ? `${it.v} (${it.n})` : it.v }));
  sel.value = keep;
}

function renderStats() {
  const s = $('stats');
  const card = (value, label, onclick, active) =>
    el('button', { class: `stat${active ? ' active' : ''}`, type: 'button', onclick }, el('b', { textContent: value }), el('span', { textContent: label }));
  const cats = Object.fromEntries(meta.byCategory.map(c => [c.v, c.n]));
  s.replaceChildren(
    card(meta.totals.active || 0, 'Open jobs', () => { $('category').value = ''; load(true); }, !$('category').value),
    ...meta.categories.filter(c => cats[c]).map(c =>
      card(cats[c], c, () => { $('category').value = c; load(true); }, $('category').value === c)),
  );
  const last = meta.lastRuns.map(r => r.finished_at).filter(Boolean).sort().pop();
  $('collectStatus').textContent = meta.collect.running ? 'Collecting new jobs…'
    : last ? `Last refreshed ${new Date(last).toLocaleString()}` : 'Not collected yet';
}

async function loadMeta() {
  meta = await api('/api/meta');
  fillSelect('category', meta.categories.map(v => ({ v, n: (meta.byCategory.find(c => c.v === v) || {}).n || 0 })), 'All categories');
  fillSelect('region', meta.byRegion, 'All regions');
  fillSelect('country', meta.byCountry, 'All countries');
  fillSelect('status', meta.statuses.map(v => ({ v, n: (meta.byStatus.find(c => c.v === v) || {}).n || 0 })), 'All statuses');
  fillSelect('source', meta.bySource, 'All sources');
  const addCat = $('addCategory');
  if (addCat.options.length === 1) for (const c of meta.categories) addCat.append(el('option', { value: c, textContent: c }));
  renderStats();
}

function row(j) {
  const href = safeHref(j.url);
  const isNew = prevVisit && j.first_seen > prevVisit;
  const status = el('select', {
    onchange: async e => { await api(`/api/jobs/${j.id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) }); loadMeta(); },
  }, ...meta.statuses.map(s => el('option', { value: s, textContent: s, selected: s === j.status })));
  let saveTimer;
  const notes = el('textarea', {
    rows: 1, value: j.notes || '', placeholder: 'Notes…',
    oninput: e => { clearTimeout(saveTimer); saveTimer = setTimeout(() => api(`/api/jobs/${j.id}`, { method: 'PATCH', body: JSON.stringify({ notes: e.target.value }) }), 600); },
  });
  const sourceLabel = j.source.replace(/^(\w+):.*/, '$1');
  return el('tr', { class: j.is_active ? '' : 'inactive' },
    el('td', { textContent: j.posted_date || String(j.first_seen).slice(0, 10) }),
    el('td', { class: 'title' },
      href ? el('a', { href, target: '_blank', rel: 'noopener noreferrer', textContent: j.title }) : el('span', { textContent: j.title }),
      isNew && el('span', { class: 'badge new', textContent: 'NEW' }),
      !j.is_active && el('span', { class: 'badge closed', textContent: 'closed' }),
      el('div', { class: 'sub', textContent: [j.seniority, j.remote, j.employment_type, j.salary_text, `via ${sourceLabel}`].filter(Boolean).join(' · ') })),
    el('td', {}, el('span', { textContent: j.company || '' }), j.is_target_company ? el('span', { class: 'badge target', textContent: 'target' }) : null),
    el('td', {}, el('div', { textContent: j.location || '' }), el('div', { class: 'sub', textContent: [j.country, j.region].filter(Boolean).join(' · ') })),
    el('td', { class: 'cat', textContent: j.category || '' }),
    el('td', {}, status),
    el('td', {}, notes),
  );
}

async function load(resetPage) {
  if (resetPage) offset = 0;
  const p = params();
  p.set('limit', PAGE); p.set('offset', offset);
  const data = await api(`/api/jobs?${p}`);
  $('rows').replaceChildren(...data.rows.map(row));
  if (!data.rows.length) $('rows').append(el('tr', {}, el('td', { colSpan: 7, class: 'muted', textContent: 'No jobs match these filters. Try clearing them, or click "Refresh now" to collect jobs.' })));
  $('resultCount').textContent = `${data.total.toLocaleString()} job${data.total === 1 ? '' : 's'}`;
  $('pageInfo').textContent = data.total ? `${offset + 1}-${Math.min(offset + PAGE, data.total)} of ${data.total}` : '';
  $('prevBtn').disabled = offset === 0;
  $('nextBtn').disabled = offset + PAGE >= data.total;
  if (meta) renderStats();
}

// --- events ---
let searchTimer;
$('q').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => load(true), 300); });
for (const id of ['category', 'region', 'country', 'status', 'source', 'days', 'sort', 'target', 'newOnly', 'showInactive']) $(id).addEventListener('change', () => load(true));
$('clearBtn').addEventListener('click', () => {
  for (const id of ['q', 'category', 'region', 'country', 'status', 'source', 'days']) $(id).value = '';
  for (const id of ['target', 'newOnly', 'showInactive']) $(id).checked = false;
  load(true);
});
$('prevBtn').addEventListener('click', () => { offset = Math.max(0, offset - PAGE); load(); });
$('nextBtn').addEventListener('click', () => { offset += PAGE; load(); });
$('exportBtn').addEventListener('click', () => { location.href = `/api/export?${params()}`; });

$('addBtn').addEventListener('click', () => { $('addForm').reset(); $('addError').textContent = ''; $('addDialog').showModal(); });
$('addCancel').addEventListener('click', () => $('addDialog').close());
$('addForm').addEventListener('submit', async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target));
  try {
    const r = await api('/api/jobs', { method: 'POST', body: JSON.stringify(body) });
    $('addDialog').close();
    if (r.result !== 'new') alert('That job is already in the Job Bank.');
    await loadMeta(); await load(true);
  } catch (err) { $('addError').textContent = err.message; }
});

$('refreshBtn').addEventListener('click', async () => {
  try { await api('/api/collect', { method: 'POST' }); } catch (err) { alert(err.message); return; }
  $('refreshBtn').disabled = true;
  $('collectStatus').textContent = 'Collecting new jobs… (this can take several minutes)';
  const poll = setInterval(async () => {
    const st = await api('/api/collect');
    const lastLine = st.output.trim().split('\n').pop() || '';
    $('collectStatus').textContent = st.running ? `Collecting… ${lastLine.replace(/^\[[^\]]+\]\s*/, '').slice(0, 70)}` : '';
    if (!st.running) {
      clearInterval(poll);
      $('refreshBtn').disabled = false;
      $('logText').textContent = st.output;
      $('logDialog').showModal();
      await loadMeta(); await load(true);
    }
  }, 3000);
});
$('logClose').addEventListener('click', () => $('logDialog').close());

// Bookmark button: build a javascript: link from /bookmarklet.js pointing at this app's address.
$('bmBtn').addEventListener('click', async () => {
  const src = await (await fetch('/bookmarklet.js')).text();
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/__JOB_BANK__/g, location.origin)
    .split('\n').map(l => l.trim()).filter(Boolean).join(' ');
  $('bmLink').href = `javascript:${encodeURIComponent(code)}`;
  $('bmDialog').showModal();
});
$('bmLink').addEventListener('click', e => { e.preventDefault(); alert('Drag this button onto your bookmarks bar, then use it on a job page.'); });
$('bmClose').addEventListener('click', () => $('bmDialog').close());

loadMeta().then(() => load(true)).catch(err => { $('resultCount').textContent = `Could not load jobs: ${err.message}`; });
