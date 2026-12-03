/* Persa · global search
   Indexes every page of every proposition (guide + Q&A) in the browser, lazily, and
   offers one fast, Persian-aware search: words, exact "phrases", theory names, source codes. */
(() => {
  'use strict';
  const SCRIPT = document.currentScript && document.currentScript.src;
  const ROOT = new URL('../', SCRIPT || location.href);               // site root
  const PAGES = [
    { id: 'p1-guide', url: new URL('p1/guide.html', ROOT).href, kind: 'guide', prop: 'گزارهٔ ۰۱' },
    { id: 'p1-qa',    url: new URL('p1/qa.html', ROOT).href,    kind: 'qa',    prop: 'گزارهٔ ۰۱' },
    { id: 'p11-guide', url: new URL('p11/guide.html', ROOT).href, kind: 'docket', type: 'کتابچه', label: 'کتابچه', prop: 'گزارهٔ ۱۱' },
    { id: 'p11-cards', url: new URL('p11/cards.html', ROOT).href, kind: 'docket', type: 'استدلال', label: '۱۴ کارت استدلال', prop: 'گزارهٔ ۱۱' },
    { id: 'p11-qa', url: new URL('p11/qa.html', ROOT).href, kind: 'docket', type: 'پرسش و پاسخ', label: '۱۲۰ پرسش و پاسخ', prop: 'گزارهٔ ۱۱' },
    { id: 'p11-cross', url: new URL('p11/cross.html', ROOT).href, kind: 'docket', type: 'تمرین', label: '۲۲ پرسش متقابل', prop: 'گزارهٔ ۱۱' },
    { id: 'p11-scenario', url: new URL('p11/scenario.html', ROOT).href, kind: 'docket', type: 'تمرین', label: 'سناریوی تمرین', prop: 'گزارهٔ ۱۱' }
  ];
  const TYPE_COLOR = {
    'کتابچه': 'c1', 'پرسش و پاسخ': 'c2', 'تمرین': 'c3', 'نظریه': 'c4',
    'شاهد': 'c5', 'استدلال': 'c6', 'سخنرانی': 'c7', 'کارت استنادی': 'c5'
  };

  /* ---------- text helpers ---------- */
  const txt = el => (el.textContent || '').replace(/\s+/g, ' ').trim();
  const fold = s => s.toLowerCase()
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632))
    .replace(/[ً-ٰٟـ‌‍‎‏]/g, '')
    .replace(/\s+/g, ' ').trim();
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const fa = n => new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(n);
  const SKIP = '[\\u064B-\\u065F\\u0670\\u200c\\u200d]*';
  const CLASS = { 'ی': '[یيى]', 'ک': '[کك]', 'ه': '[هة]' };
  const DIG = ['0۰٠', '1۱١', '2۲٢', '3۳٣', '4۴٤', '5۵٥', '6۶٦', '7۷٧', '8۸٨', '9۹٩'];
  const charRx = ch => {
    if (CLASS[ch]) return CLASS[ch];
    const d = DIG.find(g => g.includes(ch));
    if (d) return '[' + d + ']';
    return ch.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&');
  };
  const tokenRx = tok => new RegExp([...tok].map(charRx).join(SKIP), 'gi');

  /* ---------- extraction ---------- */
  function fromGuide(doc, page) {
    const out = [];
    const tpl = {};
    doc.querySelectorAll('template[id]').forEach(t => { tpl[t.id] = txt(t.content || t); });
    const extra = card => {
      let s = '';
      card.querySelectorAll('[data-modal]').forEach(b => { if (tpl[b.dataset.modal]) s += ' ' + tpl[b.dataset.modal]; });
      return s;
    };
    const push = (type, title, text, hash, crumb, code) =>
      out.push({ type, title, text, url: page.url + (hash || ''), crumb: crumb || '', code: code || '' });

    // speech
    const speechNames = ['آغاز', 'پاسخ به حریف', 'جمع‌بندی'];
    doc.querySelectorAll('.stage-panel').forEach((p, i) => {
      const q = p.querySelector('.quote'); if (!q) return;
      push('سخنرانی', 'مسیر سخنرانی · ' + (speechNames[i] || ''), txt(q), '#session', 'مسیر جلسه');
    });
    // argument / theory / evidence cards
    const viewType = { arguments: 'استدلال', theories: 'نظریه', evidence: 'شاهد' };
    doc.querySelectorAll('.view').forEach(v => {
      const type = viewType[v.id]; if (!type) return;
      v.querySelectorAll('article.field-card').forEach(c => {
        const h = c.querySelector('h3'); if (!h) return;
        const tag = c.querySelector('.card-tag');
        const body = [...c.querySelectorAll('p')].map(txt).join(' ') + extra(c);
        push(type, txt(h), body, '#' + v.id, tag ? txt(tag) : '');
      });
    });
    // citation cards
    doc.querySelectorAll('.cite-card').forEach(c => {
      const h = c.querySelector('h3'); if (!h) return;
      const code = c.querySelector('.cite-code');
      push('کارت استنادی', txt(h), txt(c) + extra(c), '#citation-cards', 'کارت استنادی', code ? txt(code) : '');
    });
    // rehearsal questions
    doc.querySelectorAll('details.question').forEach(d => {
      const s = d.querySelector('summary'); const a = d.querySelector('.answer');
      const id = d.querySelector('.qid');
      push('تمرین', txt(s).replace(id ? txt(id) : '', '').trim(), a ? txt(a) : '', '#' + d.id, 'بانک تمرین', id ? txt(id) : '');
    });
    // chapters
    doc.querySelectorAll('section.chapter').forEach(ch => {
      const no = ch.querySelector('.chapter-number');
      const h2 = ch.querySelector('h2');
      const title = h2 ? txt(h2) : '';
      const nodes = [...ch.querySelectorAll('p,li,tr,h3,h4,blockquote')]
        .filter(n => !n.closest('details.question') && !n.closest('header'));
      const set = new Set(nodes);
      let sub = '';
      nodes.forEach(n => {
        if (/^H[34]$/.test(n.tagName)) { sub = txt(n); if (sub) push('کتابچه', title, sub, '#' + (n.id || ch.id), (no ? txt(no) : '') + ' › ' + sub); return; }
        let p = n.parentElement, nested = false;
        while (p && p !== ch) { if (set.has(p) && !/^(TBODY|THEAD|TABLE)$/.test(p.tagName)) { nested = true; break; } p = p.parentElement; }
        if (nested) return;
        const t = n.tagName === 'TR' ? [...n.children].map(txt).join(' · ') : txt(n);
        if (t.length < 3) return;
        const idEl = n.id ? n : (n.closest('[id]') || ch);
        push('کتابچه', title, t, '#' + idEl.id, (no ? txt(no) : '') + (sub ? ' › ' + sub : ''));
      });
    });
    return out;
  }

  function fromQa(doc, page) {
    const out = [];
    doc.querySelectorAll('details.qa').forEach(d => {
      const s = d.querySelector('summary'); const num = d.querySelector('.q-num');
      const sec = d.closest('.qa-section'); const sh = sec && sec.querySelector('h3');
      out.push({
        type: 'پرسش و پاسخ',
        title: txt(s).replace(num ? txt(num) : '', '').trim(),
        text: txt(d.querySelector('.qa-body') || d),
        url: page.url + '#' + d.id,
        crumb: sh ? txt(sh) : 'پرسش و پاسخ توسعه‌یافته',
        code: num ? txt(num) : ''
      });
    });
    return out;
  }

  /* گزارهٔ ۱۱: هر کارت یک نتیجه؛ بقیهٔ متن بند به بند */
  function fromDocket(doc, page) {
    const out = [];
    doc.querySelectorAll('main [data-source], main [data-guide]').forEach(n => {
      if (n.closest('details.drill, .hero') || !n.id) return;
      if (n.parentElement.closest('main [data-source], main [data-guide]:not(.section)') && !n.parentElement.closest('.section')) return;
      if (n.querySelector('[data-source], [data-guide]')) return;
      const t = txt(n); if (t.length < 3) return;
      const sec = n.closest('.section, .ref'); const h = sec && sec.querySelector('h2, h3');
      out.push({ type: page.type, title: h ? txt(h) : page.label, text: t, url: page.url + '#' + n.id, crumb: page.label, code: '' });
    });
    doc.querySelectorAll('details.drill').forEach(d => {
      const title = d.querySelector('.title'), num = d.querySelector('.number');
      const body = [d.querySelector('summary .prompt'), d.querySelector('.drill-body')].filter(Boolean).map(txt).join(' ');
      out.push({ type: page.type, title: title ? txt(title) : txt(d.querySelector('summary')), text: body || txt(d), url: page.url + '#' + d.id, crumb: page.label, code: num ? txt(num) : '' });
    });
    return out;
  }

  /* ---------- index ---------- */
  let index = null, loading = null;
  const build = () => loading || (loading = Promise.all(PAGES.map(async pg => {
    const html = await (await fetch(pg.url, { cache: 'force-cache' })).text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const items = pg.kind === 'guide' ? fromGuide(doc, pg) : pg.kind === 'docket' ? fromDocket(doc, pg) : fromQa(doc, pg);
    items.forEach(it => { it.prop = pg.prop; it.ft = fold(it.title); it.fb = fold(it.text + ' ' + it.code + ' ' + it.crumb); it.page = pg.id; });
    return items;
  })).then(parts => { index = parts.flat(); return index; }));

  /* ---------- querying ---------- */
  function parseQuery(raw) {
    const phrases = []; const rest = raw.replace(/["«»“”]([^"«»“”]+)["«»“”]/g, (_, p) => { phrases.push(fold(p)); return ' '; });
    const tokens = fold(rest).split(' ').filter(Boolean);
    return { phrases, tokens, all: [...phrases, ...tokens], raw };
  }
  function run(q) {
    if (!q.all.length) return [];
    const res = [];
    for (const it of index) {
      let score = 0, ok = true;
      for (const w of q.all) {
        const inT = it.ft.includes(w), inB = it.fb.includes(w);
        if (!inT && !inB) { ok = false; break; }
        score += inT ? 12 : 0;
        if (inB) { let c = 0, p = -1; while ((p = it.fb.indexOf(w, p + 1)) !== -1 && c < 5) c++; score += c; }
        if (it.ft === w) score += 20;
      }
      if (!ok) continue;
      if (q.all.length > 1) { const joined = q.tokens.join(' '); if (joined && (it.ft.includes(joined) || it.fb.includes(joined))) score += 15; }
      if (it.code && q.all.some(w => fold(it.code) === w)) score += 40;
      if (it.type === 'پرسش و پاسخ' || it.type === 'استدلال' || it.type === 'نظریه') score += 2;
      res.push({ it, score });
    }
    return res.sort((a, b) => b.score - a.score).map(r => r.it);
  }
  const highlight = (s, rxs) => { let h = esc(s); rxs.forEach(r => { h = h.replace(r, m => '<mark>' + m + '</mark>'); }); return h; };
  const snippet = (text, rxs) => {
    let pos = -1;
    for (const r of rxs) { r.lastIndex = 0; const m = r.exec(text); if (m && (pos === -1 || m.index < pos)) pos = m.index; }
    const start = Math.max(0, (pos < 0 ? 0 : pos) - 55);
    const end = Math.min(text.length, start + 190);
    return (start > 0 ? '… ' : '') + highlight(text.slice(start, end), rxs) + (end < text.length ? ' …' : '');
  };

  /* ---------- UI ---------- */
  const css = `
  .gs-back{position:fixed;inset:0;z-index:200;background:rgba(6,20,17,.62);backdrop-filter:blur(3px);display:none;align-items:flex-start;justify-content:center;padding:6vh 1rem 1rem}
  .gs-back.open{display:flex}
  .gs-box{width:min(46rem,100%);max-height:86vh;display:flex;flex-direction:column;background:#fffefa;color:#142e2a;border:1px solid #cfdcd3;border-radius:1.1rem;box-shadow:0 30px 90px rgba(0,0,0,.45);overflow:hidden;font-family:'Vazirmatn Embedded',Vazirmatn,Tahoma,sans-serif}
  .gs-top{display:flex;align-items:center;gap:.6rem;padding:.8rem 1rem;border-bottom:1px solid #dde6df}
  .gs-top svg{flex:none;color:#4b625b}
  .gs-input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:inherit;font-size:1.05rem;color:inherit;padding:.3rem 0}
  .gs-input::placeholder{color:#7a8f88}
  .gs-esc{flex:none;font-size:.72rem;padding:.1rem .45rem;border:1px solid #cfdcd3;border-radius:.35rem;color:#4b625b;background:#eef3ee;cursor:pointer}
  .gs-chips{display:flex;gap:.4rem;flex-wrap:wrap;padding:.6rem 1rem;border-bottom:1px solid #e6ece7}
  .gs-chip{border:1px solid #cfdcd3;background:#f3f7f2;color:#35524a;font:inherit;font-size:.78rem;font-weight:700;padding:.15rem .7rem;border-radius:2rem;cursor:pointer}
  .gs-chip[aria-pressed=true]{background:#0f5245;border-color:#0f5245;color:#fff}
  .gs-chip i{font-style:normal;opacity:.75;margin-inline-start:.3rem;font-variant-numeric:tabular-nums}
  .gs-list{overflow:auto;padding:.4rem;margin:0;list-style:none;flex:1}
  .gs-item a{display:block;text-decoration:none;color:inherit;padding:.65rem .8rem;border-radius:.7rem;border:1px solid transparent}
  .gs-item a:hover,.gs-item a.on{background:#e9f3ed;border-color:#bcd6c9}
  .gs-meta{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin-bottom:.15rem;font-size:.74rem;color:#5a6f68}
  .gs-badge{font-weight:800;padding:.02rem .55rem;border-radius:2rem;color:#fff;font-size:.72rem}
  .c1{background:#17645f}.c2{background:#8a3b52}.c3{background:#9a5f0b}.c4{background:#3b4a96}.c5{background:#a8456a}.c6{background:#2a7a8c}.c7{background:#6b5a1e}
  .gs-title{font-weight:800;font-size:.95rem;line-height:1.7;color:#17594f}
  .gs-snip{font-size:.85rem;line-height:1.9;color:#33463f;margin-top:.1rem}
  .gs-box mark{background:#fbe38d;color:#3a2d00;border-radius:.2rem;padding:0 .12rem}
  .gs-empty{padding:2rem 1rem;text-align:center;color:#5a6f68;font-size:.92rem}
  .gs-foot{display:flex;gap:1rem;flex-wrap:wrap;justify-content:space-between;padding:.5rem 1rem;border-top:1px solid #dde6df;font-size:.74rem;color:#5a6f68;background:#f4f8f3}
  .gs-more{display:block;width:calc(100% - .8rem);margin:.3rem .4rem .5rem;padding:.55rem;border:1px dashed #9cc3b4;border-radius:.7rem;background:transparent;color:#17594f;font:inherit;font-weight:700;cursor:pointer}
  html[data-theme=dark] .gs-box{background:#15262a;color:#e4efe9;border-color:#2f5249}
  html[data-theme=dark] .gs-top,html[data-theme=dark] .gs-chips,html[data-theme=dark] .gs-foot{border-color:#2a4140}
  html[data-theme=dark] .gs-foot{background:#122325;color:#9db5ad}
  html[data-theme=dark] .gs-top svg,html[data-theme=dark] .gs-esc{color:#b9d3ca}
  html[data-theme=dark] .gs-esc{background:#1d3a35;border-color:#35605a}
  html[data-theme=dark] .gs-input::placeholder{color:#7f9a92}
  html[data-theme=dark] .gs-box .gs-chip{background:#1d3a35!important;border-color:#35605a!important;color:#cfeee3!important}
  html[data-theme=dark] .gs-box .gs-chip[aria-pressed=true]{background:#2a8f77!important;border-color:#2a8f77!important;color:#fff!important}
  html[data-theme=dark] .gs-box .gs-esc{background:#1d3a35!important;border-color:#35605a!important;color:#b9d3ca!important}
  html[data-theme=dark] .gs-box .gs-more{background:transparent!important;border-color:#35605a!important;color:#8fdcc6!important}
  .gs-box .gs-input{background:transparent!important;border:0!important;box-shadow:none!important;padding:.3rem 0!important;min-height:0!important;color:inherit!important}
  .gs-box .gs-chip[aria-pressed=true]{background:#0f5245!important;border-color:#0f5245!important;color:#fff!important}
  .gs-box .gs-chip:not([aria-pressed=true]){background:#f3f7f2!important;color:#35524a!important}
  html[data-theme=dark] .gs-box .gs-chip:not([aria-pressed=true]){background:#1d3a35!important;color:#cfeee3!important}
  html[data-theme=dark] .gs-item a:hover,html[data-theme=dark] .gs-item a.on{background:#1d3a35;border-color:#35605a}
  html[data-theme=dark] .gs-meta{color:#9db5ad}
  html[data-theme=dark] .gs-title{color:#8fdcc6}
  html[data-theme=dark] .gs-snip{color:#cdddd5}
  html[data-theme=dark] .gs-box mark{background:#6b5a1e;color:#fff3c4}
  html[data-theme=dark] .gs-empty{color:#9db5ad}
  html[data-theme=dark] .gs-more{color:#8fdcc6;border-color:#35605a}
  .gs-hl{outline:3px solid #e0a63a;outline-offset:4px;border-radius:.5rem;transition:outline-color 1.5s}
  @media (max-width:560px){.gs-back{padding:0}.gs-box{max-height:100vh;height:100vh;border-radius:0}.gs-foot span:nth-child(2){display:none}}
  @media print{.gs-back{display:none!important}}`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  const back = document.createElement('div'); back.className = 'gs-back';
  back.innerHTML = '<div class="gs-box" role="dialog" aria-modal="true" aria-label="جست‌وجو در همهٔ بخش‌ها">' +
    '<div class="gs-top"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
    '<input class="gs-input" type="search" autocomplete="off" spellcheck="false" placeholder="کلمه، نظریه، نام پژوهشگر، کد منبع یا «عبارت دقیق» را بنویس…" aria-label="عبارت جست‌وجو" aria-controls="gs-list">' +
    '<button type="button" class="gs-esc" aria-label="بستن">Esc</button></div>' +
    '<div class="gs-chips" role="group" aria-label="فیلتر نوع نتیجه" hidden></div>' +
    '<ul class="gs-list" id="gs-list" role="listbox"></ul>' +
    '<div class="gs-foot"><span aria-live="polite" class="gs-count"></span><span>↑ ↓ برای حرکت · Enter برای رفتن · «…» برای عبارت دقیق</span></div></div>';
  document.body.appendChild(back);
  const input = back.querySelector('.gs-input'), chipsEl = back.querySelector('.gs-chips'), list = back.querySelector('.gs-list'), countEl = back.querySelector('.gs-count');
  let results = [], filter = 'همه', shown = 0, active = -1, q = null, lastFocus = null;
  const PAGE_SIZE = 25;

  function renderChips() {
    const counts = {}; results.forEach(r => { counts[r.type] = (counts[r.type] || 0) + 1; });
    const types = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    chipsEl.hidden = !results.length;
    chipsEl.innerHTML = '';
    [['همه', results.length], ...types.map(t => [t, counts[t]])].forEach(([t, n]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gs-chip'; b.setAttribute('aria-pressed', filter === t);
      b.innerHTML = esc(t) + '<i>' + fa(n) + '</i>'; b.onclick = () => { filter = t; shown = 0; draw(); };
      chipsEl.appendChild(b);
    });
  }
  function draw() {
    const rxs = q ? q.all.map(w => tokenRx(w.replace(/\s+/g, ' '))) : [];
    const rows = filter === 'همه' ? results : results.filter(r => r.type === filter);
    const upto = Math.min(rows.length, (shown = shown || PAGE_SIZE));
    list.innerHTML = '';
    if (!q || !q.all.length) { list.innerHTML = '<li class="gs-empty">چیزی بنویس تا در تمام بخش‌ها بگردم: کتابچه، نظریه‌ها، شواهد، تمرین‌ها و پرسش و پاسخ.</li>'; countEl.textContent = ''; chipsEl.hidden = true; return; }
    renderChips();
    if (!rows.length) { list.innerHTML = '<li class="gs-empty">چیزی پیدا نشد. یک کلمهٔ کوتاه‌تر یا نوشتار دیگری از همان واژه را امتحان کن.</li>'; countEl.textContent = '۰ نتیجه'; return; }
    rows.slice(0, upto).forEach((r, i) => {
      const li = document.createElement('li'); li.className = 'gs-item'; li.setAttribute('role', 'option');
      const same = r.url.split('#')[0] === location.href.split('#')[0].replace(/\?.*$/, '');
      li.innerHTML = '<a href="' + r.url.replace(/"/g, '&quot;') + '" data-i="' + i + '"><div class="gs-meta"><span class="gs-badge ' + (TYPE_COLOR[r.type] || 'c1') + '">' + esc(r.type) + '</span><span>' + esc(r.prop) + '</span>' + (r.crumb ? '<span>· ' + esc(r.crumb) + '</span>' : '') + (r.code ? '<span>· ' + esc(r.code) + '</span>' : '') + '</div>' +
        '<div class="gs-title">' + highlight(r.title || r.crumb, rxs) + '</div><div class="gs-snip">' + snippet(r.text, rxs) + '</div></a>';
      list.appendChild(li);
    });
    if (rows.length > upto) { const m = document.createElement('li'); m.innerHTML = '<button type="button" class="gs-more">نمایش ' + fa(Math.min(PAGE_SIZE, rows.length - upto)) + ' نتیجهٔ بیشتر (از ' + fa(rows.length - upto) + ' نتیجهٔ باقی‌مانده)</button>'; m.firstChild.onclick = () => { shown = upto + PAGE_SIZE; draw(); }; list.appendChild(m); }
    countEl.textContent = fa(rows.length) + ' نتیجه';
    active = -1;
  }
  const setActive = i => { const items = [...list.querySelectorAll('a')]; if (!items.length) return; active = (i + items.length) % items.length; items.forEach((a, k) => a.classList.toggle('on', k === active)); items[active].scrollIntoView({ block: 'nearest' }); };

  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const v = input.value.trim();
      if (!v) { q = null; results = []; draw(); return; }
      if (!index) { countEl.textContent = 'در حال خواندن همهٔ صفحه‌ها…'; try { await build(); } catch (e) { list.innerHTML = '<li class="gs-empty">بارگذاری فهرست جست‌وجو نشد. اینترنت را بررسی کن و دوباره تلاش کن.</li>'; return; } }
      q = parseQuery(v); results = run(q); filter = 'همه'; shown = 0; draw();
    }, 120);
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') { const a = list.querySelectorAll('a')[Math.max(active, 0)]; if (a) { e.preventDefault(); go(a.getAttribute('href')); } }
  });
  list.addEventListener('click', e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); go(a.getAttribute('href')); } });
  const go = href => {
    close();
    const u = new URL(href, location.href); const cur = new URL(location.href);
    if (u.pathname === cur.pathname) { const same = u.hash === cur.hash; location.hash = u.hash; if (same) window.dispatchEvent(new HashChangeEvent('hashchange')); flash(u.hash); }
    else location.href = u.href;
  };
  const flash = hash => setTimeout(() => { const t = hash && document.getElementById(decodeURIComponent(hash.slice(1))); if (t && t.getClientRects().length) { t.classList.add('gs-hl'); setTimeout(() => t.classList.remove('gs-hl'), 2200); } }, 450);
  // arriving from another page with a hash: flash the target
  if (location.hash.length > 1) flash(location.hash);

  function open(prefill) {
    lastFocus = document.activeElement; back.classList.add('open'); document.documentElement.style.overflow = 'hidden';
    if (typeof prefill === 'string') { input.value = prefill; input.dispatchEvent(new Event('input')); }
    setTimeout(() => { input.focus(); input.select(); }, 20);
    if (!index) build().catch(() => {});                  // warm up while the user types
    if (!q) draw();
  }
  function close() { back.classList.remove('open'); document.documentElement.style.overflow = ''; if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} } }
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  back.querySelector('.gs-esc').onclick = close;
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); back.classList.contains('open') ? close() : open(); }
    else if (e.key === 'Escape' && back.classList.contains('open')) { e.preventDefault(); close(); }
    else if (e.key === '/' && !back.classList.contains('open') && !document.getElementById('find-question') && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); open(); }
    else if (e.key === 'Tab' && back.classList.contains('open')) {          // keep focus inside
      const f = [...back.querySelectorAll('input,button,a')].filter(x => x.offsetParent !== null);
      if (!f.length) return; const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-search-open]'); if (b) { e.preventDefault(); open(); } });
  window.PersaSearch = { open, close };
})();
