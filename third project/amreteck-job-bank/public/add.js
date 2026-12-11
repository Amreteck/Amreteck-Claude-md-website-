// Quick-add window opened by the "Add to Job Bank" bookmark button. Fields arrive in the query string.
const q = new URLSearchParams(location.search);
for (const f of ['title', 'company', 'location', 'url']) {
  if (q.get(f)) document.getElementById(f).value = q.get(f).slice(0, 300);
}

const finish = (msg, warn) => {
  document.getElementById('form').hidden = true;
  const done = document.getElementById('done');
  done.textContent = msg;
  done.classList.toggle('warn', !!warn);
  done.hidden = false;
  setTimeout(() => window.close(), 2500);
};

document.getElementById('cancel').addEventListener('click', () => window.close());
document.getElementById('form').addEventListener('submit', async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target));
  if (!body.url) delete body.url;
  try {
    const res = await fetch('/api/jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Could not save (${res.status})`);
    if (data.result === 'new') finish('Saved to the Amreteck Job Bank. This window will close.');
    else finish('This job is already in the Job Bank. This window will close.', true);
  } catch (err) {
    document.getElementById('error').textContent = err.message;
  }
});
