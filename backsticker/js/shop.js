/* 문방구 · 스티커북 ------------------------------------------------------- */
(function () {
  const { h, btn, sheet, close, toast, fit } = UI, { lerp, clamp, ease, hash } = Ink, { PACKS } = Stickers;
  const BH = '"Black Han Sans"', NOTE = 100; // 쪽지 한 장에 밥풀 몇 개
  const i = (n, cls = '') => h('i' + cls, { icon: n });
  /* 돈 주고 사는 것. 한 번 사면 계속 쓰고, 폰을 바꿔도 되찾는다. 값은 스토어가 알려준다(Device.till).
     스티커 팩 네 개(home fact fan flex) + 쪽지 무제한(note) + 전부(all) */
  const PEN = { id: 'note', name: '쪽지 무제한', copy: '할 말이 많은 사람용', list: '여덟 글자까지, 색은 네 가지. 밥풀 없이 계속 쓰기', bg: '#ffe14d', ink: '#17171a', items: ['note:배고픔|1', 'note:이따가|0', 'note:집에 감|2', 'note:말 걸지 마|3', 'note:자는 중|0', 'note:숙제 했음?|1'], pay: 'shop' };
  const ALL = { id: 'all', name: '문방구 통째로', copy: '스티커 팩 네 개 + 쪽지 무제한', bg: '#e8ff47', ink: '#17171a', items: ['home', 'clown', 'love', 'crown', 'treasure', 'gem'], pay: 'shop' };
  const SOLD = [...PACKS.filter(p => p.pay === 'shop'), PEN], WORTH = { home: 15, fact: 15, fan: 15, flex: 33, note: 25, all: 79 }; // 정가(백 원). 통째로가 더 쌀 때만 권하려고 쓴다
  const till = () => Device.till, tag = k => till() ? till().price(k) || '이따가' : '앱에서', cost = p => p.pay === 'free' ? '기본' : p.pay === 'rice' ? [i('rice'), String(p.price)] : tag(p.id);
  const owned = p => p === PEN ? !!Store.s.pen : p !== ALL && Store.s.packs.includes(p.id), deal = () => SOLD.reduce((n, p) => n + (owned(p) ? 0 : WORTH[p.id]), 0) > WORTH.all;

  /* ---- 스티커 봉투: 걸이 구멍 뚫린 종이 머리 + 투명 봉투 ---- */
  function pouch(c, p, w, k, { t = 0, rip = 0, inside = 1 } = {}) {
    const top = k * .29, x = 5, W = w - 10, y0 = top * .55, z = Math.min(W / 3 * 1.12, (k - top) / 2 * 1.02);
    c.save(); c.shadowColor = 'rgba(20,20,30,.2)'; c.shadowBlur = 7; c.shadowOffsetY = 3; c.fillStyle = '#f6f6f9'; c.beginPath(); c.roundRect(x, y0, W, k - y0 - 7, [0, 0, 7, 7]); c.fill(); c.restore();
    c.save(); c.beginPath(); c.roundRect(x, y0, W, k - y0 - 7, [0, 0, 7, 7]); c.clip();
    if (inside) p.items.forEach((id, n) => Stickers.draw(c, id, x + W * (.19 + (n % 3) * .31), top + (k - top) * (.26 + Math.floor(n / 3) * .43) - 2, z, (hash(n * 3 + p.id.length) - .5) * .3, { t: t + n * .35 }));
    c.fillStyle = 'rgba(255,255,255,.34)'; for (const [a, b] of [[.08, .2], [.26, .04]]) { c.beginPath(); c.moveTo(x + W * a, k); c.lineTo(x + W * (a + b), k); c.lineTo(x + W * (a + b + .42), y0); c.lineTo(x + W * (a + .42), y0); c.fill(); }
    c.strokeStyle = 'rgba(120,120,140,.35)'; c.lineWidth = 1.4; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, k - 13); c.lineTo(x + W, k - 13); c.stroke(); c.restore();
    c.save(); if (rip) { c.translate(w / 2 + rip * 60, -rip * 190); c.rotate(rip * 1.1); c.translate(-w / 2, 0); c.globalAlpha = clamp(1.6 - rip * 1.4); }
    c.shadowColor = 'rgba(20,20,30,.22)'; c.shadowBlur = 4; c.shadowOffsetY = 2; c.fillStyle = p.bg; c.beginPath(); c.moveTo(3, 9); c.quadraticCurveTo(3, 3, 9, 3); c.lineTo(w - 9, 3); c.quadraticCurveTo(w - 3, 3, w - 3, 9); c.lineTo(w - 3, top); for (let q = 0, n = 13; q < n; q++) { c.lineTo(w - 3 - (w - 6) * (q + .5) / n, top + 3.5); c.lineTo(w - 3 - (w - 6) * (q + 1) / n, top); } c.closePath(); c.fill(); c.shadowColor = 'transparent';
    if (p.bg === '#ffffff') { c.strokeStyle = '#17171a'; c.lineWidth = 2; c.stroke(); }
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(w / 2 - w * .075, 8, w * .15, w * .045, 9); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.stroke();
    let s = w * .148; c.font = `${s}px ${BH}`; const m = c.measureText(p.name).width; if (m > w * .86) s *= w * .86 / m; c.font = `${s}px ${BH}`; c.fillStyle = p.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.name, w / 2, top * .62);
    c.fillStyle = '#8b8b96'; for (const q of [.2, .8]) c.fillRect(w * q - 7, top - 7, 14, 2.4); c.restore();
  }
  // 이 팩을 다 붙이면 이런 꼴
  function worn(c, p, w, k, t) { const s = Math.min(k / 336, w / 288); c.save(); c.translate(w / 2, k - 12 * s - 2); c.scale(s, s); const at = [[-54, -228], [46, -222], [-44, -164], [54, -158], [-38, -66], [38, -58]]; Bao.draw(c, { view: 'back', t, boil: Math.floor(t * 6), lw: 1.25, mark: 'none', on: q => p.items.forEach((id, n) => Stickers.draw(q, id, at[n][0], at[n][1], 68, (hash(n + p.id.length) - .5) * .5, { t: t + n * .3 })) }); c.restore(); }

  /* ---- 사기 ---- */
  function detail(p) {
    const a = h('canvas'), b = h('canvas'), own = owned(p), w = Math.min(168, (App.W - 74) / 2), paid = p.pay === 'shop' && !own, open = !paid || !till() || !!till().price(p.id);
    const act = own ? btn('필통에 여섯 장 다 넣기', () => { Store.addPack(p); toast('필통에 넣음'); close(true); refresh(); })
      : !open ? btn('계산대 다시 부르기', async () => { toast('계산대 부르는 중…'); await till().load(); if (a.isConnected) detail(p); if (!till().price(p.id)) toast('스토어랑 연결이 안 돼요. 이따 다시 해보기'); refresh(); }, 'white', { id: 'btn-retry' })
      : paid && !till() ? btn('앱에서 살 수 있음', elsewhere, 'hi', { id: 'btn-buy' }) : btn(['사기', h('span.cost', {}, cost(p))], () => buy(p), 'hi', { id: 'btn-buy' });
    const card = sheet([h('h2', {}, p.name), h('p.sub', {}, p.copy), h('div.pair', {}, a, b), h('p.tiny', {}, p.list || p.items.map(Stickers.nameOf).join(' · ')), act, paid && till() && h('p.tiny', {}, '한 번 사면 계속 써요. 미성년자가 보호자 동의 없이 산 건 취소할 수 있어요.')], { label: p.name, cls: 'mid', onclose: () => { tick.b = null; } });
    tick.b = t => { if (!a.isConnected) return; pouch(fit(a, w, w * 1.26), p, w, w * 1.26, { t }); worn(fit(b, w, w * 1.26), p, w, w * 1.26, t); }; tick.b(0); return card;
  }
  const poor = lack => sheet([h('h2', {}, `밥풀 ${lack}개 모자람`), h('p.sub', {}, '한 판에 30~60개쯤 벌어요.'), btn('조회 나가서 벌기', () => { close(true); App.home(); App.play(); }, 'hi')], { label: '밥풀 부족', cls: 'mid' });
  // 웹 주소로 놀러 온 사람: 파는 곳은 앱뿐이다
  function elsewhere() {
    const L = Object.entries({ 아이폰: Device.stores?.ios, 안드로이드: Device.stores?.android }).filter(q => q[1]); if (!L.length) return toast('스티커 팩은 앱에서 팔아요');
    sheet([h('h2', {}, '앱에서 살 수 있음'), h('p.sub', {}, '앱에서 사면 폰을 바꿔도 되찾을 수 있어요.'), h('div.row', {}, L.map(([n, url]) => btn(n, () => window.open(url, '_blank'), 'hi')))], { label: '앱에서 사기', cls: 'mid' });
  }
  let busy = false;
  async function buy(p) {
    if (p.pay === 'rice') { if (!Store.pay(p.price)) return poor(p.price - Store.s.rice); Store.addPack(p); Snd.play('coin'); return opening(p); }
    if (!till()) return elsewhere(); if (busy) return; busy = true; const b = document.getElementById('btn-buy'); if (b) b.disabled = true;
    let r; try { r = await till().buy(p.id); } catch (e) { r = 'err'; } busy = false; if (b) b.disabled = false;
    if (r === 'ok') { Store.give(p.id); if (p !== ALL && p !== PEN) Store.addPack(p); Snd.play('coin'); refresh(); return p === PEN ? (postit(), toast('이제 마음껏 쓰기')) : opening(p); }
    if (r === 'wait') return sheet([h('h2', {}, '승인 기다리는 중'), h('p.sub', {}, '보호자 승인이나 편의점 결제가 끝나면 물건이 저절로 들어와요. 그동안 놀고 있어도 돼요.'), btn('알겠음', () => close(), 'hi')], { label: '승인 기다리는 중', cls: 'mid' });
    if (r === 'err') toast('결제를 못 마쳤어요. 돈이 나갔다면 물건은 저절로 들어와요');
  }
  // 늦게 들어온 물건: 보호자 승인, 편의점 결제, 다른 폰에서 산 것
  function arrive(keys) { const n = Store.give(keys); if (n && !busy) { refresh(); Snd.play('coin'); toast(`산 물건 ${n}개가 들어왔어요`); } return n; }
  async function restore() {
    if (busy || !till()) return; busy = true; toast('영수증 찾는 중…'); let keys = null; try { keys = await till().restore(); } catch (e) { /* 스토어에 연결이 안 됨 */ } busy = false;
    if (!keys) return toast('지금은 못 찾겠어요. 이따 다시 해보기'); const n = Store.give(keys); refresh(); toast(n ? `산 물건 ${n}개 되찾음` : keys.length ? '산 건 이미 다 들어 있어요' : '이 계정으로 산 게 없어요');
  }
  function opening(p) {
    const cv = h('canvas'), w = Math.min(330, App.W - 56), k = 356, bar = h('div.row.hide', {}, btn('닫기', () => close()), btn('붙이러 가기', () => { close(true); App.home(); App.play(); }, 'hi')); let t0 = null, st = 0;
    sheet([cv, bar], { label: p.name + ' 뜯는 중', lock: true, cls: 'mid', onclose: () => { tick.b = null; glad = performance.now() / 1000 + 4; refresh(); } }); const pw = 150, ph = 189, sp = p.items.map(() => 0);
    const draw = t => { if (!cv.isConnected) return; t0 ??= t; const q = t - t0, c = fit(cv, w, k), rip = clamp((q - .62) / .5); if (q > .6 && !st) { st = 1; Snd.play('rip'); }
      const gone = clamp((q - 1) / .4); c.save(); c.globalAlpha = 1 - gone; c.translate(w / 2 - pw / 2 + (q < .6 ? Math.sin(q * 70) * 5 * q : 0), 70 + ease.in(gone) * 170); pouch(c, p, pw, ph, { t, rip, inside: q < .72 }); c.restore();
      if (q > .72) p.items.forEach((id, n) => { const u = clamp((q - .72 - n * .09) / .5); if (!u) return; if (!sp[n]) { sp[n] = 1; Snd.play('pop'); } const e = ease.back(u), x = lerp(w / 2, w * (.18 + (n % 3) * .32), e), y = lerp(175, 92 + Math.floor(n / 3) * 122, e) - Math.sin(u * Math.PI) * 16; Stickers.draw(c, id, x, y, lerp(40, w * .33, e), (hash(n * 7) - .5) * .35 + (1 - u) * 3, { t: t + n * .3 }); });
      if (q > 1.75) { c.globalAlpha = clamp((q - 1.75) * 4); Art.letter(c, '필통에 넣어둠', w / 2, k - 32, 30); if (st === 1) { st = 2; Snd.play('spark'); bar.classList.remove('hide'); UI.ink(bar); } } };
    tick.b = draw; draw(performance.now() / 1000);
  }
  function postit() {
    let col = 0; const S = Store.s, cv = h('canvas'), inp = h('input', { id: 'note-text', maxlength: '8', placeholder: '여덟 글자까지', 'aria-label': '쪽지에 쓸 말', autocomplete: 'off', enterkeyhint: 'done' });
    const text = () => Store.tidy(inp.value, 8), show = () => { const c = fit(cv, 170, 170); Stickers.draw(c, `note:${text() || '…'}|${col}`, 85, 85, 180, -.03, { px: 520 }); }, dots = h('div.dots', { role: 'group', 'aria-label': '색' }, Stickers.NOTE_COL.map((q, n) => h('button', { style: `background:${q}`, 'aria-label': `색 ${n + 1}`, 'aria-pressed': String(n === 0), onclick: e => { col = n; dots.querySelectorAll('button').forEach((b, m) => b.setAttribute('aria-pressed', String(m === n))); Snd.play('tap'); show(); } })));
    inp.addEventListener('input', show); inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
    sheet([h('h2', {}, '직접 쓰는 쪽지'), cv, inp, dots, btn(['만들기', h('span.cost', {}, S.pen ? '무제한' : S.free > 0 ? `공짜 ${S.free}번` : [i('rice'), String(NOTE)])], () => {
      const v = text(); if (!v) return toast('빈 종이를 붙이면 좀 무서움'); if (!Store.clean(v)) return toast('그 말은 붙일 수 없음'); if (!S.pen) { if (S.free > 0) S.free--; else if (!Store.pay(NOTE)) return poor(NOTE - S.rice); }
      const id = `note:${v}|${col}`; Store.addNote(id); Snd.play('spark'); close(true); refresh(); toast('필통 맨 앞에 넣음');
    }, 'hi', { id: 'btn-note' }), !S.pen && h('button.link', { id: 'btn-pen', onclick: () => { Snd.play('tap'); detail(PEN); } }, ['무제한으로 쓰기 · ', tag('note')])], { label: '쪽지 쓰기', cls: 'mid', top: true }); document.fonts?.load('700 40px Gaegu', '가').then(show); show();
  }

  /* ---- 가게 화면 ---- */
  const LINES = ['천천히 골라.\n일어나기 귀찮음.', '계산은 이따가.\n…아니 지금.', '그거 귀엽지.\n나도 샀음.', '학생, 등에 뭐 붙었어.']; let line = 0, glad = 0; // glad: 방금 팔아서 신난 동안. 이때만 순정만화 얼굴이 된다
  const tick = { a: null, b: null, n: 0 }; let where = null, refresh = () => where?.();
  function store() {
    where = store; const hero = h('canvas.hero', { onclick: () => { line = (line + 1) % LINES.length; Snd.play('mumble', 4); } }), cs = [], w = Math.min(196, (App.W - 46) / 2);
    const grid = h('div.grid2', {}, PACKS.slice(1).map(p => { const cv = h('canvas'); cs.push([cv, p]); return h('button.pack', { 'data-pack': p.id, 'aria-label': `${p.name} 팩 ${owned(p) ? '보유 중' : ''}`, onclick: () => { Snd.play('pop'); detail(p); } }, cv, h('span.price' + (owned(p) ? '.own' : ''), {}, owned(p) ? '갖고 있음' : cost(p))); }),
      h('button.pack.make', { 'data-ink': 'soft', id: 'btn-postit', onclick: () => { Snd.play('pop'); postit(); } }, h('canvas', { 'data-note': '1' }), h('b', {}, '직접 쓰는 쪽지'), h('span.price', {}, Store.s.pen ? '무제한' : Store.s.free > 0 ? `공짜 ${Store.s.free}번` : [i('rice'), String(NOTE)])));
    App.page('문방구', [hero, grid, deal() && h('button.banner', { 'data-ink': 'hi', id: 'btn-all', onclick: () => { Snd.play('tap'); detail(ALL); } }, h('b', {}, `${ALL.name} · ${tag('all')}`), h('span', {}, ALL.copy)),
      h('p.tiny', {}, till()?.fake ? '시제품이라 실제 결제는 되지 않아요.' : till() ? '한 번 사면 계속 써요. 게임이 유리해지지는 않아요.' : '스티커 팩은 앱에서 살 수 있어요.'), till() && !till().fake && h('button.link.mid', { id: 'btn-restore', onclick: () => { Snd.play('tap'); restore(); } }, '산 게 안 보이면 구매 복원')]);
    tick.a = t => { const W = App.pageW, c = fit(hero, W, 156), sold = t < glad, L = sold ? '고객님…\n또 와 줄 거지?' : LINES[line]; const p = new Ink.Pen(c, { seed: 4, boil: Math.floor(t * 6) }); const x = W * .24; c.save(); c.translate(x, 170); c.scale(.5, .5); Bao.draw(c, { wild: sold ? 'rose' : null, face: sold ? 'love' : line === 0 ? 'sleep' : line === 2 ? 'smug' : line === 3 ? 'sus2' : 'idle', mark: 'none', acc: 'shop', t, boil: Math.floor(t * 6), lw: 1.5, blink: t % 3.1 < .12 }); c.restore(); c.fillStyle = '#fff'; c.fillRect(0, 137, W, 30); p.line([[-6, 137], [W * .4, 139], [W + 6, 136]], { w: 4.5, step: 14 });
      p.shape([[x - 43, 114, 1], [x + 43, 113, 1], [x + 48, 142, 1], [x - 48, 143, 1]], { w: 3.4, step: 9, loose: 1 }); p.text('사장바오', x, 129, 21); Art.bubble(c, L, W * .66, 62, { size: 22, boil: Math.floor(t * 6), tail: [W * .35, 84] });
      const lite = tick.n++ % 3; cs.forEach(([cv, q], n) => { if (!q.holo && cv._d) return; if (q.holo && cv._d && lite) return; cv._d = 1; pouch(fit(cv, w, w * 1.24), q, w, w * 1.24, { t }); }); const nt = grid.querySelector('[data-note]'); if (nt && !nt._d) { nt._d = 1; const z = w * .72, cc = fit(nt, z, z); Stickers.draw(cc, 'note:할 말 있음|1', z * .4, z * .46, z * .72, -.12); Stickers.draw(cc, 'note:집에 감|3', z * .64, z * .6, z * .7, .1); } };
    tick.a(performance.now() / 1000);
  }
  function book() {
    where = book; const S = Store.s, cs = [], n = Store.deck().length, cell = (id, state) => { const cv = h('canvas'), on = S.kase.includes(id) && Store.can(id); cs.push([cv, id]); return h('button.cell' + (on ? '.on' : '') + (state === 'no' ? '.no' : ''), { 'data-st': id, 'aria-pressed': state === 'no' ? null : String(on), 'aria-label': Stickers.nameOf(id) + (state === 'no' ? ' (없음)' : ''), onclick: () => { if (state === 'no') { Snd.play('pop'); detail(Stickers.packOf[id]); return; } const r = Store.toggle(id); if (r === 'max') return toast('필통이 꽉 참 (12장)'); if (r === 'min') return toast('네 장은 있어야 함'); Snd.play(S.kase.includes(id) ? 'stick' : 'peel'); refresh(); } }, cv, state > 0 && h('em', {}, `${state}번`), h('span', {}, id.startsWith('note:') ? id.slice(5, -2) : Stickers.nameOf(id))); };
    const loose = Object.keys(S.loose).filter(k => S.loose[k] > 0 && !Store.has(k) && Stickers.valid(k)), top = document.querySelector('#page .scroll')?.scrollTop || 0, same = document.getElementById('page')?.dataset.t === '스티커북';
    App.page('스티커북', [h('p.lead', {}, `필통 ${n}/12 · 눌러서 넣고 빼기`),
      h('section', {}, h('h3', {}, '내가 쓴 쪽지'), h('div.grid3', {}, S.notes.map(id => cell(id, 0)), h('button.cell.add', { onclick: () => { Snd.play('pop'); postit(); } }, h('i', { icon: 'plus' }), h('span', {}, '새로 쓰기')))),
      loose.length > 0 && h('section', {}, h('h3', {}, '주운 스티커 (쓰면 없어짐)'), h('div.grid3', {}, loose.map(id => cell(id, S.loose[id])))),
      PACKS.map(p => { const has = Store.has(p.items[0]); return h('section', {}, h('h3', {}, p.name, !has && h('button.link', { onclick: () => { Snd.play('pop'); detail(p); } }, '사러 가기')), h('div.grid3', {}, p.items.map(id => cell(id, has ? 0 : 'no')))); })]);
    if (same) document.querySelector('#page .scroll').scrollTop = top;
    tick.a = t => { const lite = tick.n++ % 3; for (const [cv, id] of cs) { const ho = Stickers.isHolo(id) && Store.has(id); if (cv._d && (!ho || lite)) continue; cv._d = 1; Stickers.into(cv, id, 82, t); } }; tick.a(performance.now() / 1000);
  }
  window.Shop = { store, book, detail, poor, arrive, restore, goods: { PEN, ALL }, refresh: () => refresh(), leave() { where = tick.a = null; }, tick(t) { tick.a?.(t); }, tickSheet(t) { tick.b?.(t); }, pouch };
})();
