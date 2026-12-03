/* Persa · رنگ‌بندی کلیدواژه‌ها
   چهار دسته: مفهوم کلیدی، نظریه و پژوهشگر، عدد و آمار، کد منبع؛ و «احتیاط علمی».
   فقط ظاهر متن عوض می‌شود؛ خود متن دست نمی‌خورد. */
(() => {
  'use strict';
  const W = '(?<![\\p{L}\\p{M}])';
  const E = '(?![\\p{L}\\p{M}])';
  const sp = s => s.replace(/ /g, '[\\s\\u200c]+');
  const words = list => W + '(?:' + list.sort((a, b) => b.length - a.length).map(sp).join('|') + ')(?:[\\u200c]?(?:های|ها|ی))?' + E;

  const concept = ['تفکر نقادانه', 'تفکر انتقادی', 'پرسشگری', 'برون‌سپاری شناختی', 'فراشناخت', 'خودتنظیمی', 'وابستگی', 'هوش مصنوعی مولد',
    'جدایی عاطفی', 'دلبستگی', 'فابینگ', 'تکنوفرنس', 'روابط خانوادگی', 'صمیمیت', 'رضایت زناشویی', 'کیفیت رابطه', 'زمان صفحه', 'بار شناختی'];
  const theory = ['نظریه[\\s\\u200c]+[\\p{L}\\u200c]+(?:[\\s\\u200c]+[\\p{L}\\u200c]+)?(?=[\\s]*[\\(،.:؛])', 'فراتحلیل', 'مرور نظام‌مند', 'کارآزمایی', 'مطالعه طولی', 'مطالعات طولی', 'اندازه اثر'];
  const caution = ['همبستگی', 'علیت', 'رابطه علّی', 'رابطه علی', 'علّی', 'محدودیت', 'تعمیم', 'ناهمگونی', 'سوگیری', 'عدم قطعیت', 'اثبات نمی‌کند', 'کافی نیست'];

  const RULES = [
    ['src', '(?<![A-Za-z0-9])R[0-9]{3}(?![A-Za-z0-9])'],
    ['num', '(?<![A-Za-z0-9۰-۹])(?:(?:I²|CI|SMD|OR|[grdβpnk])\\s*[=<>≤≥]\\s*[−-]?[0-9۰-۹]*[.٫]?[0-9۰-۹]+%?|[0-9۰-۹]+(?:[.٫,٬][0-9۰-۹]+)?\\s*(?:%|٪|درصد)|[0-9۰-۹]{1,3}(?:[,٬][0-9۰-۹]{3})+)'],
    ['warn', words(caution)],
    ['key', words(concept)],
    ['theory', W + '(?:' + theory.map(sp).join('|') + ')|(?<![A-Za-z])[A-Z][a-z]+(?:\\s+(?:et al\\.|&\\s*[A-Z][a-z]+))(?:,?\\s*\\(?(?:19|20)[0-9]{2}\\)?)?']
  ];
  const RX = new RegExp(RULES.map(([n, r]) => '(?<' + n + '>' + r + ')').join('|'), 'gu');
  const SKIP = 'script,style,template,svg,input,textarea,select,button,nav,.topbar,header,h1,h2,h3,.hero,.gs-back,#gate,.px-hl,.px-legend,.px-practice,.px-pager';

  function paint(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.nodeValue.trim().length > 1 && n.parentElement && !n.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const text = node.nodeValue; let last = 0, frag = null;
      for (const m of text.matchAll(RX)) {
        frag = frag || document.createDocumentFragment();
        const kind = Object.keys(m.groups).find(k => m.groups[k] !== undefined);
        frag.append(text.slice(last, m.index));
        const s = document.createElement('span'); s.className = 'px-hl px-' + kind; s.textContent = m[0];
        frag.append(s); last = m.index + m[0].length;
      }
      if (!frag) return;
      frag.append(text.slice(last)); node.replaceWith(frag);
    });
  }

  const css = `
  :root{--hl-key:#0b6b57;--hl-key-bg:#d6f2e6;--hl-theory:#4b3aa8;--hl-theory-bg:#e9e5fb;--hl-num:#8a4b00;--hl-num-bg:#ffecc2;--hl-src:#155a99;--hl-src-bg:#dcecfb;--hl-warn:#a02c4c;--hl-warn-bg:#fde2e8;--hl-strong:#7a2e57}
  :root[data-hl-mode=dark]{--hl-key:#8ff0d0;--hl-key-bg:#12493c;--hl-theory:#cbc1ff;--hl-theory-bg:#352d66;--hl-num:#ffd98a;--hl-num-bg:#503a0d;--hl-src:#a9d6ff;--hl-src-bg:#163d60;--hl-warn:#ffb7c8;--hl-warn-bg:#5a2336;--hl-strong:#ffc9a3}
  html:not([data-hl-off]) .px-hl{border-radius:.28em;padding:.02em .22em;font-weight:700;-webkit-box-decoration-break:clone;box-decoration-break:clone}
  html:not([data-hl-off]) .px-key{color:var(--hl-key)!important;background:var(--hl-key-bg)}
  html:not([data-hl-off]) .px-theory{color:var(--hl-theory)!important;background:var(--hl-theory-bg)}
  html:not([data-hl-off]) .px-num{color:var(--hl-num)!important;background:var(--hl-num-bg);unicode-bidi:isolate}
  html:not([data-hl-off]) .px-src{color:var(--hl-src)!important;background:var(--hl-src-bg);font-size:.92em}
  html:not([data-hl-off]) .px-warn{color:var(--hl-warn)!important;background:var(--hl-warn-bg)}
  html:not([data-hl-off]) main :is(p,li,td) strong{color:var(--hl-strong)}
  html:not([data-hl-off]) main :is(h2,h3):not(.hero *){border-inline-start:.28rem solid var(--hl-key);padding-inline-start:.6rem}
  .px-legend{display:flex;flex-wrap:wrap;align-items:center;gap:.45rem;margin:.8rem auto;padding:.55rem .8rem;border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:.8rem;font-size:.78rem;width:min(73rem,100% - 2.4rem);box-sizing:border-box}
  .px-legend .px-hl{border-radius:2rem!important;padding:.1rem .65rem!important}
  html[data-hl-off] .px-legend .px-hl{display:none}
  .px-legend button{margin-inline-start:auto;font:inherit;font-weight:700;color:inherit;background:transparent;border:1px solid currentColor;border-radius:2rem;padding:.1rem .75rem;cursor:pointer;width:auto;min-height:0}
  @media print{.px-legend{display:none}}`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);

  const html = document.documentElement;
  /* تیره یا روشن بودن را از رنگ واقعی زمینه می‌خوانیم تا با همهٔ رنگ‌بندی‌ها هماهنگ بماند */
  const mode = () => {
    const c = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || []).map(Number);
    const clear = c.length < 3 || c[3] === 0;
    const dark = clear ? html.dataset.theme === 'dark' : (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) < 128;
    html.dataset.hlMode = dark ? 'dark' : 'light';
  };
  const later = () => setTimeout(mode, 350);
  new MutationObserver(later).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  new MutationObserver(later).observe(document.body, { attributes: true, attributeFilter: ['data-palette', 'class'] });
  mode(); later();

  let off = false; try { off = localStorage.getItem('persa-hl') === 'off'; } catch (e) {}
  const legend = document.createElement('div'); legend.className = 'px-legend';
  legend.innerHTML = '<b>راهنمای رنگ‌ها:</b><span class="px-hl px-key">مفهوم کلیدی</span><span class="px-hl px-theory">نظریه و روش</span><span class="px-hl px-num">عدد و آمار</span><span class="px-hl px-src">کد منبع</span><span class="px-hl px-warn">احتیاط علمی</span><button type="button"></button>';
  const toggle = legend.querySelector('button');
  const apply = () => { html.toggleAttribute('data-hl-off', off); toggle.textContent = off ? 'روشن کردن رنگ‌ها' : 'خاموش کردن رنگ‌ها'; };
  toggle.onclick = () => { off = !off; try { localStorage.setItem('persa-hl', off ? 'off' : 'on'); } catch (e) {} apply(); };
  apply();

  const main = document.querySelector('main') || document.body;
  main.prepend(legend);
  paint(main);
  /* محتوایی که بعداً ساخته می‌شود (پنجرهٔ جزئیات) هم رنگ بگیرد */
  document.querySelectorAll('dialog').forEach(d => {
    const obs = new MutationObserver(() => { obs.disconnect(); paint(d); obs.observe(d, { childList: true, subtree: true }); });
    obs.observe(d, { childList: true, subtree: true });
  });
})();
