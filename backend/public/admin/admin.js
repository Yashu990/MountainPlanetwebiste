// Mountain Planet Nepal: admin panel. Plain JavaScript, no build step.
// All customer-supplied text is inserted with textContent (never innerHTML) so it can't run as code.

const API = '/api';
const app = document.getElementById('app');
let token = sessionStorage.getItem('mpn-admin-token') || '';
let me = null;
let view = 'dashboard';

/* ---------------------------------------------------------------- helpers */

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return el;
}

async function call(path, { method = 'GET', body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && path !== '/auth/login') { logout(); throw new Error('Please log in again.'); }
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text();
  if (!res.ok) {
    const details = data?.details ? Object.entries(data.details).map(([k, v]) => `${k}: ${[].concat(v).join(', ')}`).join('; ') : '';
    throw new Error([data?.error || `Error ${res.status}`, details].filter(Boolean).join(' · '));
  }
  return data;
}

function toast(msg) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

const fmt = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const badge = (s) => h('span', { class: `badge ${s}` }, s);
const STATUSES = ['new', 'contacted', 'quoted', 'booked', 'closed', 'spam'];
const SERVICES = ['flights', 'hotels', 'homestays', 'packages', 'cars', 'tours', 'trip-plan', 'hotel', 'place', 'festival', 'general'];

function logout() {
  token = '';
  me = null;
  sessionStorage.removeItem('mpn-admin-token');
  renderLogin();
}

/* ---------------------------------------------------------------- login */

function renderLogin(error = '') {
  const email = h('input', { type: 'email', autocomplete: 'username', required: true });
  const password = h('input', { type: 'password', autocomplete: 'current-password', required: true });
  const err = h('div', { class: 'err', role: 'alert' }, error);
  const form = h('form', { class: 'login', onsubmit: async (e) => {
    e.preventDefault();
    err.textContent = '';
    try {
      const r = await call('/auth/login', { method: 'POST', body: { email: email.value, password: password.value } });
      token = r.token;
      me = r.admin;
      sessionStorage.setItem('mpn-admin-token', token);
      render();
    } catch (x) { err.textContent = x.message; }
  } },
    h('h1', {}, 'Mountain Planet Nepal'),
    h('p', {}, 'Admin panel. Please log in.'),
    h('label', {}, 'Email', email),
    h('label', {}, 'Password', password),
    h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'submit' }, 'Log in')),
    err,
  );
  app.replaceChildren(form);
  email.focus();
}

/* ---------------------------------------------------------------- shell */

async function render() {
  if (!token) return renderLogin();
  if (!me) {
    try { me = (await call('/auth/me')).admin; } catch { return renderLogin(); }
  }
  let stats = { pendingStories: 0, byStatus: [] };
  try { stats = await call('/admin/enquiries/stats'); } catch { /* shown on the page */ }
  const newCount = stats.byStatus.find((s) => s.status === 'new')?.n || 0;
  const items = [
    ['dashboard', 'Dashboard'],
    ['enquiries', 'Enquiries', newCount],
    ['stories', 'Traveller stories', stats.pendingStories],
    ['customers', 'Customers'],
    ['content', 'Website content'],
    ['newsletter', 'Newsletter'],
    ...(me.role === 'owner' ? [['team', 'Team'], ['audit', 'Activity log']] : []),
    ['account', 'My account'],
  ];
  const main = h('main');
  const nav = h('nav', {},
    h('h2', {}, 'Mountain Planet', h('small', {}, `${me.name} · ${me.role}`)),
    items.map(([id, label, n]) => h('button', { class: view === id ? 'on' : '', onclick: () => { view = id; render(); } }, label, n ? h('span', { class: 'count' }, n) : '')),
    h('button', { onclick: logout }, 'Log out'),
  );
  app.replaceChildren(h('div', { class: 'layout' }, nav, main));
  const pages = { dashboard: Dashboard, enquiries: Enquiries, stories: Stories, customers: Customers, content: Content, newsletter: Newsletter, team: Team, audit: Audit, account: Account };
  try { await pages[view](main, stats); } catch (x) { main.append(h('p', { class: 'err' }, x.message)); }
}

/* ---------------------------------------------------------------- dashboard */

async function Dashboard(main, stats) {
  const count = (s) => stats.byStatus.find((x) => x.status === s)?.n || 0;
  const total = stats.byStatus.reduce((a, x) => a + x.n, 0);
  const max = Math.max(1, ...stats.byService.map((x) => x.n));
  main.append(
    h('h1', {}, 'Dashboard'),
    h('div', { class: 'cards' },
      [['New enquiries', count('new')], ['Contacted', count('contacted')], ['Quoted', count('quoted')], ['Booked', count('booked')], ['All enquiries', total], ['Stories to review', stats.pendingStories]]
        .map(([l, n]) => h('div', { class: 'card' }, h('b', {}, n), h('span', {}, l)))),
    h('h3', {}, 'Enquiries in the last 30 days, by service'),
    stats.byService.length
      ? h('table', {}, h('tbody', {}, stats.byService.map((x) => h('tr', {}, h('td', { style: 'width:140px' }, x.service), h('td', {}, h('div', { style: `background:var(--blue2);height:14px;border-radius:4px;width:${(x.n / max) * 100}%` })), h('td', { style: 'width:60px' }, x.n)))))
      : h('p', { class: 'muted' }, 'No enquiries yet.'),
  );
}

/* ---------------------------------------------------------------- enquiries */

const enquiryFilters = { status: 'new', service: '', q: '', page: 1 };

async function Enquiries(main) {
  const qs = () => new URLSearchParams(Object.entries(enquiryFilters).filter(([, v]) => v !== '' && v !== null)).toString();
  const data = await call(`/admin/enquiries?${qs()}`);
  const status = h('select', { onchange: (e) => { enquiryFilters.status = e.target.value; enquiryFilters.page = 1; render(); } }, h('option', { value: '' }, 'All statuses'), STATUSES.map((s) => h('option', { value: s, selected: enquiryFilters.status === s }, s)));
  const service = h('select', { onchange: (e) => { enquiryFilters.service = e.target.value; enquiryFilters.page = 1; render(); } }, h('option', { value: '' }, 'All services'), SERVICES.map((s) => h('option', { value: s, selected: enquiryFilters.service === s }, s)));
  const q = h('input', { type: 'search', placeholder: 'Search name, email, phone, route…', value: enquiryFilters.q, onchange: (e) => { enquiryFilters.q = e.target.value; enquiryFilters.page = 1; render(); } });
  const exportBtn = h('button', { class: 'btn', onclick: async () => {
    const res = await fetch(`${API}/admin/enquiries/export.csv?${qs()}`, { headers: { Authorization: `Bearer ${token}` } });
    const url = URL.createObjectURL(await res.blob());
    h('a', { href: url, download: `enquiries-${new Date().toISOString().slice(0, 10)}.csv` }).click();
    URL.revokeObjectURL(url);
  } }, 'Export CSV');

  const panel = h('div', { class: 'panel' }, h('p', { class: 'muted' }, 'Select an enquiry to see its details.'));
  const showDetail = (e) => {
    const digits = (e.phone || '').replace(/\D/g, '');
    const notes = h('textarea', { value: e.notes });
    const st = h('select', {}, STATUSES.map((s) => h('option', { value: s, selected: e.status === s }, s)));
    panel.replaceChildren(
      h('h3', {}, e.name), h('div', { class: 'muted' }, `${e.service} · ${fmt(e.created_at)} · via ${e.channel}`),
      h('dl', {},
        e.email && [h('dt', {}, 'Email'), h('dd', {}, h('a', { href: `mailto:${e.email}` }, e.email))],
        e.phone && [h('dt', {}, 'Phone'), h('dd', {}, h('a', { href: `tel:${e.phone}` }, e.phone))],
        e.country && [h('dt', {}, 'Country'), h('dd', {}, e.country)],
        Object.entries(e.details || {}).map(([k, v]) => [h('dt', {}, k), h('dd', {}, Array.isArray(v) ? v.join(', ') : String(v))]),
        e.source_page && [h('dt', {}, 'Page'), h('dd', {}, e.source_page)],
      ),
      e.message && h('p', { style: 'white-space:pre-wrap' }, e.message),
      h('label', {}, 'Status', st),
      h('label', {}, 'Internal notes', notes),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: async () => { try { await call(`/admin/enquiries/${e.id}`, { method: 'PATCH', body: { status: st.value, notes: notes.value } }); toast('Saved'); render(); } catch (x) { toast(x.message); } } }, 'Save'),
        digits && h('a', { class: 'btn', href: `https://wa.me/${digits}`, target: '_blank', rel: 'noopener' }, 'WhatsApp'),
        e.email && h('a', { class: 'btn', href: `mailto:${e.email}?subject=${encodeURIComponent(`Your ${e.service} enquiry with Mountain Planet Nepal`)}` }, 'Reply by email'),
        me.role === 'owner' && h('button', { class: 'btn bad', onclick: async () => { if (confirm('Delete this enquiry permanently?')) { await call(`/admin/enquiries/${e.id}`, { method: 'DELETE' }); toast('Deleted'); render(); } } }, 'Delete'),
      ),
    );
  };

  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  main.append(
    h('h1', {}, 'Enquiries'),
    h('div', { class: 'bar' }, status, service, q, exportBtn),
    h('div', { class: 'split' },
      h('div', {},
        data.items.length ? h('table', {},
          h('thead', {}, h('tr', {}, ['Received', 'Service', 'Name', 'Contact', 'Status'].map((t) => h('th', {}, t)))),
          h('tbody', {}, data.items.map((e) => h('tr', { class: 'click', onclick: () => showDetail(e) },
            h('td', {}, fmt(e.created_at)), h('td', {}, e.service), h('td', {}, e.name), h('td', {}, e.email || e.phone || `(${e.channel})`), h('td', {}, badge(e.status)))))) : h('p', { class: 'muted' }, 'No enquiries match.'),
        h('div', { class: 'pager' },
          h('button', { class: 'btn small', disabled: enquiryFilters.page <= 1, onclick: () => { enquiryFilters.page--; render(); } }, '← Prev'),
          h('span', { class: 'muted' }, `Page ${data.page} of ${pages} · ${data.total} total`),
          h('button', { class: 'btn small', disabled: enquiryFilters.page >= pages, onclick: () => { enquiryFilters.page++; render(); } }, 'Next →')),
      ),
      panel,
    ),
  );
}

/* ---------------------------------------------------------------- customers */

let customerQuery = '';
async function Customers(main) {
  const data = await call(`/admin/customers${customerQuery ? `?q=${encodeURIComponent(customerQuery)}` : ''}`);
  const q = h('input', { type: 'search', placeholder: 'Search name, email or phone…', value: customerQuery, onchange: (e) => { customerQuery = e.target.value; render(); } });
  main.append(
    h('h1', {}, `Customers (${data.items.length})`),
    h('div', { class: 'bar' }, q),
    data.items.length ? h('table', {},
      h('thead', {}, h('tr', {}, ['Name', 'Email', 'Phone', 'Country', 'Enquiries', 'Saved trips', 'Joined', 'Last login'].map((t) => h('th', {}, t)))),
      h('tbody', {}, data.items.map((u) => h('tr', {},
        h('td', {}, u.name), h('td', {}, h('a', { href: `mailto:${u.email}` }, u.email)), h('td', {}, u.phone || ''), h('td', {}, u.country || ''),
        h('td', {}, u.enquiries ? h('a', { href: '#', onclick: (e) => { e.preventDefault(); enquiryFilters.q = u.email; enquiryFilters.status = ''; enquiryFilters.page = 1; view = 'enquiries'; render(); } }, String(u.enquiries)) : '0'),
        h('td', {}, String(u.saved)), h('td', { class: 'muted' }, fmt(u.created_at)), h('td', { class: 'muted' }, fmt(u.last_login_at) || 'never'))))) : h('p', { class: 'muted' }, 'No customer accounts yet.'),
  );
}

/* ---------------------------------------------------------------- stories */

let storyStatus = 'pending';
async function Stories(main) {
  const data = await call(`/admin/stories?status=${storyStatus}`);
  const act = (id, body, method = 'PATCH') => async () => {
    if (method === 'DELETE' && !confirm('Delete this story and its photos permanently?')) return;
    try { await call(`/admin/stories/${id}`, { method, body }); toast('Done'); render(); } catch (x) { toast(x.message); }
  };
  main.append(
    h('h1', {}, 'Traveller stories'),
    h('div', { class: 'bar' }, ['pending', 'approved', 'rejected'].map((s) => h('button', { class: `btn ${storyStatus === s ? 'primary' : ''}`, onclick: () => { storyStatus = s; render(); } }, s))),
    data.items.length ? h('div', { class: 'stories' }, data.items.map((s) => h('div', { class: 'card story' },
      h('strong', {}, `${s.name}${s.country ? ` · ${s.country}` : ''}`), ' ', badge(s.status),
      h('div', { class: 'muted' }, `${s.trip || 'No trip named'} · ${'★'.repeat(s.rating)} · ${fmt(s.created_at)}`),
      s.photos.length ? h('div', { class: 'photos' }, s.photos.map((p) => h('a', { href: p, target: '_blank', rel: 'noopener' }, h('img', { src: p, alt: '' })))) : null,
      h('p', {}, s.story),
      h('div', { class: 'row' },
        s.status !== 'approved' && h('button', { class: 'btn ok small', onclick: act(s.id, { status: 'approved' }) }, 'Approve'),
        s.status !== 'rejected' && h('button', { class: 'btn small', onclick: act(s.id, { status: 'rejected' }) }, 'Reject'),
        h('button', { class: 'btn bad small', onclick: act(s.id, undefined, 'DELETE') }, 'Delete')),
    ))) : h('p', { class: 'muted' }, `No ${storyStatus} stories.`),
  );
}

/* ---------------------------------------------------------------- content */

let contentType = 'tours';
async function Content(main) {
  const types = (await call('/content')).types;
  const data = await call(`/admin/content/${contentType}`);
  const editor = h('div', { class: 'panel' }, h('p', { class: 'muted' }, 'Select an item to edit it, or add a new one. Changes appear on the website once it reads content from the API.'));
  const titleOf = (d) => d.title || d.name || (d.from && `${d.from} → ${d.to}`) || d.q || d.slug || d.id;

  const edit = (item) => {
    const isNew = !item;
    const template = isNew ? JSON.stringify(Object.fromEntries(Object.entries(data.items[0]?.data || {}).map(([k, v]) => [k, typeof v === 'number' ? 0 : Array.isArray(v) ? [] : typeof v === 'boolean' ? v : ''])), null, 2) : JSON.stringify(item.data, null, 2);
    const ta = h('textarea', { class: 'code', spellcheck: 'false', value: template });
    const published = h('input', { type: 'checkbox', checked: isNew ? true : item.published, style: 'width:auto' });
    const err = h('div', { class: 'err', role: 'alert' });
    editor.replaceChildren(
      h('h3', {}, isNew ? `New ${data.label.toLowerCase()} item` : titleOf(item.data)),
      !isNew && h('div', { class: 'muted' }, `slug: ${item.slug} · updated ${fmt(item.updatedAt)}`),
      h('label', {}, 'Item (JSON)', ta),
      h('label', { style: 'display:flex;gap:8px;align-items:center' }, published, 'Published on the website'),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: async () => {
          err.textContent = '';
          let parsed;
          try { parsed = JSON.parse(ta.value); } catch (x) { err.textContent = `Invalid JSON: ${x.message}`; return; }
          try {
            if (isNew) await call(`/admin/content/${contentType}`, { method: 'POST', body: { data: parsed, published: published.checked } });
            else await call(`/admin/content/${contentType}/${encodeURIComponent(item.slug)}`, { method: 'PUT', body: { data: parsed, published: published.checked } });
            toast('Saved'); render();
          } catch (x) { err.textContent = x.message; }
        } }, 'Save'),
        !isNew && h('button', { class: 'btn bad', onclick: async () => { if (confirm('Delete this item?')) { await call(`/admin/content/${contentType}/${encodeURIComponent(item.slug)}`, { method: 'DELETE' }); toast('Deleted'); render(); } } }, 'Delete'),
      ),
      err,
    );
  };

  main.append(
    h('h1', {}, 'Website content'),
    h('div', { class: 'bar' },
      h('select', { onchange: (e) => { contentType = e.target.value; render(); } }, types.map((t) => h('option', { value: t.type, selected: t.type === contentType }, `${t.label} (${t.count})`))),
      h('button', { class: 'btn primary', onclick: () => edit(null) }, '+ Add item')),
    h('div', { class: 'split' },
      h('table', {},
        h('thead', {}, h('tr', {}, ['Item', 'Slug', 'Published'].map((t) => h('th', {}, t)))),
        h('tbody', {}, data.items.map((it) => h('tr', { class: 'click', onclick: () => edit(it) },
          h('td', {}, titleOf(it.data)), h('td', { class: 'muted' }, it.slug),
          h('td', {}, h('input', { type: 'checkbox', checked: it.published, style: 'width:auto', onclick: (e) => e.stopPropagation(), onchange: async (e) => { await call(`/admin/content/${contentType}/${encodeURIComponent(it.slug)}`, { method: 'PATCH', body: { published: e.target.checked } }); toast(e.target.checked ? 'Published' : 'Hidden'); } })))))),
      editor),
  );
}

/* ---------------------------------------------------------------- newsletter, team, audit, account */

async function Newsletter(main) {
  const data = await call('/newsletter');
  main.append(h('h1', {}, `Newsletter (${data.items.length})`),
    data.items.length ? h('table', {}, h('tbody', {}, data.items.map((x) => h('tr', {}, h('td', {}, x.email), h('td', { class: 'muted' }, fmt(x.created_at)))))) : h('p', { class: 'muted' }, 'No sign-ups yet.'));
}

async function Team(main) {
  const data = await call('/admin/users');
  const email = h('input', { type: 'email' }), name = h('input'), pw = h('input', { type: 'password', autocomplete: 'new-password' });
  const role = h('select', {}, h('option', { value: 'editor' }, 'editor'), h('option', { value: 'owner' }, 'owner'));
  const err = h('div', { class: 'err' });
  main.append(h('h1', {}, 'Team'),
    h('table', {}, h('thead', {}, h('tr', {}, ['Name', 'Email', 'Role', 'Last login', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, data.items.map((a) => h('tr', {}, h('td', {}, a.name), h('td', {}, a.email), h('td', {}, a.role), h('td', { class: 'muted' }, fmt(a.last_login_at) || 'never'),
        h('td', {}, a.id !== me.sub && h('button', { class: 'btn bad small', onclick: async () => { if (confirm(`Remove ${a.email}?`)) { try { await call(`/admin/users/${a.id}`, { method: 'DELETE' }); render(); } catch (x) { toast(x.message); } } } }, 'Remove')))))),
    h('div', { class: 'card', style: 'max-width:420px;margin-top:16px' }, h('h3', {}, 'Add a team member'),
      h('label', {}, 'Name', name), h('label', {}, 'Email', email), h('label', {}, 'Temporary password (10+ characters)', pw), h('label', {}, 'Role', role),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: async () => { err.textContent = ''; try { await call('/admin/users', { method: 'POST', body: { email: email.value, name: name.value, password: pw.value, role: role.value } }); toast('Added'); render(); } catch (x) { err.textContent = x.message; } } }, 'Add')), err));
}

async function Audit(main) {
  const data = await call('/admin/audit');
  main.append(h('h1', {}, 'Activity log'),
    h('table', {}, h('thead', {}, h('tr', {}, ['When', 'Who', 'Action', 'Target'].map((t) => h('th', {}, t)))),
      h('tbody', {}, data.items.map((a) => h('tr', {}, h('td', { class: 'muted' }, fmt(a.at)), h('td', {}, a.email || '—'), h('td', {}, a.action), h('td', { class: 'muted' }, a.target || ''))))));
}

async function Account(main) {
  const cur = h('input', { type: 'password', autocomplete: 'current-password' }), next = h('input', { type: 'password', autocomplete: 'new-password' });
  const err = h('div', { class: 'err' });
  main.append(h('h1', {}, 'My account'), h('p', {}, `${me.name} · ${me.email} · ${me.role}`),
    h('div', { class: 'card', style: 'max-width:420px' }, h('h3', {}, 'Change password'),
      h('label', {}, 'Current password', cur), h('label', {}, 'New password (10+ characters)', next),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: async () => { err.textContent = ''; try { await call('/auth/password', { method: 'POST', body: { current: cur.value, next: next.value } }); toast('Password changed'); cur.value = next.value = ''; } catch (x) { err.textContent = x.message; } } }, 'Change password')), err));
}

render();
