/* پرسا · گزارهٔ ۱۱ · پیشرفت مطالعه، تمرین تصادفی و ناوبری بین سندها */
(() => {
  'use strict';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const fa = n => new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(n);
  const page = location.pathname.split('/').pop() || 'guide.html';

  /* اگر سایت در حالت تیره است و هنوز رنگی انتخاب نشده، رنگ تیره بگذار */
  if (!store.get('porsa-reading-palette') && store.get('persa-theme') === 'dark') {
    const dark = [...document.querySelectorAll('.palette-picker input')].find(r => r.parentElement.textContent.includes('آبی شب'));
    if (dark) { dark.checked = true; document.body.dataset.palette = dark.value; }
  }

  const bar = el('div', 'px-progress'); const up = el('button', 'px-btn px-up', '↑');
  up.type = 'button'; up.setAttribute('aria-label', 'برگشت به بالا'); up.hidden = true;
  up.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
  document.body.append(bar, up);
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    up.hidden = scrollY < 700;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const main = document.querySelector('main');
  const order = [['guide.html', 'کتابچه آموزشی'], ['cards.html', '۱۴ کارت استدلال'], ['qa.html', '۱۲۰ پرسش و پاسخ'], ['cross.html', '۲۲ پرسش متقابل'], ['scenario.html', 'سناریوی تمرین']];
  const at = order.findIndex(o => o[0] === page);
  if (main && at > -1) {
    const nav = el('nav', 'px-pager'); nav.setAttribute('aria-label', 'مسیر مطالعه');
    [[at - 1, 'قبلی در مسیر مطالعه'], [at + 1, 'بعدی در مسیر مطالعه']].forEach(([i, label]) => {
      if (!order[i]) return;
      const a = el('a'); a.href = order[i][0]; a.append(el('small', '', label), document.createTextNode(order[i][1])); nav.append(a);
    });
    main.append(nav);
  }

  const drills = [...document.querySelectorAll('details.drill')];
  if (!drills.length) return;
  const key = 'persa-p11-done-' + page;
  let done; try { done = new Set(JSON.parse(store.get(key) || '[]')); } catch (e) { done = new Set(); }
  let onlyLeft = false;
  const box = el('div', 'px-practice');
  const rnd = el('button', 'button', 'یک مورد تصادفی'); rnd.type = 'button';
  const filter = el('button', 'button', 'فقط تمرین‌نشده‌ها'); filter.type = 'button'; filter.setAttribute('aria-pressed', 'false');
  const count = el('span'); count.setAttribute('aria-live', 'polite');
  const meter = el('progress'); meter.max = drills.length; meter.setAttribute('aria-label', 'پیشرفت تمرین');
  box.append(rnd, filter, count, meter);
  drills[0].before(box);

  const paint = () => {
    let n = 0;
    drills.forEach(d => {
      const is = done.has(d.id); if (is) n++;
      d.classList.toggle('px-done', is);
      d.classList.toggle('px-hide', onlyLeft && is && !d.open);
      const b = d.querySelector('.px-learn');
      b.setAttribute('aria-pressed', String(is)); b.textContent = is ? '✓ تمرین شد' : 'تمرین کردم';
    });
    count.textContent = fa(n) + ' از ' + fa(drills.length) + ' تمرین شده';
    meter.value = n;
  };
  drills.forEach(d => {
    const b = el('button', 'button px-learn'); b.type = 'button';
    b.onclick = () => { done.has(d.id) ? done.delete(d.id) : done.add(d.id); store.set(key, JSON.stringify([...done])); paint(); };
    (d.querySelector('.drill-body') || d).append(b);
    d.addEventListener('toggle', () => { if (!d.open && onlyLeft && done.has(d.id)) d.classList.add('px-hide'); });
  });
  rnd.onclick = () => {
    let pool = drills.filter(d => !done.has(d.id) && !d.open);
    if (!pool.length) pool = drills;
    const d = pool[Math.floor(Math.random() * pool.length)];
    drills.forEach(x => { x.open = false; });
    d.classList.remove('px-hide');
    /* فقط خود پرسش باز می‌ماند تا اول خودت جواب بدهی */
    const s = d.querySelector('summary'); s.focus({ preventScroll: true }); d.scrollIntoView({ block: 'center' });
  };
  filter.onclick = () => { onlyLeft = !onlyLeft; filter.setAttribute('aria-pressed', String(onlyLeft)); filter.textContent = onlyLeft ? 'نمایش همه' : 'فقط تمرین‌نشده‌ها'; paint(); };
  /* رسیدن از جست‌وجو یا لینک به موردی که پنهان است */
  const unhide = () => { const t = location.hash && document.getElementById(location.hash.slice(1)); const d = t && t.closest('details.drill'); if (d) d.classList.remove('px-hide'); };
  addEventListener('hashchange', unhide);
  paint(); unhide();
})();
