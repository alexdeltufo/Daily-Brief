/* Income tracker for the Daily Brief.
   Mounts into <div class="sec" id="sec-income"></div>. Data lives in Redis via /api/income. */
(function () {
  const mount = document.getElementById('sec-income');
  if (!mount) return;

  const css = `
  .inc-tabs{display:flex;align-items:center;gap:6px;padding:.75rem 1.5rem;border-bottom:.5px solid var(--ru);background:#EEECE5}
  .inc-tab{font-family:'DM Mono',monospace;font-size:11px;letter-spacing:.05em;padding:4px 12px;border-radius:20px;border:.5px solid var(--ru);background:var(--p);color:var(--im);cursor:pointer}
  .inc-tab.on{background:var(--ac);border-color:var(--ac);color:#fff}
  .inc-arrow{background:none;border:none;color:var(--if);cursor:pointer;font-size:14px;padding:2px 6px}
  .inc-top{padding:1.1rem 1.5rem 1.1rem}
  .inc-big{font-family:'Bricolage Grotesque',sans-serif;font-size:30px;font-weight:500;letter-spacing:-.01em}
  .inc-sub{font-size:12px;color:var(--im)}
  .inc-bar{display:flex;height:10px;background:var(--pdd);border-radius:5px;overflow:hidden;margin:.6rem 0 .6rem}
  .inc-bar>div{height:100%}
  .s-paid{background:var(--ac)}
  .s-expected{background:#A9B78F}
  .inc-key{display:flex;gap:4px 16px;flex-wrap:wrap;font-size:12px;color:var(--im)}
  .inc-key i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}
  #inc-badge{color:#4A4F46}
  .inc-notice{display:flex;align-items:center;gap:10px;padding:.55rem 1.5rem;border-bottom:.5px solid var(--ru);background:#F6EBDD;font-size:12px}
  .inc-notice span{flex:1}
  .inc-row{display:flex;align-items:center;gap:10px;padding:.55rem 1.5rem;border-top:.5px solid var(--ru);font-size:12px;cursor:pointer}
  .inc-row:hover,.inc-row.open{background:var(--pd)}
  .inc-row .nm{flex:1;min-width:0;background:none;border:none;padding:0;font:inherit;color:var(--ink);text-align:left;cursor:pointer}
  .inc-row .nt{font-size:11px;color:var(--im)}
  .inc-row .amt{font-variant-numeric:tabular-nums;font-weight:500;white-space:nowrap;min-width:52px;text-align:right}
  .inc-row .go{color:var(--im);font-size:14px;width:10px;flex:none}
  .inc-type{display:inline-block;font-size:10px;font-weight:500;line-height:1.5;padding:0 6px;border-radius:4px;margin-left:4px;white-space:nowrap}
  .ty-project{background:#E7ECF4;color:#3F5C8A}
  .ty-hourly{background:#F5ECD9;color:#7D5C17}
  .ty-retainer{background:#EFE8F2;color:#6C4F7C}
  .inc-group{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:.5rem 1.5rem;border:none;border-top:.5px solid var(--ru);background:#EEECE5;font-family:inherit;font-size:12px;color:var(--ink);text-align:left}
  button.inc-group{cursor:pointer}
  button.inc-group:hover{background:var(--pdd)}
  .inc-group .g{flex:1;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--im)}
  .inc-group .amt{font-weight:500;font-variant-numeric:tabular-nums}
  .inc-group .go{color:var(--im);width:10px;flex:none}
  select.inc-chip{cursor:pointer;border:none;appearance:none;-webkit-appearance:none;text-align:center;text-align-last:center}
  select.inc-chip:disabled{opacity:.6;cursor:default}
  .c-paid{background:var(--al);color:var(--ac)}
  .c-expected{background:#EAE7DF;color:#4A4F46}
  .c-pending{background:transparent;border:1px dashed var(--ac)!important;color:var(--ac)}
  .c-planned{background:transparent;border:1px dashed var(--if)!important;color:var(--im)}
  .inc-x{background:none;border:none;color:var(--im);cursor:pointer;font-size:14px;padding:0 2px;width:18px;flex:none}
  .inc-x:hover{color:#7A3520}
  .inc-ahead{display:flex;gap:6px 18px;flex-wrap:wrap;align-items:baseline;padding:.75rem 1.5rem;border-top:.5px solid var(--ru);font-size:12px;color:var(--im)}
  .inc-ahead button{font:inherit;color:var(--ink);background:none;border:none;padding:2px 0;cursor:pointer}
  .inc-ahead button:hover{text-decoration:underline}
  .inc-actions{display:flex;gap:8px;flex-wrap:wrap;padding:.7rem 1.5rem;border-top:.5px solid var(--ru)}
  .inc-btn{font-family:'DM Mono',monospace;font-size:11px;letter-spacing:.05em;padding:5px 12px;border-radius:20px;border:.5px solid var(--ru);background:var(--p);color:var(--im);cursor:pointer}
  .inc-btn:hover{background:var(--pd);color:var(--ink)}
  .inc-btn.pri{background:var(--ac);border-color:var(--ac);color:#fff}
  .inc-form{padding:.8rem 1.5rem;border-top:.5px solid var(--ru);background:var(--pd);display:flex;flex-direction:column;gap:8px}
  .inc-form input,.inc-form select{font-family:inherit;font-size:12px;padding:6px 8px;border:.5px solid var(--ru);border-radius:6px;background:var(--p);color:var(--ink);min-width:0}
  .inc-form .r{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .inc-form .r>*{flex:1}
  .inc-form label{font-size:11px;color:var(--im);display:flex;align-items:center;gap:6px;flex:0 0 auto}
  .inc-err{font-size:11px;color:#7A3520}
  .inc-lock{padding:1rem 1.5rem;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .inc-form .pay>.p-label{flex:2 1 110px}.inc-form .pay>.p-amt{flex:1 1 70px}.inc-form .pay>select{flex:1 1 90px}.inc-form .pay>.inc-x{flex:none}
  .inc-form .r>.inc-btn{flex:0 0 auto}
  .inc-form .r>#f-name{flex:2 1 170px}.inc-form .r>#f-type{flex:1 1 100px}
  .inc-form label[hidden]{display:none}
  #f-pays{display:flex;flex-direction:column;gap:8px}
  .inc-form input[type=checkbox]{accent-color:var(--ac)}
  .inc-del{margin-left:auto;color:#7A3520}
  @media (max-width:600px){
    .inc-type{margin-left:0}
    .inc-form input,.inc-form select{font-size:16px}
    .inc-form .pay{padding-bottom:8px;border-bottom:.5px solid var(--ru)}
    .inc-form .pay>.p-label,.inc-form .pay>.p-amt{flex:1 1 40%}
    .inc-form .pay>select{flex:1 1 34%}
  }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const STATUSES = ['planned', 'pending', 'expected', 'paid'];
  const LABEL = { planned: 'Planned', pending: 'Pending', expected: 'Expected', paid: 'Paid' };
  const KEY_LS = 'income_key';
  const money = v => (v < 0 ? '−' : '') + '$' + Math.abs(Math.round(v)).toLocaleString();
  const uid = () => Math.random().toString(36).slice(2, 9);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ym = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const addM = (m, n) => { const [y, mo] = m.split('-').map(Number); return ym(new Date(y, mo - 1 + n, 1)); };
  const mName = (m, long) => new Date(m + '-15').toLocaleString('en-US', { month: long ? 'long' : 'short' });

  const SEED = {
    settings: { goal: 5200, takeHomeGoal: 4000, taxRate: 0.28, subWithholding: 0.1, subRate: 110, webRate: 70 },
    recurring: [
      { id: 'cat', name: 'Catalyst retainer', note: 'paid on the 1st for last month', amount: 800, from: '2026-11', freelance: true },
      { id: 'cg', name: 'Color Guru retainer', note: '', amount: 250, from: '2026-11', freelance: true }
    ],
    recurStatus: {},
    subDays: { '2026-11': 11, '2026-12': 9, '2027-01': 12 },
    items: [
      { id: uid(), name: 'Kate Butler final', note: 'due at launch', amount: 500, month: '2026-11', status: 'expected', freelance: true },
      { id: uid(), name: 'New project deposit', note: '~$2,500 contract, signing soon', amount: 1250, month: '2026-11', status: 'pending', freelance: true },
      { id: uid(), name: 'Catalyst increase', note: 'if Matt agrees', amount: 420, month: '2026-12', status: 'planned', freelance: true },
      { id: uid(), name: 'New Nov/Dec project deposit', note: 'target', amount: 1500, month: '2026-12', status: 'planned', freelance: true },
      { id: uid(), name: 'Catalyst increase', note: 'if Matt agrees', amount: 420, month: '2027-01', status: 'planned', freelance: true }
    ]
  };

  let D = null, cur = ym(new Date()), edit = null, saveT = null, showPaid = false;

  mount.innerHTML = `
    <div class="sec-header" onclick="toggleSec('sec-income')">
      <span class="sec-num">$</span><span class="sec-title">Income</span>
      <span class="sec-badge" id="inc-badge"></span><span class="sec-chev">▾</span>
    </div>
    <div class="sec-body" id="body-sec-income"><div class="loading">Loading income<span class="dot">...</span></div></div>`;
  const body = mount.querySelector('#body-sec-income');
  try {
    if (JSON.parse(localStorage.getItem('dailybrief_sections') || '{}')['sec-income']) {
      mount.querySelector('.sec-header').classList.add('closed'); body.classList.add('closed');
    }
  } catch (e) {}

  function key() { try { return localStorage.getItem(KEY_LS) || ''; } catch (e) { return ''; } }

  async function load() {
    const k = key();
    if (!k) return lockScreen();
    try {
      const r = await fetch('/api/income', { headers: { 'x-income-key': k } });
      if (r.status === 401) return lockScreen('That key didn’t match.');
      if (!r.ok) throw new Error((await r.json()).error || 'error');
      const { income } = await r.json();
      D = income || JSON.parse(JSON.stringify(SEED));
      if (!income) save();
      render();
    } catch (e) {
      body.innerHTML = `<div class="err">Couldn’t load income — ${esc(e.message)}</div>`;
    }
  }

  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => fetch('/api/income', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-income-key': key() },
      body: JSON.stringify({ income: D })
    }), 400);
  }

  function lockScreen(msg) {
    body.innerHTML = `<div class="inc-lock"><span class="inc-sub">Enter your income key to unlock this panel.</span>
      <input id="inc-key" type="password" placeholder="Income key" style="font-size:12px;padding:6px 8px;border:.5px solid var(--ru);border-radius:6px">
      <button class="inc-btn pri" id="inc-unlock">Unlock</button>${msg ? `<span class="inc-err">${msg}</span>` : ''}</div>`;
    body.querySelector('#inc-unlock').onclick = () => {
      const v = body.querySelector('#inc-key').value.trim();
      if (!v) return;
      try { localStorage.setItem(KEY_LS, v); } catch (e) {}
      load();
    };
  }

  // A retainer keeps its first amount plus any later changes: rates [{ from, amount }].
  const rateFor = (r, m) => (r.rates || []).reduce((a, x) => x.from <= m ? x.amount : a, r.amount);

  function monthRows(m) {
    const rows = [];
    D.recurring.filter(r => r.from <= m && (!r.to || r.to >= m)).forEach(r => rows.push({
      id: r.id + ':' + m, rec: r.id, name: r.name, note: r.note, amount: rateFor(r, m),
      status: D.recurStatus[r.id + ':' + m] || 'expected', freelance: r.freelance
    }));
    const days = D.subDays[m] || 0;
    rows.push({ id: 'sub:' + m, sub: true, name: 'Subbing', note: `${days} days × ${money(D.settings.subRate)}`, amount: days * D.settings.subRate, status: D.recurStatus['sub:' + m] || 'expected', freelance: false, days });
    D.items.filter(i => i.month === m).forEach(i => rows.push(i));
    return rows;
  }

  function totals(m) {
    const t = { paid: 0, expected: 0, pending: 0, planned: 0, freePaid: 0, free: 0, sub: 0 };
    monthRows(m).forEach(r => {
      t[r.status] += r.amount;
      if (r.status === 'paid' || r.status === 'expected') {
        if (r.freelance) t.free += r.amount; else t.sub += r.amount;
      }
      if (r.status === 'paid' && r.freelance) t.freePaid += r.amount;
    });
    t.locked = t.paid + t.expected;
    t.all = t.locked + t.pending + t.planned;
    return t;
  }

  // Payments in one project share an id. Older ones are matched by "Project · Payment" names.
  const cutName = n => { const i = n.lastIndexOf(' · '); return i < 0 ? [n, ''] : [n.slice(0, i), n.slice(i + 3)]; };
  const projKey = i => i.pid || (i.name.includes(' · ') ? 'n:' + cutName(i.name)[0] : i.id);
  const projItems = k => D.items.filter(i => projKey(i) === k);

  const TYPES = { project: 'Project', hourly: 'Hourly', retainer: 'Retainer', other: 'Other' };
  // Saved type wins. Entries from before types existed get a best guess.
  function typeOf(i) {
    if (i.sub) return 'other';
    if (i.rec) return 'retainer';
    if (i.type) return i.type;
    if (/ hrs? × /.test(i.note || '')) return 'hourly';
    if (/retainer/i.test(i.name)) return 'retainer';
    return i.name.includes(' · ') || /^of \$/.test(i.note || '') ? 'project' : 'other';
  }
  const typeTag = r => { const t = typeOf(r); return t === 'other' ? '' : ` <span class="inc-type ty-${t}">${TYPES[t]}</span>`; };

  function render() {
    const S = D.settings, t = totals(cur), now = ym(new Date());
    document.getElementById('inc-badge').textContent = money(t.locked) + ' / ' + money(S.goal);

    const all = monthRows(cur);
    const rowHtml = r => {
      const k = r.rec ? 'rec:' + r.rec : r.sub ? 'sub' : r.id, open = edit === k;
      return `
      <div class="inc-row${open ? ' open' : ''}" data-edit="${esc(k)}">
        <button class="nm" aria-expanded="${open}">${esc(r.name)}${r.note ? ` <span class="nt">· ${esc(r.note)}</span>` : ''}${typeTag(r)}</button>
        <select class="pill inc-chip c-${r.status}" data-status="${esc(r.id)}" aria-label="Status of ${esc(r.name)}"${edit ? ' disabled' : ''}>${statusOpts(r.status)}</select>
        <span class="amt">${money(r.amount)}</span><span class="go" aria-hidden="true">${open ? '▾' : '›'}</span>
      </div>${open ? formHtml(k) : ''}`;
    };
    const group = (k, label) => {
      const g = all.filter(r => r.status === k);
      if (!g.length) return '';
      const head = `<span class="g">${label} · ${g.length}</span><span class="amt">${money(t[k])}</span>`;
      return k === 'paid'
        ? `<button class="inc-group" data-paid aria-expanded="${showPaid}">${head}<span class="go">${showPaid ? '▾' : '▸'}</span></button>${showPaid ? g.map(rowHtml).join('') : ''}`
        : `<div class="inc-group">${head}<span class="go"></span></div>${g.map(rowHtml).join('')}`;
    };
    const rows = group('expected', 'Still owed to you') + group('pending', 'Waiting on signature') + group('planned', 'Planned') + group('paid', 'Paid');

    // Unpaid money from last month would otherwise vanish when the month flips.
    const prev = addM(now, -1), pt = totals(prev), late = pt.expected + pt.pending;
    const notice = cur === now && late > 0
      ? `<div class="inc-notice"><span>${money(late)} from ${mName(prev, true)} isn’t marked paid.</span><button class="inc-btn" data-nav="-1">Review</button></div>` : '';

    const max = Math.max(S.goal, t.locked), w = v => (v / max * 100) + '%';
    body.innerHTML = `
      <div class="inc-tabs">
        <button class="inc-arrow" data-nav="-1" aria-label="Previous month">‹</button>
        <span class="inc-tab on" style="cursor:default">${mName(cur, true)} ${cur.slice(0, 4)}</span>
        <button class="inc-arrow" data-nav="1" aria-label="Next month">›</button>
        ${cur !== now ? `<button class="inc-tab" data-nav="0">This month</button>` : ''}
      </div>
      ${notice}
      <div class="inc-top">
        <span class="inc-big">${money(t.locked)}</span> <span class="inc-sub">expected of ${money(S.goal)} goal</span>
        <div class="inc-bar"><div class="s-paid" style="width:${w(t.paid)}"></div><div class="s-expected" style="width:${w(t.expected)}"></div></div>
        <div class="inc-key">
          ${t.paid ? `<span><i class="s-paid"></i>${money(t.paid)} paid</span>` : ''}
          ${t.expected ? `<span><i class="s-expected"></i>${money(t.expected)} still owed to you</span>` : ''}
          ${t.pending ? `<span>${money(t.pending)} waiting on signature</span>` : ''}
          ${t.planned ? `<span>${money(t.planned)} planned</span>` : ''}
          ${t.freePaid ? `<span style="margin-left:auto">Set aside ${money(t.freePaid * S.taxRate)} for tax</span>` : ''}
        </div>
      </div>
      ${rows}
      <div class="inc-actions">
        <button class="inc-btn" data-edit="new">+ Add income</button>
        <button class="inc-btn" data-edit="hours">+ Hourly</button>
        <button class="inc-btn" data-edit="retainer">+ Retainer</button>
        <button class="inc-btn" data-edit="settings" style="margin-left:auto">Settings</button>
      </div>
      ${['new', 'hours', 'retainer', 'settings'].includes(edit) ? formHtml(edit) : ''}
      <div class="inc-ahead"><span>Coming up</span>${[1, 2, 3].map(n => `<button data-nav="${n}">${mName(addM(cur, n))} ${money(totals(addM(cur, n)).locked)}</button>`).join('')}</div>`;
    wire();
  }

  function monthOpts(sel) {
    const set = new Set([sel || cur]);
    for (let n = -3; n <= 9; n++) set.add(addM(cur, n));
    return [...set].sort().map(m => `<option value="${m}"${m === sel ? ' selected' : ''}>${mName(m)} ${m.slice(0, 4)}</option>`).join('');
  }
  function statusOpts(sel) { return STATUSES.map(s => `<option value="${s}"${s === sel ? ' selected' : ''}>${LABEL[s]}</option>`).join(''); }

  function payRow(p) {
    return `<div class="r pay" data-id="${p.id || ''}">
      <input class="p-label" value="${esc(p.label || '')}" placeholder="Deposit, final…" aria-label="Payment label">
      <input class="p-amt" type="number" min="0" step="any" value="${p.amount || ''}" placeholder="Amount" aria-label="Amount">
      <select class="p-month" aria-label="Month">${monthOpts(p.month || cur)}</select>
      <select class="p-status" aria-label="Status">${statusOpts(p.status || 'expected')}</select>
      <button class="inc-x" data-rmpay aria-label="Remove payment">×</button></div>`;
  }
  const buttons = (label, del) => `<div class="r"><button class="inc-btn pri" data-submit>${label}</button><button class="inc-btn" data-cancel>Cancel</button>${del ? `<button class="inc-btn inc-del" data-delete>Delete</button>` : ''}</div><div class="inc-err" id="f-err" role="alert"></div>`;

  function formHtml(k) {
    const S = D.settings;
    if (k === 'hours') return `<div class="inc-form"><div class="r">
        <input id="f-name" placeholder="Client" aria-label="Client"><input id="f-hrs" type="number" min="0" step="0.25" placeholder="Hours" aria-label="Hours">
        <input id="f-rate" type="number" min="0" value="${S.webRate}" aria-label="Hourly rate"></div>${buttons('Add')}</div>`;
    if (k === 'settings') return `<div class="inc-form">
        <div class="r"><label>Monthly goal <input id="s-goal" type="number" value="${S.goal}"></label><label>Tax % <input id="s-tax" type="number" value="${Math.round(S.taxRate * 100)}"></label></div>
        <div class="r"><label>Sub day rate <input id="s-sub" type="number" value="${S.subRate}"></label><label>Hourly rate <input id="s-web" type="number" value="${S.webRate}"></label></div>${buttons('Save')}</div>`;
    if (k === 'sub') return `<div class="inc-form"><div class="r"><label>Days in ${mName(cur, true)} <input id="f-days" type="number" min="0" step="0.5" value="${D.subDays[cur] || 0}"></label></div>${buttons('Save')}</div>`;
    if (k === 'retainer' || k.startsWith('rec:')) {
      const r = D.recurring.find(x => 'rec:' + x.id === k), v = r || { name: '', note: '', amount: '', from: cur, freelance: true };
      return `<div class="inc-form">
        <div class="r"><input id="f-name" value="${esc(v.name)}" placeholder="Retainer name" aria-label="Retainer name"><label><input id="f-free" type="checkbox"${v.freelance ? ' checked' : ''}> Set aside tax</label></div>
        <div class="r"><input id="f-note" value="${esc(v.note || '')}" placeholder="Note (optional)" aria-label="Note"></div>
        <div class="r"><label>Monthly amount <input id="f-amt" type="number" min="0" step="any" value="${r ? rateFor(r, cur) : ''}"${r ? ` data-was="${rateFor(r, cur)}"` : ''}></label>
          <label id="f-since-wrap" hidden>New amount from <select id="f-since">${monthOpts(cur)}</select></label></div>
        <div class="r"><label>Starts <select id="f-from">${monthOpts(v.from)}</select></label><label>Ends <select id="f-to"><option value="">ongoing</option>${monthOpts(v.to || null)}</select></label></div>${buttons(r ? 'Save' : 'Add', !!r)}</div>`;
    }
    const it = D.items.find(i => i.id === k), list = it ? projItems(projKey(it)).sort((a, b) => a.month < b.month ? -1 : a.month > b.month ? 1 : 0) : [];
    return `<div class="inc-form">
        <div class="r"><input id="f-name" value="${it ? esc(cutName(it.name)[0]) : ''}" placeholder="Client or project" aria-label="Client or project"><select id="f-type" aria-label="Type">${Object.keys(TYPES).map(t => `<option value="${t}"${t === (it ? typeOf(it) : 'project') ? ' selected' : ''}>${TYPES[t]}</option>`).join('')}</select><label><input id="f-free" type="checkbox"${!it || it.freelance ? ' checked' : ''}> Set aside tax</label></div>
        <div id="f-pays">${it ? list.map(i => payRow({ id: i.id, label: cutName(i.name)[1], amount: i.amount, month: i.month, status: i.status })).join('') : payRow({})}</div>
        <div class="r"><button class="inc-btn" data-addpay>+ Another payment</button></div>${buttons(it ? 'Save' : 'Add', !!it)}</div>`;
  }

  function wire() {
    const on = (sel, fn) => body.querySelectorAll(sel).forEach(b => b.onclick = e => { e.stopPropagation(); fn(b); });
    on('[data-nav]', b => { const n = +b.dataset.nav; cur = n === 0 ? ym(new Date()) : addM(cur, n); edit = null; render(); });
    on('[data-edit]', b => {
      edit = edit === b.dataset.edit ? null : b.dataset.edit; render();
      const f = body.querySelector('.inc-form'); if (f) f.scrollIntoView({ block: 'nearest' });
    });
    body.querySelectorAll('[data-status]').forEach(b => {
      b.onclick = e => e.stopPropagation();
      b.onchange = () => {
        const id = b.dataset.status;
        if (id.includes(':')) D.recurStatus[id] = b.value;
        else D.items.find(i => i.id === id).status = b.value;
        save(); render();
      };
    });
    on('[data-paid]', () => { showPaid = !showPaid; edit = null; render(); });
    const wirePays = () => on('[data-rmpay]', b => b.closest('.pay').remove());
    wirePays();
    on('[data-addpay]', () => {
      const last = [...body.querySelectorAll('.pay')].pop();
      const month = last ? addM(last.querySelector('.p-month').value, 1) : cur, status = last ? last.querySelector('.p-status').value : 'expected';
      body.querySelector('#f-pays').insertAdjacentHTML('beforeend', payRow({ month, status: status === 'paid' ? 'expected' : status }));
      wirePays();
    });
    on('[data-cancel]', () => { edit = null; render(); });
    on('[data-submit]', () => submit(edit));
    const amtIn = body.querySelector('#f-amt[data-was]');
    if (amtIn) amtIn.oninput = () => { body.querySelector('#f-since-wrap').hidden = +amtIn.value === +amtIn.dataset.was; };
    on('[data-delete]', () => {
      if (edit.startsWith('rec:')) {
        const r = D.recurring.find(x => 'rec:' + x.id === edit);
        if (!confirm(`Delete ${r.name} from every month, including past ones? To keep the history, cancel and set an end month instead.`)) return;
        D.recurring = D.recurring.filter(x => x !== r); edit = null; save(); render(); return;
      }
      const it = D.items.find(i => i.id === edit), list = projItems(projKey(it));
      if (!confirm(`Delete ${cutName(it.name)[0]}${list.length > 1 ? ` and all ${list.length} payments` : ''}?`)) return;
      D.items = D.items.filter(i => !list.includes(i)); edit = null; save(); render();
    });
  }

  function submit(k) {
    const $ = s => body.querySelector(s), err = m => { $('#f-err').textContent = m; };
    if (k === 'hours') {
      const hrs = +$('#f-hrs').value, rate = +$('#f-rate').value;
      if (!(hrs > 0)) return err('Enter the hours first.');
      D.items.push({ id: uid(), name: $('#f-name').value.trim() || 'Web work', note: `${hrs} hrs × ${money(rate)}`, amount: hrs * rate, month: cur, status: 'expected', type: 'hourly', freelance: true });
    } else if (k === 'settings') {
      const S = D.settings;
      S.goal = +$('#s-goal').value || S.goal; S.subRate = +$('#s-sub').value || S.subRate; S.webRate = +$('#s-web').value || S.webRate;
      if ($('#s-tax').value !== '') S.taxRate = +$('#s-tax').value / 100;
    } else if (k === 'sub') {
      D.subDays[cur] = Math.max(0, +$('#f-days').value || 0);
    } else if (k === 'retainer' || k.startsWith('rec:')) {
      const old = D.recurring.find(x => 'rec:' + x.id === k), r = old || { id: uid() };
      const name = $('#f-name').value.trim(), amt = +$('#f-amt').value, from = $('#f-from').value, to = $('#f-to').value;
      if (!name) return err('Add a name first.');
      if (!(amt > 0)) return err('Enter a monthly amount.');
      if (to && to < from) return err('The end month is before the start month.');
      if (!old) { r.amount = amt; D.recurring.push(r); }
      else if (amt !== rateFor(r, cur)) {
        // New amount applies from the chosen month on; earlier months keep the old one.
        const since = $('#f-since').value;
        if (since <= from) { r.amount = amt; r.rates = []; }
        else r.rates = (r.rates || []).filter(x => x.from < since).concat({ from: since, amount: amt });
      }
      Object.assign(r, { name, note: $('#f-note').value.trim(), from, to: to || undefined, freelance: $('#f-free').checked });
    } else {
      const name = $('#f-name').value.trim(), freelance = $('#f-free').checked, type = $('#f-type').value;
      const pays = [...body.querySelectorAll('.pay')].map(r => ({ id: r.dataset.id, label: r.querySelector('.p-label').value.trim(), amount: +r.querySelector('.p-amt').value, month: r.querySelector('.p-month').value, status: r.querySelector('.p-status').value }));
      if (!name) return err('Add a name first.');
      if (!pays.length) return err('Keep at least one payment, or use Delete.');
      if (pays.some(p => !(p.amount > 0))) return err('Every payment needs an amount.');
      const it = D.items.find(i => i.id === k), old = it ? projItems(projKey(it)) : [];
      const sum = a => a.reduce((n, p) => n + p.amount, 0);
      // Keep a saved contract total ("of $3,000") and shift it only by what changed here.
      const was = old.map(i => /^of \$([\d,]+)$/.exec(i.note || '')).find(Boolean);
      const total = was ? +was[1].replace(/,/g, '') + sum(pays) - sum(old) : sum(pays);
      const pid = (it && it.pid) || uid();
      const next = pays.map(p => {
        const o = old.find(i => i.id === p.id);
        let note = o && !/^of \$/.test(o.note || '') && o.amount === p.amount ? o.note : '';
        if (!note && Math.round(total) > Math.round(p.amount)) note = `of ${money(total)}`;
        return { id: p.id || uid(), pid, name: p.label ? `${name} · ${p.label}` : name, note, amount: p.amount, month: p.month, status: p.status, type, freelance };
      });
      D.items = D.items.filter(i => !old.includes(i)).concat(next);
    }
    edit = null; save(); render();
  }

  load();
})();
