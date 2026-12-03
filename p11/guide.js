/* کتابچهٔ گزارهٔ ۱۱ · مطالعهٔ مرحله‌به‌مرحله با کارت */
(() => {
  'use strict';
  const reader = document.getElementById('content');
  const steps = reader ? [...reader.querySelectorAll(':scope > .section')] : [];
  if (!steps.length) return;
  const fa = n => new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(n);
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const titles = steps.map(s => (s.querySelector('h2') || s).textContent.trim());

  document.body.classList.add('gx');

  /* هر زیرعنوان در جعبهٔ خودش */
  steps.forEach(s => {
    if (s.classList.contains('workshop') || s.id === 'appendix-3') return;
    let box = null;
    [...s.children].forEach(c => {
      if (c.tagName === 'HEADER') return;
      if (c.tagName === 'H3') { box = el('div', 'gx-box'); c.before(box); }
      if (box) box.append(c);
    });
  });

  let seen; try { seen = new Set(JSON.parse(get('persa-p11-seen') || '[]')); } catch (e) { seen = new Set(); }
  let all = get('persa-p11-view') === 'all';
  let now = Math.max(0, steps.findIndex(s => s.id === get('persa-p11-step')));

  const top = el('section', 'gx-top'); top.setAttribute('aria-label', 'مراحل مطالعه');
  const head = el('div', 'gx-head');
  const label = el('strong'); label.setAttribute('aria-live', 'polite');
  const view = el('button', 'gx-btn'); view.type = 'button';
  head.append(label, view);
  const map = el('ol', 'gx-map');
  const chips = steps.map((s, i) => {
    const li = el('li'); const b = el('button'); b.type = 'button';
    b.append(el('b', '', fa(i + 1)), el('span', '', titles[i]));
    b.onclick = () => go(i, true);
    li.append(b); map.append(li); return b;
  });
  const more = el('details', 'gx-all'); more.append(el('summary', '', 'نقشهٔ همهٔ مراحل'), map);
  const meter = el('progress'); meter.max = steps.length; meter.setAttribute('aria-label', 'مراحل خوانده‌شده');
  top.append(head, meter, more);
  const layout = reader.closest('.layout') || reader;
  layout.before(top);

  const foot = el('nav', 'gx-foot'); foot.setAttribute('aria-label', 'مرحلهٔ قبل و بعد');
  const prev = el('button', 'gx-btn'); const next = el('button', 'gx-btn gx-main');
  prev.type = next.type = 'button';
  prev.onclick = () => go(now - 1, true);
  next.onclick = () => { seen.add(steps[now].id); set('persa-p11-seen', JSON.stringify([...seen])); if (now < steps.length - 1) go(now + 1, true); else paint(); };
  foot.append(prev, next);
  reader.append(foot);

  function paint() {
    steps.forEach((s, i) => s.classList.toggle('gx-off', !all && i !== now));
    chips.forEach((b, i) => {
      b.classList.toggle('done', seen.has(steps[i].id));
      if (i === now) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    label.textContent = all ? 'همهٔ متن' : 'مرحلهٔ ' + fa(now + 1) + ' از ' + fa(steps.length) + ' · ' + titles[now];
    view.textContent = all ? 'مرحله‌ای بخوان' : 'همه را یک‌جا ببین';
    meter.value = steps.filter(s => seen.has(s.id)).length;
    foot.hidden = all;
    prev.disabled = now === 0; prev.textContent = 'مرحلهٔ قبل';
    next.textContent = now === steps.length - 1 ? 'خواندم، تمام شد' : 'خواندم، مرحلهٔ بعد';
  }
  function go(i, scroll) {
    now = Math.max(0, Math.min(steps.length - 1, i));
    set('persa-p11-step', steps[now].id);
    more.open = false;
    paint();
    if (scroll) (all ? steps[now] : top).scrollIntoView({ block: 'start' });
  }
  view.onclick = () => { all = !all; set('persa-p11-view', all ? 'all' : 'step'); paint(); };

  /* لینک‌ها، منابع و نتیجهٔ جست‌وجو باید مرحلهٔ خودشان را باز کنند */
  function follow(hash) {
    const t = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    const i = t ? steps.findIndex(s => s === t || s.contains(t)) : -1;
    if (i < 0) return false;
    go(i, false); return true;
  }
  addEventListener('hashchange', () => follow(location.hash));
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) follow(a.hash); }, true);

  paint();
  if (follow(location.hash)) requestAnimationFrame(() => document.getElementById(decodeURIComponent(location.hash.slice(1))).scrollIntoView({ block: 'start' }));
})();
