// Manavea opens step by step. The website follows the same list of modules as the app (Admin › Modules in the app),
// so when a module is switched on there, it appears here too, with no change to the website.
//   - sections, cards, menu items and buttons of a module that is not open are hidden ([data-module] or by their link)
//   - a page of a module that is not open (Hope, Market, Tutors, From abroad) shows a short "not open yet" note
//   - the home page shows the open launch parts and a "Coming soon" band
// If the list cannot be read (offline), nothing is hidden: the app and its database still decide what opens.
(() => {
  'use strict';
  const cfg = window.LDF_CONFIG || {};
  const API = cfg.api || {};
  const APP = cfg.appUrl || 'https://manavea-platform.vercel.app/';
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // website pages and app addresses -> module
  const PAGE = { 'hope.html': 'hope', 'market.html': 'market', 'abroad.html': 'hope', 'tutors.html': 'coaching' };
  const ROUTE = {
    give: 'hope', supporters: 'hope', sponsor: 'hope', batch: 'hope', mothers: 'hope', school: 'hope', leader: 'hope', abroad: 'hope', report: 'hope',
    market: 'market', shop: 'market', nb: 'market', mk: 'market', tutors: 'coaching', tuition: 'coaching', tutoring: 'coaching',
    workshops: 'workshops', counselling: 'counselling', wellbeing: 'wellbeing', steps: 'wellbeing', fun: 'fun', roots: 'roots', raise: 'raise',
    projects: 'projects', orgs: 'organisations', org: 'organisations', partners: 'organisations', partner: 'organisations', csr: 'organisations',
    open: 'finance', plans: 'finance', premium: 'finance', experiences: 'experiences', director: 'administration',
  };
  // live numbers on the website that belong to a module
  const FN = { home_showcase: 'hope', open_batches_public: 'hope', supporters_wall: 'hope', public_map: 'hope', public_hope_prices: 'hope',
    market_browse: 'market', public_coaches: 'coaching', community_workshops: 'workshops', public_partner_list: 'organisations', open_finance: 'finance' };

  let list = null;
  const ready = fetch(`${API.url}/rest/v1/rpc/modules_public`, { method: 'POST', headers: { apikey: API.key, 'Content-Type': 'application/json' }, body: '{}' })
    .then((r) => (r.ok ? r.json() : null)).then((l) => { list = Array.isArray(l) ? l : null; return list; }).catch(() => null);
  const info = (k) => (list || []).find((m) => m.key === k);
  const open = (k) => { const m = info(k); return !k || !m || !!m.open; };

  function moduleOfLink(href) {
    if (!href) return null;
    try {
      const u = new URL(href, location.href);
      if (u.origin === location.origin) return PAGE[u.pathname.split('/').pop()] || null;
      if (!href.startsWith(APP)) return null;
      const seg = (u.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || '').toLowerCase();
      return ROUTE[seg] || null;
    } catch { return null; }
  }
  const hide = (el) => { if (el && !el.hidden) { el.hidden = true; el.setAttribute('data-release-hidden', ''); } };
  function sweep(root) {
    if (!list) return;
    root.querySelectorAll('[data-module]').forEach((el) => { if (!open(el.dataset.module)) hide(el); });
    root.querySelectorAll('a[href]').forEach((a) => {
      const k = moduleOfLink(a.getAttribute('href'));
      if (!k || open(k)) return;
      // a card or list item that leads there goes; a plain link in a sentence stays (the app explains)
      const box = a.closest('article, li, .card');
      if (box) hide(box);
      else if (a.matches('.button, .nav-cta') || a.closest('nav, footer, .actions')) hide(a);
    });
  }

  function closedPage(k) {
    const main = document.querySelector('main');
    const m = info(k);
    if (!main || !m) return;
    main.innerHTML = `<section class="section release-closed"><div class="container"><div class="soon-card big">
      <span class="soon-ic" aria-hidden="true">${esc(m.coming_soon ? m.icon : '🌱')}</span>
      <p class="soon-tag">${m.coming_soon ? 'Coming soon' : 'Not open yet'}</p>
      <h1>${esc(m.name)}</h1>
      <p>Manavea opens step by step, so every part works well and safely before it grows. ${esc(m.name)} is not open yet.</p>
      <p>For now you can learn, join your class, use Pathfinder and share in the Community Feed.</p>
      <div class="actions"><a class="button button-primary" href="index.html">Back to home</a><a class="button button-secondary" href="${esc(APP)}" target="_blank" rel="noopener noreferrer">Open the app</a></div>
    </div></div></section>`;
    document.title = `${m.name} · not open yet · Manavea`;
  }

  function comingSoon() {
    const box = document.querySelector('[data-release="soon"]');
    if (!box) return;
    const soon = (list || []).filter((m) => m.coming_soon && !m.open);
    if (!soon.length) { hide(box.closest('section')); return; }
    box.innerHTML = soon.map((m) => `<article class="soon-card"><span class="soon-ic" aria-hidden="true">${esc(m.icon)}</span><div>
      <p class="soon-tag">Coming soon</p><h3>${esc(m.name)}</h3><p>${esc(m.blurb)}</p>
      <a class="button button-secondary" href="${esc(APP)}#/login?next=${encodeURIComponent('#/home')}" target="_blank" rel="noopener noreferrer">🔔 Tell me when it opens</a></div></article>`).join('');
  }

  // live.js asks here before reading numbers that belong to a module
  window.MANAVEA_RELEASE = { ready, open, linkOpen: (href) => open(moduleOfLink(href)), fnOpen: async (fn) => { await ready; return open(FN[fn]); } };

  const dom = new Promise((r) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, { once: true }) : r()));
  Promise.all([ready, dom]).then(() => {
    if (!list) return;
    document.documentElement.classList.add('release-on');
    const page = PAGE[location.pathname.split('/').pop()];
    if (page && !open(page)) closedPage(page);
    comingSoon();
    sweep(document);
    // header, footer and live cards are drawn after this: check them as they arrive
    new MutationObserver((ms) => { for (const m of ms) m.addedNodes.forEach((n) => { if (n.nodeType === 1) sweep(n.parentElement || n); }); })
      .observe(document.body, { childList: true, subtree: true });
  });
})();
