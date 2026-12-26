/* 등짝네컷 --------------------------------------------------------------
   한 판이 끝나면 나오는 자랑·놀림용 사진. 1080 x 1620 한 장.
------------------------------------------------------------------------ */
(function () {
  const { lerp, INK } = Ink, W = 1080, H = 1620;
  const FRAMES = { // price: 밥풀
    ink: { name: '먹지', bg: '#17171a', fg: '#fff', price: 0 }, white: { name: '도화지', bg: '#fff', fg: '#17171a', price: 0 },
    lime: { name: '형광펜', bg: '#e8ff47', fg: '#17171a', price: 150 }, pink: { name: '딸기우유', bg: '#ffc4e1', fg: '#17171a', price: 150 },
    check: { name: '체크 이불', bg: '#cfe6ff', fg: '#17171a', price: 150, check: '#ffffff' },
  };
  function make(R, { deco = [], frame = 'ink', nick = '이따바오', date = new Date() } = {}) {
    const F = FRAMES[frame] || FRAMES.ink, e = Art.off(W, H), c = e.getContext('2d'), M = 46, G = 22, cw = (W - M * 2 - G) / 2, ch = 640;
    c.fillStyle = F.bg; c.fillRect(0, 0, W, H); if (F.check) { c.fillStyle = F.check; c.globalAlpha = .75; for (let x = 0; x < W; x += 108) c.fillRect(x, 0, 54, H); c.globalAlpha = .5; for (let y = 0; y < H; y += 108) c.fillRect(0, y, W, 54); c.globalAlpha = 1; }
    const cut = (i, fn) => { const x = M + (i % 2) * (cw + G), y = M + Math.floor(i / 2) * (ch + G); c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, cw, ch); c.clip(); c.fillStyle = '#fff'; c.fillRect(0, 0, cw, ch); fn(cw, ch); c.restore(); if (F.bg === '#fff') { c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(x, y, cw, ch); } };
    const guy = (x, y, s, o, list = [], front = false) => { c.save(); c.translate(x, y); c.scale(s, s); Bao.draw(c, { lw: s < 1 ? 1.25 : 1, t: .35, view: front ? 'front' : 'back', on: q => { if (front) onBody(q, o.deco || []); onBody(q, list.filter(k => (k.z === 2) === front), 1e9, 1.2); }, ...o }); c.restore(); };
    const cap = (str, w, h, size = 44) => { c.fillStyle = 'rgba(255,255,255,.92)'; const tw = Math.min(w - 30, Art.width(c, str, size) + 40); c.fillRect((w - tw) / 2, h - 82, tw, 62); Art.letter(c, str, w / 2, h - 50, size, { edge: null }); };
    const me = R.me, front = R.by(R.front), hogu = R.hogu, fit = (q, room, s) => Math.min(s, room / (286 + Bao.tallFor(q))); // 머리에 얹은 것이 사진 위에서 잘리지 않게
    cut(0, (w, h) => { guy(w / 2, h - 118, fit(me, h - 126, 1.5), { face: 'idle', deco, prop: Bao.propFor(me) }, [], true); cap('조회 전. 아직 평화로움', w, h, 40); });
    cut(1, (w, h) => { guy(w * .5, h - 96, fit(front, h - 104, 1.62), { mark: front.on.length ? '…' : 'z', tag: front.name, prop: Bao.propFor(front) }, front.on); const p = new Ink.Pen(c, { seed: 6, lw: 1.4 }); Bao.noodle(p, w * .95, h + 40, w * .66, h * .56, { bend: -.1, w: 38, hs: 2 }); cap('범행 현장', w, h); });
    cut(2, (w, h) => { if (R.caughtBy != null) { const wild = R.wild || 'noir', who = R.by(R.caughtBy), J = Bao.WILD[wild].joke, z = J ? 1.52 : 2.12, y = J ? h * .4 : h * .47; Bao.WILD[wild].bg(c, w, h, w / 2, y + 4, 104 * z, .35, 2); guy(w / 2, y + (J ? 196 * z : 420), z, { face: 'stare', wild, mark: 'none', mute: !J, pick: R.nth, name: who.name, foe: nick, full: 1, wide: w / 2 / z, low: (h - 98 - y) / z, prop: Bao.propFor(who) }, who.on, true); cap(`${R.by(R.caughtBy).name}한테 걸림`, w, h); } else { guy(w / 2 - 4, h - 112, fit(me, h - 120, 1.5), { face: 'lie', deco, prop: Bao.propFor(me) }, me.on, true); cap('끝까지 딴청', w, h); } });
    cut(3, (w, h) => { guy(w / 2, h - 96, fit(hogu, h - 104, 1.62), { mark: 'ㅠ', tag: hogu.name, prop: Bao.propFor(hogu) }, hogu.on); cap(`오늘의 호구바오 ${hogu.minus}장`, w, h, 40); });
    const y = M * 2 + ch * 2 + G; c.fillStyle = F.fg; Art.letter(c, '등에 뭐 붙었어..', W / 2, y + 60, 92, { color: F.fg, edge: null });
    const d = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
    Art.letter(c, `${nick} ${me.rank}등  ·  붙임 ${me.plus}점  ·  내 등 ${me.minus}장  ·  ${d}`, W / 2, y + 142, 40, { color: F.fg, edge: null });
    return e;
  }
  window.Photo = { make, FRAMES };
})();
