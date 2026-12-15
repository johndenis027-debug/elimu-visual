/* Elimu Visual account client: Supabase sign-in (Google or email code) and RPC calls, no external libraries. */
(() => {
  const C = window.ELIMU_CONFIG || {};
  const enabled = !!(C.supabaseUrl && C.anonKey);
  const KEY = 'ev:session';
  const isTWA = (() => {
    try {
      if (document.referrer.startsWith('android-app://') || new URLSearchParams(location.search).has('twa')) sessionStorage.setItem('ev:twa', '1');
      return sessionStorage.getItem('ev:twa') === '1';
    } catch (e) { return false }
  })();

  let session = null;
  try { session = JSON.parse(localStorage.getItem(KEY)) } catch (e) {}
  const save = s => { session = s; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY) } catch (e) {} };
  const fromToken = j => ({
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000,
    email: j.user && j.user.email || (session && session.email) || ''
  });

  async function api(path, opt = {}) {
    const r = await fetch(C.supabaseUrl + path, {
      method: opt.method || 'GET',
      headers: Object.assign({ apikey: C.anonKey, 'Content-Type': 'application/json' }, opt.headers || {}),
      body: opt.body
    });
    const text = await r.text();
    let j = null;
    try { j = text ? JSON.parse(text) : null } catch (e) {}
    if (!r.ok) {
      const err = new Error((j && (j.msg || j.message || j.error_description || j.error)) || 'HTTP ' + r.status);
      err.status = r.status;
      throw err;
    }
    return j;
  }

  let refreshing = null;
  async function accessToken() {
    if (!session) return null;
    if (Date.now() < session.expires_at - 60000) return session.access_token;
    if (!refreshing) {
      refreshing = api('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', body: JSON.stringify({ refresh_token: session.refresh_token })
      }).then(j => save(fromToken(j))).catch(e => { if (e.status >= 400 && e.status < 500) save(null) }).finally(() => { refreshing = null });
    }
    await refreshing;
    return session && session.access_token;
  }

  async function rpc(fn, args) {
    const t = await accessToken();
    return api('/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + (t || C.anonKey) },
      body: JSON.stringify(args || {})
    });
  }

  const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  async function signInGoogle() {
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
    const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    sessionStorage.setItem('ev:pkce', verifier);
    const back = location.origin + location.pathname;
    location.href = C.supabaseUrl + '/auth/v1/authorize?' + new URLSearchParams({
      provider: 'google', redirect_to: back, code_challenge: challenge, code_challenge_method: 's256'
    });
  }

  async function finishRedirect() {
    const q = new URLSearchParams(location.search);
    const code = q.get('code');
    const verifier = sessionStorage.getItem('ev:pkce');
    if (!code || !verifier) return false;
    sessionStorage.removeItem('ev:pkce');
    history.replaceState(null, '', location.pathname);
    try {
      const j = await api('/auth/v1/token?grant_type=pkce', { method: 'POST', body: JSON.stringify({ auth_code: code, code_verifier: verifier }) });
      save(fromToken(j));
      return true;
    } catch (e) { return false }
  }

  const sendCode = email => api('/auth/v1/otp', { method: 'POST', body: JSON.stringify({ email, create_user: true }) });
  async function verifyCode(email, token) {
    const j = await api('/auth/v1/verify', { method: 'POST', body: JSON.stringify({ type: 'email', email, token }) });
    save(fromToken(j));
  }
  async function signOut() {
    const t = session && session.access_token;
    save(null);
    if (t) { try { await api('/auth/v1/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + t } }) } catch (e) {} }
  }

  window.Acct = {
    enabled, isTWA, rpc, signInGoogle, finishRedirect, sendCode, verifyCode, signOut,
    get signedIn() { return !!session },
    get email() { return session ? session.email : '' }
  };
})();
