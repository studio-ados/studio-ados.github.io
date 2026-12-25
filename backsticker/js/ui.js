/* 화면 부품 --------------------------------------------------------------
   버튼과 종이 테두리도 캐릭터와 같은 펜으로 그린다(data-ink).
------------------------------------------------------------------------ */
(function () {
  const { Pen } = Ink;
  const h = (t, p = {}, ...kids) => {
    const [tag, ...cls] = t.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
    for (const q in p) { const v = p[q]; if (v == null || v === false) continue; if (q.startsWith('on')) e.addEventListener(q.slice(2), v); else if (q === 'icon') e.innerHTML = ICON[v]; else if (typeof v !== 'string' && typeof v !== 'number' && q in e) e[q] = v; else e.setAttribute(q, v === true ? '' : v); }
    for (const c of kids.flat(9)) if (c != null && c !== false) e.append(c.nodeType ? c : String(c)); return e;
  };
  const sv = (d, o = '') => `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" ${o}>${d}</svg>`;
  const ICON = {
    back: sv('<path d="M17.5 5.5C13 9.4 10 11.700 8.300 14.200c2 2.600 5 5 9.600 8.600"/>'), close: sv('<path d="M7 7.300c4.500 4.200 9 8.600 14 13.800M20.800 6.800C16 11.500 11.600 16 6.900 21.300"/>'),
    on: sv('<path d="M4.500 11.200h4.200l6-5v15.800l-6-4.900H4.700zM18.600 10.500c1.700 2 1.700 4.800.1 6.900M21.700 7.600c3.200 3.700 3.200 9.200.1 12.900"/>'), off: sv('<path d="M4.500 11.200h4.200l6-5v15.800l-6-4.900H4.700zM19 11.200l5 5.600M24 11.100l-5 5.700"/>'),
    buzz: sv('<path d="M10.300 6.300h7.600c.9 0 1.500.6 1.500 1.500v12.700c0 .9-.6 1.500-1.500 1.500h-7.700c-.9 0-1.500-.6-1.500-1.500V7.800c0-.9.6-1.500 1.600-1.500zM5 10.700v7M2 12.700v3M23.100 10.700v7M26.100 12.700v3"/>'),
    rice: sv('<path d="M9.300 19.600c-3.500-3.100-1.600-9 2.700-12.100 3.700-2.700 7.700-1.600 8.400 1.800.8 4-1.600 8.600-5 10.500-2.200 1.300-4.500 1.300-6.100-.2z" fill="#fff"/><path d="M12.300 11.200c.8-1.200 1.900-2 3.200-2.300" stroke-width="2"/>'),
    menu: sv('<path d="M5.500 8.300c5.500-.6 11.500-.4 17.200-.1M5.300 14.200c6 .3 11.800-.5 17.300 0M5.600 20.100c5.700-.5 11.300.2 16.900-.2"/>'), next: sv('<path d="M10.800 6.500c3.300 2.700 6 5 7.500 7.300-1.900 2.600-4.700 5-7.900 8"/>'),
    turn: sv('<path d="M5.500 12.500c1.500-4.300 15-5.200 17.300.2 1.500 4.200-5.600 6-10.300 5.600M15.700 14.300l-4 4 4.300 3.900"/>'), plus: sv('<path d="M14 7v14M7 14h14"/>'), lock: sv('<path d="M8 13h12v9H8zM10.500 12.700c-.5-8 7.400-8 7 0"/>'), check: sv('<path d="M6.500 14.800l5 5.200L22 8"/>'),
  };

  /* ---- 손으로 그린 상자: 캔버스 대신 path를 받아 적는다 ---- */
  const f1 = n => Math.round(n * 10) / 10;
  class Rec { constructor() { this.o = ''; this.d = ''; } beginPath() { this.d = ''; } moveTo(x, y) { this.d += `M${f1(x)} ${f1(y)}`; } lineTo(x, y) { this.d += `L${f1(x)} ${f1(y)}`; } closePath() { this.d += 'Z'; } arc(x, y, r) { r = f1(r); this.d += `M${f1(x - r)} ${f1(y)}a${r} ${r} 0 1 0 ${f1(r * 2)} 0a${r} ${r} 0 1 0 ${f1(-r * 2)} 0`; } fill() { this.o += `<path fill="${this.fillStyle}" d="${this.d}"/>`; } save() {} restore() {} }
  const FILL = { white: '#fff', hi: '#e8ff47', ink: '#17171a', none: null, soft: '#f4f4f6', off: '#e9e9ec' };
  function paint(el) {
    const w = el.offsetWidth, k = el.offsetHeight, kind = el.dataset.ink, key = w + 'x' + k + kind; if (!w || !k || el._ink === key) return; el._ink = key;
    const c = new Rec(), lw = +(el.dataset.lw || 3), p = new Pen(c, { seed: (el.id || el.className || 'x').length + w % 17 }), m = 3.5, r = Math.min(+(el.dataset.r || 15), k / 2 - m), R = w - m, B = k - m;
    p.shape([[m + r, m], [w * .5, m - .6], [R - r, m], [R - r * .25, m + r * .28], [R, m + r], [R + .5, k * .5], [R, B - r], [R - r * .28, B - r * .25], [R - r, B], [w * .5, B + .6], [m + r, B], [m + r * .25, B - r * .28], [m, B - r], [m - .5, k * .5], [m, m + r], [m + r * .28, m + r * .25]], { w: lw, fill: FILL[kind] ?? null, step: 9, loose: 1.1, over: 3 });
    el.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${k}" viewBox="0 0 ${w} ${k}">${c.o}</svg>`)}")`;
  }
  const ro = window.ResizeObserver ? new ResizeObserver(es => es.forEach(e => paint(e.target))) : null;
  function ink(root = document) { root.querySelectorAll('[data-ink]').forEach(e => { if (!e._ro) { e._ro = 1; ro?.observe(e); } paint(e); }); if (root.dataset?.ink) paint(root); }
  const setInk = (el, kind) => { el.dataset.ink = kind; paint(el); };

  /* ---- 아래에서 올라오는 종이 ---- */
  let cur = null;
  function sheet(body, { label = '', onclose, lock = false, cls = '', top = false } = {}) {
    close(true); const last = document.activeElement, card = h('div.card', { 'data-ink': 'white', 'data-r': '24', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1' }, h('div.in' + (cls ? '.' + cls : ''), {}, body)), wrap = h('div.wrap' + (top ? '.top' : ''), { onclick: e => { if (e.target === wrap && !lock) close(); } }, card);
    if (!lock) card.append(h('button.x', { icon: 'close', 'aria-label': '닫기', onclick: () => close() }));
    document.getElementById('app').append(wrap); ink(wrap); requestAnimationFrame(() => { wrap.classList.add('on'); card.focus({ preventScroll: true }); }); cur = { wrap, onclose, last, lock }; return card;
  }
  function close(quiet) { if (!cur) return; const q = cur; cur = null; q.wrap.classList.remove('on'); q.wrap.style.pointerEvents = 'none'; setTimeout(() => q.wrap.remove(), 230); if (!quiet) Snd.play('drop'); q.onclose?.(); if (q.last?.isConnected) q.last.focus?.({ preventScroll: true }); }
  addEventListener('keydown', e => { if (e.key === 'Escape' && cur && !cur.lock) close(); });

  let tt; function toast(str) { let e = document.getElementById('toast'); e.textContent = str; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2300); }
  const btn = (label, onclick, kind = 'white', p = {}) => h('button.btn', { 'data-ink': kind, onclick: e => { Snd.play('tap'); onclick?.(e); }, ...p }, label);
  // 고해상도 캔버스
  function fit(cv, w, k) { const r = Math.min(3, window.devicePixelRatio || 1), W = Math.round(w * r), H = Math.round(k * r); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = w + 'px'; cv.style.height = k + 'px'; } const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, k); return c; }

  window.UI = { h, ICON, ink, paint, setInk, sheet, close, toast, btn, fit, get open() { return !!cur; }, get locked() { return !!cur?.lock; } };
})();
