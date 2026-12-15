/* Elimu Visual admin panel. Every action is checked again on the server, so this page only shows what an admin may do. */
(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = { tab: 'payments', filter: 'pending', settings: null, payments: [], stats: null, me: null, msg: '', err: '', otp: '', found: null, busy: false };
  const money = n => Number(n || 0).toLocaleString('en-US') + ' ' + ((A.settings && A.settings.currency) || 'TZS');
  const when = x => x ? new Date(x).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';

  async function load() {
    A.me = await Acct.rpc('my_status');
    if (!A.me || A.me.role !== 'admin') return;
    const [settings, stats, payments] = await Promise.all([
      Acct.rpc('admin_get_settings'), Acct.rpc('admin_stats'), Acct.rpc('admin_list_payments', { p_status: A.filter === 'all' ? null : A.filter })
    ]);
    Object.assign(A, { settings, stats, payments: payments || [] });
  }

  function signInView() {
    return `<div class="card" style="max-width:460px"><h2>Admin sign in</h2>
      <p><button class="btn" data-a="google">Continue with Google</button></p>
      ${A.otp ? `<form id="otpV" class="row"><label style="flex:1">Code from the email<input id="code" inputmode="numeric" autocomplete="one-time-code"></label><button class="btn">Sign in</button></form>
        <p class="small mute">Code sent to ${esc(A.otp)}</p>`
        : `<form id="otpF" class="row"><label style="flex:1">Or get a code by email<input id="email" type="email" autocomplete="email"></label><button class="btn">Send code</button></form>`}
      ${A.err ? `<p class="err">${esc(A.err)}</p>` : ''}</div>`;
  }

  function statsView() {
    const s = A.stats || {};
    const tile = (label, v) => `<div class="card stat"><span class="mute small">${label}</span><b>${esc(v)}</b></div>`;
    return `<div class="grid">${tile('Students', s.users)}${tile('On free trial', s.on_trial)}${tile('Paying now', s.paying)}${tile('Payments to check', s.pending)}${tile('Approved, last 30 days', money(s.revenue_30d))}${tile('Topics in database', s.lessons)}</div>`;
  }

  function paymentsView() {
    const rows = A.payments.map(p => `<tr><td>${when(p.created_at)}</td><td>${esc(p.email)}</td>
      <td>${esc(p.method_id)}<br><b>${esc(p.reference)}</b><br><span class="small mute">${esc(p.phone || '')}</span></td>
      <td>${esc(p.plan_id)} · ${esc(p.days)} days<br><b>${esc(money(p.amount))}</b></td>
      <td>${p.status === 'pending' ? `<div class="row"><button class="btn" data-a="approve" data-id="${esc(p.id)}">Approve</button><button class="btn red" data-a="reject" data-id="${esc(p.id)}">Reject</button></div>`
        : `${esc(p.status)}<br><span class="small mute">${when(p.reviewed_at)}${p.note ? ' · ' + esc(p.note) : ''}</span>`}</td></tr>`).join('');
    return `<div class="card"><div class="row" style="justify-content:space-between"><h2>Payments</h2>
      <select id="filter">${['pending', 'approved', 'rejected', 'all'].map(f => `<option ${A.filter === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
      <p class="small mute">Before approving, check your mobile money SMS or statement: the transaction ID and amount must match.</p>
      ${A.payments.length ? `<table><thead><tr><th>Sent</th><th>Student</th><th>Method / transaction ID</th><th>Plan</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="mute">Nothing here.</p>'}</div>`;
  }

  function settingsView() {
    const s = A.settings;
    const f = s.free || { levels: [], first_topics: 0 };
    const plan = (p, i) => `<div class="item"><div class="grid">
      <label>Plan ID (no spaces)<input data-k="plans.${i}.id" value="${esc(p.id)}"></label>
      <label>Name (English)<input data-k="plans.${i}.name_en" value="${esc(p.name_en)}"></label>
      <label>Name (Kiswahili)<input data-k="plans.${i}.name_sw" value="${esc(p.name_sw)}"></label>
      <label>Days of access<input data-k="plans.${i}.days" data-t="num" type="number" min="1" value="${esc(p.days)}"></label>
      <label>Price (${esc(s.currency)})<input data-k="plans.${i}.price" data-t="num" type="number" min="0" value="${esc(p.price)}"></label></div>
      <div><button class="btn alt" data-a="delPlan" data-i="${i}">Remove plan</button></div></div>`;
    const method = (m, i) => `<div class="item"><div class="grid">
      <label class="chk"><input type="checkbox" data-k="methods.${i}.enabled" data-t="bool" ${m.enabled ? 'checked' : ''}> Show to students</label>
      <label>Type<select data-k="methods.${i}.type"><option value="manual" selected>Mobile money / bank (you approve)</option></select></label>
      <label>Method ID (no spaces)<input data-k="methods.${i}.id" value="${esc(m.id)}"></label>
      <label>Name shown<input data-k="methods.${i}.label" value="${esc(m.label)}"></label>
      <label>Lipa Namba / account number<input data-k="methods.${i}.account_number" value="${esc(m.account_number)}"></label>
      <label>Account name<input data-k="methods.${i}.account_name" value="${esc(m.account_name)}"></label></div>
      <label>How to pay (English)<textarea data-k="methods.${i}.instructions_en">${esc(m.instructions_en)}</textarea></label>
      <label>How to pay (Kiswahili)<textarea data-k="methods.${i}.instructions_sw">${esc(m.instructions_sw)}</textarea></label>
      <div><button class="btn alt" data-a="delMethod" data-i="${i}">Remove method</button></div></div>`;
    return `<div class="card"><h2>Free trial and free content</h2><div class="grid">
      <label>Free trial length (days, for new students)<input data-k="trial_days" data-t="num" type="number" min="0" max="365" value="${esc(s.trial_days)}"></label>
      <label>Currency<input data-k="currency" value="${esc(s.currency)}"></label>
      <label>Free topics at the start of every class<input data-k="free.first_topics" data-t="num" type="number" min="0" value="${esc(f.first_topics)}"></label></div>
      <p class="small mute" style="margin:12px 0 4px">Levels that are completely free:</p>
      <div class="row">${['primary', 'olevel', 'alevel'].map(l => `<label class="chk"><input type="checkbox" data-level="${l}" ${(f.levels || []).includes(l) ? 'checked' : ''}> ${{ primary: 'Primary', olevel: 'O-level', alevel: 'A-level' }[l]}</label>`).join('')}</div></div>
      <div class="card"><h2>Plans and prices</h2>${(s.plans || []).map(plan).join('')}<button class="btn alt" data-a="addPlan">Add a plan</button></div>
      <div class="card"><h2>Payment methods</h2>
      <p class="small mute">Students pay to your number, then type the transaction ID from their SMS. You approve it under Payments and their access opens. These options appear on the website only; inside the Play Store app, Google requires Google Play Billing.</p>
      ${(s.methods || []).map(method).join('')}<button class="btn alt" data-a="addMethod">Add a payment method</button>
      <p class="small mute" style="margin-top:14px">Automatic payments (Selcom, AzamPay, ClickPesa) and Google Play Billing are connected once you have a merchant account with that provider.</p></div>
      <p><button class="btn sun" data-a="save">Save settings</button></p>`;
  }

  function usersView() {
    const u = A.found;
    return `<div class="card"><h2>Find a student</h2>
      <form id="findF" class="row"><label style="flex:1">Email<input id="findEmail" type="email"></label><button class="btn">Find</button></form>
      ${u ? (u.error ? '<p class="mute">No student with that email.</p>' : `<table><tbody>
        <tr><th>Email</th><td>${esc(u.email)}</td></tr><tr><th>Role</th><td>${esc(u.role)}</td></tr>
        <tr><th>Trial ends</th><td>${when(u.trial_ends)}</td></tr><tr><th>Paid until</th><td>${when(u.paid_until)}</td></tr>
        <tr><th>Joined</th><td>${when(u.created_at)}</td></tr></tbody></table>
        <form id="grantF" class="row" style="margin-top:10px"><label>Add days of access (negative removes)<input id="grantDays" type="number" value="30"></label><button class="btn">Update access</button></form>`) : ''}</div>`;
  }

  function render() {
    $('#who').textContent = Acct.signedIn ? Acct.email || (A.me && A.me.email) || '' : '';
    if (!Acct.enabled) { $('#main').innerHTML = '<div class="card"><p>The backend is not connected yet (config.js is empty).</p></div>'; return }
    if (!Acct.signedIn || !A.me || !A.me.signed_in) { $('#main').innerHTML = signInView(); return }
    if (A.me.role !== 'admin') {
      $('#main').innerHTML = `<div class="card"><p>This account (${esc(A.me.email)}) is not an admin.</p><button class="btn alt" data-a="signout">Sign out</button></div>`; return
    }
    const tabs = [['payments', 'Payments'], ['settings', 'Settings'], ['users', 'Students'], ['stats', 'Overview']];
    $('#main').innerHTML = `<nav>${tabs.map(([k, l]) => `<button class="btn" data-a="tab" data-v="${k}" aria-pressed="${A.tab === k}">${l}${k === 'payments' && A.stats && A.stats.pending ? ` (${esc(A.stats.pending)})` : ''}</button>`).join('')}
      <button class="btn alt" data-a="signout" style="margin-left:auto">Sign out</button></nav>
      ${A.msg ? `<p class="ok">${esc(A.msg)}</p>` : ''}${A.err ? `<p class="err">${esc(A.err)}</p>` : ''}
      ${A.tab === 'payments' ? paymentsView() : A.tab === 'settings' ? settingsView() : A.tab === 'users' ? usersView() : statsView()}`;
  }

  function collect() {
    const s = JSON.parse(JSON.stringify(A.settings));
    document.querySelectorAll('[data-k]').forEach(el => {
      const path = el.dataset.k.split('.');
      let v = el.dataset.t === 'bool' ? el.checked : el.dataset.t === 'num' ? Number(el.value) : el.value.trim();
      let o = s;
      for (let i = 0; i < path.length - 1; i++) { const k = path[i]; if (o[k] == null) o[k] = /^\d+$/.test(path[i + 1]) ? [] : {}; o = o[k] }
      o[path[path.length - 1]] = v;
    });
    if (document.querySelector('[data-level]')) {
      s.free = s.free || {};
      s.free.levels = [...document.querySelectorAll('[data-level]')].filter(x => x.checked).map(x => x.dataset.level);
    }
    return s;
  }

  function validate(s) {
    const idOk = x => /^[a-z0-9_-]{2,30}$/.test(x);
    if (!(s.trial_days >= 0 && s.trial_days <= 365)) return 'Trial length must be between 0 and 365 days.';
    for (const p of s.plans) { if (!idOk(p.id)) return 'Each plan ID must be 2 to 30 lowercase letters, numbers, - or _.'; if (!(p.days > 0) || !(p.price >= 0)) return 'Each plan needs days above 0 and a price.' }
    for (const m of s.methods) { if (!idOk(m.id)) return 'Each method ID must be 2 to 30 lowercase letters, numbers, - or _.'; if (m.enabled && !m.account_number) return `Add the number for "${m.label}" before showing it to students.` }
    if (new Set(s.plans.map(p => p.id)).size !== s.plans.length || new Set(s.methods.map(m => m.id)).size !== s.methods.length) return 'Plan and method IDs must be unique.';
    return '';
  }

  async function run(fn) {
    if (A.busy) return;
    A.busy = true; A.err = ''; A.msg = '';
    try { await fn() } catch (e) { A.err = e.message || 'Something went wrong.' }
    A.busy = false; render();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'google') Acct.signInGoogle();
    else if (a === 'signout') Acct.signOut().then(() => { A.me = null; render() });
    else if (a === 'tab') { if (A.tab === 'settings') A.settings = collect(); A.tab = b.dataset.v; A.msg = A.err = ''; render() }
    else if (a === 'approve' || a === 'reject') {
      const note = a === 'reject' ? prompt('Reason (optional, the student does not see this):') : '';
      if (note === null) return;
      run(async () => { const r = await Acct.rpc('admin_review_payment', { p_id: Number(b.dataset.id), p_approve: a === 'approve', p_note: note }); if (r && r.error) throw new Error('This payment was already handled.'); await load(); A.msg = a === 'approve' ? 'Approved. The student has access now.' : 'Rejected.' });
    }
    else if (a === 'addPlan') { A.settings = collect(); A.settings.plans.push({ id: 'plan' + (A.settings.plans.length + 1), name_en: '', name_sw: '', days: 30, price: 0 }); render() }
    else if (a === 'delPlan') { A.settings = collect(); A.settings.plans.splice(+b.dataset.i, 1); render() }
    else if (a === 'addMethod') { A.settings = collect(); A.settings.methods.push({ id: 'method' + (A.settings.methods.length + 1), type: 'manual', enabled: false, label: '', account_number: '', account_name: '', instructions_en: '', instructions_sw: '' }); render() }
    else if (a === 'delMethod') { A.settings = collect(); A.settings.methods.splice(+b.dataset.i, 1); render() }
    else if (a === 'save') {
      const s = collect(), bad = validate(s);
      if (bad) { A.settings = s; A.err = bad; render(); return }
      run(async () => { A.settings = await Acct.rpc('admin_save_settings', { p: s }); A.msg = 'Settings saved. Students see the changes right away.' });
    }
  });

  document.addEventListener('change', e => {
    if (e.target.id === 'filter') { A.filter = e.target.value; run(load) }
  });

  document.addEventListener('submit', e => {
    e.preventDefault();
    const id = e.target.id;
    if (id === 'otpF') run(async () => { const em = $('#email').value.trim(); await Acct.sendCode(em); A.otp = em });
    else if (id === 'otpV') run(async () => { await Acct.verifyCode(A.otp, $('#code').value.trim()); A.otp = ''; await load() });
    else if (id === 'findF') run(async () => { A.found = await Acct.rpc('admin_find_user', { p_email: $('#findEmail').value }) });
    else if (id === 'grantF') run(async () => {
      const r = await Acct.rpc('admin_grant', { p_email: A.found.email, p_days: Number($('#grantDays').value) });
      if (r && r.error) throw new Error('Student not found.');
      A.found = Object.assign({}, A.found, r); A.msg = 'Access updated.';
    });
  });

  (async () => {
    if (Acct.enabled) { await Acct.finishRedirect(); if (Acct.signedIn) { try { await load() } catch (e) { A.err = e.message } } }
    render();
  })();
})();
