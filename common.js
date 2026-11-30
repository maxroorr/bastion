// Shared helpers for the BASTION portal pages.
const CFG = window.BASTION_CONFIG;
const sb = window.supabase ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => Number(n || 0).toLocaleString('en-US');
const money = (a, c) => c === 'PKR' ? 'Rs ' + num(Math.round(a)) : '$' + Number(a || 0).toFixed(2);
const fdate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const ftime = (d) => d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
const ago = (d) => { if (!d) return 'Never'; const s = (Date.now() - Date.parse(d)) / 1000; if (s < 120) return 'Online now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' hr ago'; return Math.floor(s / 86400) + ' days ago'; };
const GATEWAY = { stripe: 'Card', nowpayments: 'USDT / Crypto', manual: 'JazzCash / Easypaisa', admin: 'Created by Admin' };
function toast(msg, kind = '') { const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 5000); }
async function api(route, body) {
  const { data: { session } } = sb ? await sb.auth.getSession() : { data: { session: null } };
  const r = await fetch(`${CFG.SUPABASE_URL}/functions/v1/bastion-api/${route}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: CFG.SUPABASE_ANON_KEY, authorization: `Bearer ${session ? session.access_token : CFG.SUPABASE_ANON_KEY}` }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j;
}
function licStatus(l) {
  if (l.status !== 'active') return '<span class="chip red">Revoked</span>';
  if (l.expires_at && Date.parse(l.expires_at) < Date.now()) return '<span class="chip amber">Expired</span>';
  if (l.is_trial) return '<span class="chip gold">Trial</span>';
  return '<span class="chip green">Active</span>';
}
const WORDMARK = '<span class="wordmark">BAST<span class="tower"></span>ON</span>';
function footer() {
  return `<div class="wrap foot"><span>© ${new Date().getFullYear()} BASTION. <a href="${CFG.LINKEDIN}" target="_blank" rel="noopener">Made by NEXORA LLC</a></span><span><a href="${CFG.WEBSITE}">nexorallc.co</a> &nbsp; <a href="account.html">My Account</a> &nbsp; <a href="mailto:${CFG.SUPPORT_EMAIL}">${CFG.SUPPORT_EMAIL}</a></span></div>`;
}
