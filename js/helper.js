// The Manavea Helper on the website: the same chat as in the app (same AI, same built-in answers, same look).
// Visitors are not signed in, so the AI answers within daily limits (db/239: about 10 questions a day per device).
// Built-in answers work always, also when the AI is busy or the limit is reached.
// Answers follow the module list (release.js): the Helper never sends people to a part that is not open.
(() => {
  'use strict';
  const cfg = window.LDF_CONFIG || {};
  const API = cfg.api || {};
  const APP = (cfg.appUrl || 'https://manavea-platform.vercel.app/').replace(/\/?$/, '/');
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const open_ = (k) => !k || !window.MANAVEA_RELEASE || window.MANAVEA_RELEASE.open(k);
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
  let device = store.get('mv.helper.device');
  if (!device) { device = 'w-' + (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)); store.set('mv.helper.device', device); }

  const T = {
    title: 'Manavea Helper', ask: 'Ask me', ph: 'Ask a question…', open: 'Open', close: 'Close', send: 'Send',
    hello: 'Hi! I am the Manavea Helper. Ask me about learning, classes, the community feed, Pathfinder or how to join.',
    note: 'Answers come from Manavea’s AI helper. Please do not share personal details.',
    listen: 'Listen', readAloud: 'Read answers aloud', speakQ: 'Speak your question', listening: 'Listening…', micBlocked: 'The microphone is blocked. Allow it in your browser, or type your question.',
    dunno: 'I am not sure about that one. You can see all the ways to take part here:', joinPage: 'See how to join',
    closed: 'That part of Manavea is not open yet. Manavea opens step by step, so every part works well and safely first. For now you can learn, join your class, use Pathfinder and share in the Community Feed.',
  };
  const CHIPS = ['I have a problem I need help thinking through', 'How do I join my class?', 'Is learning free?', 'What is the Community Feed?', 'What is coming soon?'];
  // built-in answers: the same as the app's (js/assistant.js), with links into the app
  const FAQ = [
    [/^\s*(hi+|hello+|hey+|hiya|good (morning|afternoon|evening)|ayubowan|vanakkam|ආයුබෝවන්|வணக்கம்)\W*$/i, 'Hello, lovely to meet you! Ask me about learning, classes, the Community Feed or joining Manavea.', '#/join'],
    [/^\s*(thanks?|thank you|ok(ay)?|great|cool)\W*$/i, 'You are welcome! Ask me anything else about Manavea.', '#/home'],
    [/registered|registration|legit|genuine|real charity|trust|scam|safe to|audit|transparen/i, 'Manavea keeps an audit log and keeps families’ details private. We only share a registration number once it is confirmed, so please check the Contact page or ask us directly.', 'contact.html'],
    [/what is (ldf|manavea)|who are you|about (ldf|manavea)|about you|mission|vision|values|founded|religio|politic|buddh|muslim|christian|hindu/i, 'Manavea is a community-development initiative built on genuine humanity: every person has value and something to contribute, whatever their religion, politics or means. We share knowledge, support people with dignity and help everyone grow together.', 'about.html'],
    [/contact|e-?mail|phone|facebook|instagram|whatsapp|linkedin|social|address|where are you/i, 'You can e-mail us, follow our social pages or send a message on the Contact page.', 'contact.html'],
    [/privacy|terms|polic|safeguard|refund|delete.*account|data/i, 'Our Privacy, Terms, Child safeguarding and Community rules are written in plain language.', '#/policies/privacy'],
    [/donat|give|packag|hope|dana|පරිත්|நன்கொடை/i, 'Manavea Hope turns gifts into food packages for families, with proof photos when they are delivered.', '#/give', 'hope'],
    [/class|classroom|teacher|homework|පන්ති|வகுப்பு/i, 'In Smart Classroom you join your class with a code from your teacher, hand in work and see your progress.', '#/classes', 'classroom'],
    [/coming soon|when.*open|not open|experiences|opening/i, 'Manavea opens step by step. Manavea Experiences is coming soon: on the home page, tap “Tell me when it opens”.', 'index.html'],
    [/tutor|coach|stuck|help.*lesson|පුහුණු|பயிற்/i, 'Coaches approved by Manavea tutor online, and every course has an AI Coach.', '#/tutors', 'coaching'],
    [/problem|worried|worry|stress|decide|decision|what (should|do) i do|don.?t know what to do|confus|lost my|failed|sad\b|family (issue|fight|problem)/i, 'That sounds hard, and you do not have to work it out alone. Pathfinder asks you a few questions, explores many possible paths and shows the ones that fit you best. If you are in danger, please call 1926 (24 hours) or 119 first.', '#/pathfinder'],
    [/learn|course|certif|free|lesson|study|ඉගෙන|கற்/i, 'Many courses are free and some are paid (the price is shown first). Courses give certificates, and every course has an AI Coach that answers your questions.', '#/learn'],
    [/partner|company|organi[sz]ation|sponsor|හවුල්|கூட்டாள/i, 'Companies, schools and groups can register as a partner on the Join page.', '#/join', 'organisations'],
    [/shop|store|market|sell|buy/i, 'Local shops can register on the Join page.', '#/join', 'market'],
    [/feed|post|stor(y|ies)|share|photo/i, 'The Community Feed is where members share posts, stories and good news. Be kind: every post follows Manavea’s rules.', '#/everyone', 'feed'],
    [/volunt|join|sign ?up|register|ස්වේච්/i, 'Everyone can take part! Join free in the app to learn, join your class and share in the community.', '#/join'],
    [/message|chat|talk/i, 'Members aged 18 and over can message each other from the Messages page.', '#/messages'],
  ];
  const linkFor = (h) => (h.startsWith('#/') ? APP + h : h);
  const aTag = (h, text) => `<a href="${esc(linkFor(h))}"${h.startsWith('#/') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(text)}</a>`;
  function faq(q) {
    const hit = FAQ.find(([re]) => re.test(q));
    if (hit && hit[3] && !open_(hit[3])) return `${esc(T.closed)} ${aTag('#/learn', 'Start learning')}`;
    return hit ? `${esc(hit[1])} ${aTag(hit[2], T.open)}` : `${esc(T.dunno)} ${aTag('#/join', T.joinPage)}`;
  }
  // only our own safe formatting: **bold** and [text](#/page) links (opened in the app)
  const fmt = (txt) => esc(txt).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    // a link to a part that is not open (yet) is shown as plain text: the Helper never sends people there
    .replace(/\[([^\]]+)\]\((#\/[\w/#?=&.-]*)\)/g, (m, t, h) => (window.MANAVEA_RELEASE && !window.MANAVEA_RELEASE.linkOpen(APP + h) ? t
      : `<a href="${esc(APP + h)}" target="_blank" rel="noopener noreferrer">${t}</a>`)).replace(/\n/g, '<br>');
  // speak your question (where the browser can: Chrome, Edge, Safari)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false;
  function listen() {
    const btn = root.querySelector('.mh-mic'), inp = root.querySelector('.mh-in');
    if (listening && rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = 'en-GB'; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onstart = () => { listening = true; btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); inp.placeholder = T.listening; };
    rec.onresult = (e) => { inp.value = Array.from(e.results).map((r) => r[0].transcript).join(' '); };
    rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') add('ai', esc(T.micBlocked)); };
    rec.onend = () => {
      listening = false; btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false'); inp.placeholder = T.ph;
      const q = inp.value.trim(); if (q.length >= 2) { inp.value = ''; spoken = true; ask(q); }
    };
    try { rec.start(); } catch { /* already listening */ }
  }
  let spoken = false;

  let root, log, isOpen = false, busyNow = false;
  const hist = [];
  // read an answer aloud (the same as the app's Listen button)
  function speak(el) {
    if (!('speechSynthesis' in window) || !el) return;
    const c = el.cloneNode(true); c.querySelectorAll('button').forEach((b) => b.remove());
    const txt = c.textContent.replace(/\s+/g, ' ').trim(); if (!txt) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt.slice(0, 1500)); u.lang = 'en-GB';
    const v = window.speechSynthesis.getVoices().find((x) => /^en-GB/i.test(x.lang)) || window.speechSynthesis.getVoices().find((x) => /^en/i.test(x.lang)); if (v) u.voice = v;
    window.speechSynthesis.resume(); window.speechSynthesis.speak(u);
  }
  const add = (role, html) => { log.insertAdjacentHTML('beforeend', `<div class="mh-m ${role}">${html}</div>`); log.scrollTop = log.scrollHeight; return log.lastElementChild; };

  async function ask(q) {
    q = String(q || '').trim();
    if (busyNow || q.length < 2) return;
    busyNow = true;
    add('me', esc(q));
    const wait = add('ai', '<span class="mh-dots"><i></i><i></i><i></i></span>');
    let out = '';
    try {
      const res = await fetch(`${API.url}/functions/v1/ldf-assistant`, {
        method: 'POST', headers: { apikey: API.key, 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
        body: JSON.stringify({ message: q.slice(0, 600), source: 'web', device, page: 'website:' + location.pathname.split('/').pop(), history: hist.slice(-6), stream: true }),
      });
      if (!res.ok || !/ndjson/.test(res.headers.get('content-type') || '') || !res.body) {
        const o = await res.json().catch(() => ({}));
        if (o && o.reply) out = fmt(o.reply);
        else throw Object.assign(new Error(o.error || 'busy'), { limit: !!o.limit });
      } else {
        const reader = res.body.getReader(), dec = new TextDecoder();
        let buf = '', all = '', last = null;
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
            if (!line) continue;
            let o; try { o = JSON.parse(line); } catch { continue; }
            if (typeof o.t === 'string') { all += o.t; wait.innerHTML = fmt(all); log.scrollTop = 1e6; } else last = o;
          }
        }
        if (!last || last.error || !last.reply) throw new Error((last && last.error) || 'busy');
        out = fmt(last.reply);
        hist.push({ role: 'user', text: q }, { role: 'assistant', text: last.reply });
      }
    } catch (e) {
      // the AI is busy, offline or the day's questions are used up: the built-in answer still helps
      out = (e && e.limit ? `${esc(e.message)}<br><br>` : '') + faq(q);
    }
    wait.innerHTML = out + ('speechSynthesis' in window ? `<button type="button" class="mh-hear" data-hear="1" aria-label="${T.listen}">🔊 ${T.listen}</button>` : '');
    if (spoken || store.get('mv.helper.speak') === '1') { speak(wait); spoken = false; }
    log.scrollTop = 1e6;
    busyNow = false;
  }

  function setOpen(v) {
    isOpen = v;
    if (!v) { try { if (rec && listening) rec.stop(); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch { /* ignore */ } }
    root.querySelector('.mh-panel').hidden = !v;
    root.querySelector('.mh-fab').setAttribute('aria-expanded', String(v));
    document.body.classList.toggle('mh-open', v);
    if (v) {
      if (!log.children.length) {
        add('ai', esc(T.hello));
        root.querySelector('.mh-chips').innerHTML = CHIPS.map((c) => `<button type="button" class="mh-chip" data-q="${esc(c)}">${esc(c)}</button>`).join('');
      }
      root.querySelector('.mh-in').focus();
    } else root.querySelector('.mh-fab').focus();
  }

  function mount() {
    if (document.getElementById('mh-root')) return;
    root = document.createElement('div');
    root.id = 'mh-root';
    root.innerHTML = `<button type="button" class="mh-fab" aria-label="${T.title}" aria-expanded="false" aria-controls="mh-panel"><img src="icons/mark.png" alt="" width="34" height="34" onerror="this.style.display='none'"><span class="mh-tip">${T.ask}</span></button>
      <section class="mh-panel" id="mh-panel" role="dialog" aria-label="${T.title}" hidden>
        <header><b><span class="mh-av mh-guide" aria-hidden="true"><img src="icons/guide-face.png" alt="" width="34" height="34"></span> ${T.title}</b><button type="button" class="mh-x" aria-label="${T.close}">✕</button></header>
        <div class="mh-log" aria-live="polite"></div><div class="mh-chips"></div>
        <form class="mh-form" autocomplete="off"><label class="mh-sr" for="mh-in">${T.ph}</label><input id="mh-in" class="mh-in" maxlength="600" placeholder="${T.ph}" required>
          ${SR ? `<button type="button" class="mh-mic" aria-pressed="false" aria-label="${T.speakQ}" title="${T.speakQ}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg></button>` : ''}
          <button class="mh-send" aria-label="${T.send}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg></button></form>
        ${'speechSynthesis' in window ? `<label class="mh-read"><input type="checkbox" class="mh-readbox" ${store.get('mv.helper.speak') === '1' ? 'checked' : ''}> 🔊 ${T.readAloud}</label>` : ''}
        <p class="mh-note">${T.note}</p>
      </section>`;
    document.body.appendChild(root);
    log = root.querySelector('.mh-log');
    root.addEventListener('click', (e) => {
      if (e.target.closest('.mh-fab')) setOpen(!isOpen);
      else if (e.target.closest('.mh-x')) setOpen(false);
      else if (e.target.closest('.mh-mic')) listen();
      else if (e.target.closest('[data-hear]')) speak(e.target.closest('.mh-m'));
      else if (e.target.closest('[data-q]')) ask(e.target.closest('[data-q]').dataset.q);
    });
    root.querySelector('.mh-readbox')?.addEventListener('change', (e) => { store.set('mv.helper.speak', e.target.checked ? '1' : '0'); if (!e.target.checked) window.speechSynthesis.cancel(); });
    root.querySelector('.mh-form').addEventListener('submit', (e) => { e.preventDefault(); const i = root.querySelector('.mh-in'); const q = i.value; i.value = ''; ask(q); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen) setOpen(false); });
    // the 3D guide's "talk" link opens this chat
    document.addEventListener('click', (e) => { const g = e.target.closest('[data-open-helper]'); if (g) { e.preventDefault(); setOpen(true); } });
    window.MANAVEA_HELPER = { open: () => setOpen(true), ask: (q) => { setOpen(true); ask(q); } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
})();
