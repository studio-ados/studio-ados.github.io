/* 홈 · 꾸미기 · 대기실 · 결과 공개 화면 ------------------------------------ */
(function () {
  const { Pen, noise, hash, lerp, clamp, ease, TAU, INK } = Ink, ST = 62;
  const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
  const HI = '#e8ff47';

  // 공통: 한 마리 세워두고 돌리기
  class Stand {
    constructor() { Object.assign(this, { t: 0, turn: 0, tt: 0, sq: 0, face: 'idle', ft: 0, line: '', lt: 0, dy: 0, wild: null }); }
    layout(W, H, dpr, top, bot) { const gy = H - bot - 14, s = Math.min((gy - top) / 350, W * .97 / 268, 1.42); this.L = { W, H, dpr, top, gy, s, cx: W / 2 }; }
    tick(dt) { this.t += dt; this.turn = clamp(this.turn + (this.tt ? 1 : -1) * dt * 7.5); this.sq = Math.max(0, this.sq - dt * 4); if ((this.ft -= dt) <= 0) { this.face = 'idle'; this.wild = null; } if ((this.lt -= dt) <= 0) this.line = ''; }
    get back() { return this.turn > .5; }
    say(line, face, sec = 1.7, wild = null) { this.line = line; this.lt = sec; if (face) { this.face = face; this.ft = sec; this.wild = wild; } }
    unit(x, y) { const L = this.L; return [(x - L.cx) / L.s, (y - L.gy) / L.s]; }
    body(c, on, o = {}) { const L = this.L, sx = Math.max(.04, Math.abs(Math.cos(this.turn * Math.PI))), back = this.back; Art.shadow(c, L.cx, L.gy + 4, 96 * L.s, 3); c.save(); c.translate(L.cx, L.gy); c.scale(L.s * sx * (1 + this.sq * .05), L.s * (1 - this.sq * .07)); Bao.draw(c, { view: back ? 'back' : 'front', face: this.face, wild: this.wild, lay: this.lay || 0, t: this.t, boil: Math.floor(this.t * 7), blink: this.face === 'idle' && this.t % 3.7 < .12, on: q => on(q, back), ...o }); c.restore(); }
  }

  /* ---- 홈: 등에 붙은 걸 뗀다 ---- */
  const TALK = [['나 이따바오.\n이따 봐요.', 'idle'], ['이따가.', 'idle'], ['왜.', 'hm'], ['5분만.', 'sleep'], ['숙제? 이따가 함.', 'whistle'], ['다크서클 아님.\n무늬임.', 'sus2'], ['집에 가고 싶음.', 'sob'], ['배고픔.', 'derp'], ['누르지 마.', 'angry'], ['다이어트는\n내일부터.', 'tongue'], ['화내는 것도\n이따가 함.', 'sus'], ['졸림.', 'sleep']];
  // 세 번에 한 번은 그림체가 통째로 바뀐다(wild.js)
  const WILDLY = { noir: ['자꾸 누르지 마.', 'angry'], flood: ['집에\n보내 줘.', 'sob'], rose: ['오늘 급식\n돈가스래.', 'wow'], shake: ['내일\n월요일임.', 'shock'], dark: ['방금 그거\n단톡에 보냄.', 'stare'], grin: ['숙제 안 한 애\n또 있음.', 'smug'], sketch: ['나 좀\n생긴 듯.', 'idle'], scrawl: ['오늘은\n대충 그려짐.', 'idle'] }, POKE = Bao.deal(Object.keys(WILDLY));
  class Home extends Stand {
    constructor(app) { super(); this.app = app; this.pull = null; this.fall = []; this.nag = 1.2; }
    flip(on) { this.tt = on ?? !this.tt ? 1 : 0; this.line = ''; this.flat = 0; Snd.play('look'); this.app.homeUI(); }
    down(x, y, id) {
      const S = Store.s, L = this.L, [bx, by] = this.unit(x, y);
      if (this.flat) { this.flat = 0; Snd.play('boing'); this.say('일어나긴 했음.', 'idle'); return; }
      if (this.back) for (let i = S.back.length - 1; i >= 0; i--) { const k = S.back[i]; if (Math.hypot(k.x - bx, k.y - by) < 37) { this.pull = { k, id, x0: x, y0: y, x, y, d: 0, tick: 0, dx: 1, dy: 0 }; return; } }
      this.swipe = { id, x };
      if (Math.abs(bx) < 110 && by > -310 && by < 10) { this.sq = 1; Snd.play('boing'); if (!this.back) { this.poke = (this.poke || 0) + 1; if (this.poke % 3) this.say(...pick(TALK)); else { const k = POKE(); this.say(...WILDLY[k], 2.4, k); Snd.play('caught'); } } else if (!S.back.length) this.say(pick(['없음.', '깨끗함.', '이따 또 붙겠지.'])); }
    }
    move(x, y, id) {
      const w = this.swipe; if (w && w.id === id && Math.abs(x - w.x) > 52) { this.swipe = null; this.flip(); return; }
      const p = this.pull; if (!p || p.id !== id) return; p.x = x; p.y = y; const dx = (x - p.x0) / this.L.s, dy = (y - p.y0) / this.L.s, d = Math.hypot(dx, dy); if (d > 3) { const f = p.d < 8 ? 1 : .25; p.dx = lerp(p.dx, dx / d, f); p.dy = lerp(p.dy, dy / d, f); const n = Math.hypot(p.dx, p.dy) || 1; p.dx /= n; p.dy /= n; }
      p.d = d; if (Math.abs(d - p.tick) > 8 && !p.off) { p.tick = d; Snd.play('crackle'); } if (d > ST * 1.5 && !p.off) { p.off = true; Snd.play('peel'); this.sq = .8; const S = Store.s; S.back = S.back.filter(q => q !== p.k); Store.save(true); this.app.homeUI(); }
    }
    up(id) { this.swipe = null; const p = this.pull; if (!p || p.id !== id) return; this.pull = null; if (p.off) { this.fall.push({ id: p.k.id, x: p.x, y: p.y, t: 0 }); this.app.peeled(p.k); } else if (p.d > 4) { this.snap = { ...p, t: 0 }; Snd.play('stick'); } }
    step(dt) { this.tick(dt); for (const f of this.fall) f.t += dt; this.fall = this.fall.filter(f => f.t < .5); if (this.snap && (this.snap.t += dt) > .12) this.snap = null; if (!this.line && !this.tt && Store.s.back.length && (this.nag -= dt) < 0) { this.nag = 7; this.voice = 4.6; } if (this.voice) this.voice = Math.max(0, this.voice - dt);
      this.idle = this.tt || this.line || this.voice || this.pull ? 0 : (this.idle || 0) + dt; if (this.idle > 8 && !this.flat) { this.flat = 1; Snd.play('drop'); } this.lay = clamp((this.lay || 0) + (this.flat ? dt * 2.4 : -dt * 5)); if (this.flat) this.face = 'sleep'; } // 할 일이 없으면 눕는다
    peelDraw(c, p) { const k = p.k, R = ST * .5, d = p.snapD ?? p.d, gx = -p.dx * R, gy = -p.dy * R; Stickers.drawPeel(c, k.id, k.x, k.y, ST, k.r, gx, gy, gx + p.dx * d * 1.12, gy + p.dy * d * 1.12, { t: this.t }); }
    frame(c) {
      const L = this.L, S = Store.s, t = this.t, boil = Math.floor(t * 7); c.clearRect(0, 0, L.W, L.H);
      // 제목
      const z = Math.min(L.W * .148, 64), y = 58 + z * .72, str = '등에 뭐 붙었어', w = Art.width(c, str, z), x0 = L.cx - w / 2 - z * .16, p = new Pen(c, { seed: 77, boil: 0 });
      c.save(); c.translate(L.cx, y); c.rotate(-.025); c.translate(-L.cx, -y); p.line([[x0 - 8, y + z * .3], [L.cx, y + z * .2], [x0 + w + z * .44, y + z * .26]], { w: z * .5, color: HI, taper: .8 }); Art.letter(c, str, x0, y, z, { align: 'left', edge: null, bold: .05 }); for (let i = 0; i < 2; i++) p.dot(x0 + w + z * (.12 + i * .2), y + z * .22 - Math.max(0, Math.sin(t * 4 - i)) * 5, z * .062); c.restore();
      // 몸
      const P = this.pull && !this.pull.off ? this.pull : this.snap ? { ...this.snap, snapD: this.snap.d * (1 - this.snap.t / .12) } : null;
      this.body(c, (q, back) => { if (back) { for (const k of S.back) if (!P || P.k !== k) Stickers.draw(q, k.id, k.x, k.y, ST, k.r, { t }); if (P) this.peelDraw(q, P); } else onBody(q, decoOf(S.deco), 1e9, t); }, { tag: this.back && (S.seen.peel || !S.back.length) ? S.nick || '이따바오' : null });
      if (this.pull?.off) Stickers.draw(c, this.pull.k.id, this.pull.x, this.pull.y - 30, ST * L.s * 1.25, clamp((this.pull.x - this.pull.x0) * .002, -.4, .4), { t });
      for (const f of this.fall) { const k = ease.in(f.t / .5); Stickers.draw(c, f.id, lerp(f.x, 60, k), lerp(f.y - 30, 26, k), ST * L.s * lerp(1.25, .3, k), k * 2, { t }); }
      if (this.line) Art.bubble(c, this.line, L.cx, L.gy - 50 * L.s, { size: 26, boil, tail: [L.cx + 2 * L.s, L.gy - (this.back ? 100 : 130) * L.s] });
      else if (this.voice && !this.back) { const k = clamp((4.6 - this.voice) / .2); Art.bubble(c, '야. 너 등에 뭐 붙었어..', L.cx - 8, L.gy - 44 * L.s, { size: 25, boil, tail: [-30, L.gy - 4 * L.s], pop: ease.back(k) }); if (this.voice < 2.9) Art.bubble(c, '이따 뗄게.', L.cx + 78 * L.s, L.gy - 104 * L.s, { size: 27, boil, tail: [L.cx + 20 * L.s, L.gy - 138 * L.s], pop: ease.back(clamp((2.9 - this.voice) / .15)) }); }
      // 떼는 법
      if (this.back && this.turn > .95 && S.back.length && !S.seen.peel && !this.pull) { const k = S.back[S.back.length - 1], u = (t * .6) % 1, m = ease.io(clamp(u / .65)), p2 = new Pen(c, { seed: 8, boil, lw: 1.2 }); c.save(); c.globalAlpha = u > .85 ? (1 - u) / .15 : 1; Bao.paw(p2, L.cx + (k.x + 14 + m * 96) * L.s, L.gy + (k.y + 34 - m * 30) * L.s, -Math.PI / 2 - .2, 1.3 * L.s); c.restore(); Art.bubble(c, '잡고 쭉 떼기', L.cx, L.gy - 196 * L.s, { size: 24, boil, fill: HI }); }
    }
  }

  /* ---- 꾸미기: 내 앞모습에 붙인다(자랑용) ---- */
  class Deco extends Stand {
    constructor(app) { super(); this.app = app; }
    add(id) { const S = Store.s; if (S.deco.length >= 6) { UI.toast('여섯 장까지. 더 붙이면 얼굴이 없음.'); return; } const at = Bao.SPOTS[S.deco.length]; S.deco.push([id, at[0] + Math.round(rnd(-6, 6)), at[1] + Math.round(rnd(-6, 6)), +rnd(-.2, .2).toFixed(2)]); this.sq = 1; Snd.play('stick'); this.pop = { i: S.deco.length - 1, t: 0 }; if (Stickers.isHolo(id)) { Snd.play('spark'); this.say('번쩍.', 'smug', 1.3); } Store.save(true); }
    down(x, y, id) { const S = Store.s, [bx, by] = this.unit(x, y); for (let i = S.deco.length - 1; i >= 0; i--) { const k = S.deco[i]; if (Math.hypot(k[1] - bx, k[2] - by) < 38) { S.deco.push(S.deco.splice(i, 1)[0]); this.drag = { k, id, ox: k[1] - bx, oy: k[2] - by, m: 0 }; Snd.play('pick'); return; } } if (Math.abs(bx) < 110) { this.sq = 1; Snd.play('boing'); } }
    move(x, y, id) { const d = this.drag; if (!d || d.id !== id) return; const [bx, by] = this.unit(x, y), nx = Math.round(bx + d.ox), ny = Math.round(by + d.oy); d.m += Math.hypot(nx - d.k[1], ny - d.k[2]); d.k[1] = nx; d.k[2] = ny; }
    up(id) { const d = this.drag; if (!d || d.id !== id) return; this.drag = null; const S = Store.s; if (d.m < 6) { d.k[3] = +(((d.k[3] + .35 + 3.14) % 6.28) - 3.14).toFixed(2); Snd.play('rustle', .6); } else if (Math.abs(d.k[1]) > 112 || d.k[2] > 14 || d.k[2] < -300) { S.deco = S.deco.filter(k => k !== d.k); Snd.play('peel'); UI.toast('떼어냄'); } else Snd.play('stick'); Store.save(true); }
    step(dt) { this.tick(dt); if (this.pop && (this.pop.t += dt) > .4) this.pop = null; }
    frame(c) { const L = this.L, t = this.t, boil = Math.floor(t * 7); c.clearRect(0, 0, L.W, L.H); this.body(c, q => Store.s.deco.forEach((k, i) => { if (!Stickers.valid(k[0])) return; Stickers.draw(q, k[0], k[1], k[2], ST, k[3], { t: t + k[1] * .01, scale: this.pop?.i === i ? lerp(1.7, 1, ease.elastic(this.pop.t / .4)) : this.drag?.k === k ? 1.14 : 1 }); })); if (this.line) Art.bubble(c, this.line, L.cx + 74 * L.s, L.gy - 304 * L.s, { size: 25, boil, tail: [L.cx + 46 * L.s, L.gy - 238 * L.s] }); }
  }

  /* ---- 대기실: 같은 반에 모인 사람들. 기다리면서도 붙일 수 있다 ---- */
  const POKED = Bao.deal(['noir', 'flood', 'shake', 'grin', 'scrawl', 'dark', 'rose']);
  class Lobby {
    constructor(app) { this.app = app; this.t = 0; this.fx = {}; this.on = {}; this.seen = {}; this.mine = []; this.n = 0; }
    layout(W, H, dpr, top, bot) { const h = (H - bot - top) / 2; this.L = { W, H, top, cw: W / 2, ch: h, s: Math.min((h - 34) / 356, W / 2 / 276) }; } // 머리에 얹은 것까지 들어가게
    cell(i) { const L = this.L; return [L.cw * (i % 2 + .5), L.top + L.ch * (Math.floor(i / 2) + 1) - 30]; }
    who() { return this.app.crew(); }
    hear(list) { for (const p of list) { const top = this.seen[p.peer] || 0; let m = top; for (const e of Array.isArray(p.presence.lb) ? p.presence.lb : []) { if (!Array.isArray(e) || !(e[0] > top)) continue; m = Math.max(m, e[0]); if (this.seen[p.peer] === undefined && this.t < .5) continue; this.put(e[1], Store.idOf(e[2]), clamp(+e[3] || 0, -90, 90), clamp(+e[4] || 0, -250, -30), +e[5] || 0, p.sameTab); } this.seen[p.peer] = m; } }
    put(peer, id, x, y, r, local) { const a = this.on[peer] ||= []; a.push({ id, x, y, r, t: this.t }); if (a.length > 24) a.shift(); const wild = Math.random() < .34 ? peer === Net.me ? 'shake' : POKED() : null; this.fx[peer] = { sq: 1, face: peer === Net.me ? 'shock' : pick(['ouch', 'shock', 'angry', 'cry']), wild, ft: wild ? 1.7 : 1.1 }; Snd.play(local ? 'stick' : 'slap'); }
    down(x, y) { const L = this.L, P = this.who(); for (let i = 0; i < 4; i++) { const [cx, cy] = this.cell(i), bx = (x - cx) / L.s, by = (y - cy) / L.s; if (!P[i] || Math.abs(bx) > 100 || by < -300 || by > 10) continue; if (P[i].me) { this.fx[P[i].peer] = { sq: 1, face: 'tongue', ft: 1 }; this.app.swap(); Snd.play('boing'); return; } const id = pick(Store.deck()), r = +rnd(-.35, .35).toFixed(2), [X, Y] = Bao.snap(bx, by); this.mine.push([++this.n, P[i].peer, id, X, Y, r]); this.mine = this.mine.slice(-8); this.seen[Net.me] = this.n; Net.set({ lb: this.mine }); this.put(P[i].peer, id, X, Y, r, true); return; } }
    move() {} up() {}
    step(dt) { this.t += dt; for (const k in this.fx) { const f = this.fx[k]; f.sq = Math.max(0, f.sq - dt * 4); f.ft -= dt; } }
    frame(c) {
      const L = this.L, t = this.t, boil = Math.floor(t * 7), P = this.who(); c.clearRect(0, 0, L.W, L.H);
      for (let i = 0; i < 4; i++) { const [x, y] = this.cell(i), q = P[i], f = q && this.fx[q.peer] || { sq: 0, ft: 0 }; c.save(); c.translate(x, y); c.scale(L.s * (1 + f.sq * .06), L.s * (1 - f.sq * .08));
        if (q) { Bao.draw(c, { face: f.ft > 0 ? f.face : q.busy ? 'sleep' : 'idle', ...(f.ft > 0 && f.wild ? { wild: f.wild, mark: 'none' } : {}), t: t + i * 1.9, boil, seed: i * 5, lw: 1.35, blink: (t + i) % 3.9 < .12, wear: q.hat, ...(q.me ? { halo: 10, prop: 'me' } : {}), on: z => { onBody(z, decoOf(q.deco).map(k => ({ ...k, id: Store.idOf(k.id) })), 1e9, t); onBody(z, this.on[q.peer] || [], t, t); } }); }
        else Bao.draw(c, { face: 'sleep', mark: 'none', t: 0, boil: 0, seed: i * 5, lw: 1.5, ink: '#dcdce2' });
        c.restore(); Art.letter(c, q ? q.nick + (q.me ? ' (나)' : '') : '빈자리', x, y + 18, 21, { color: q ? INK : '#8b8b94' }); }
    }
  }

  /* ---- 결과 공개: 내 등에 몇 장? ---- */
  const RANKED = [, 'rose', 'noir', 'scrawl', 'flood'], DING = { rose: 'spark', noir: 'caught', scrawl: 'boing' }; // 등수마다 그림체가 다르다. 3등은 대충 그려 준다
  class Reveal extends Stand {
    constructor(app, R, deco) { super(); Object.assign(this, { app, R, deco, k: 0, n: 0 }); this.list = R.me.on.filter(q => q.z < 2); this.faceOn = R.me.on.filter(q => q.z === 2); Snd.play('drum'); }
    layout(W, H, dpr, top, bot) { super.layout(W, H, dpr, 112, 30); this.A = this.L; const t2 = H - this.app.resultH - 18, s = Math.min((t2 - 60) / 330, 1.1); this.B = { ...this.L, gy: t2, s, cx: W * .5 }; }
    down() { if (this.t > .5 && !this.done) this.skip = true; else if (this.done) this.peek(this.who ? this.who.i : this.R.me.i); } move() {} up() {}
    // 순위표에서 이름을 누르면 그 사람 등을 보여준다. 한 번 더 누르면 나로 돌아온다
    peek(i) { if (!this.done) return; if (this.who?.i === i) { this.who = null; this.tt = 0; Snd.play('look'); return; } const q = this.R.by(i); this.who = q; this.list = q.on.filter(k => k.z < 2).map(k => ({ ...k, t: -9 })); this.n = this.list.length; this.turn = .3; this.tt = 1; this.sq = 1; Snd.play('look'); }
    step(dt) {
      if (this.skip && !this.done) dt *= 5; this.tick(dt); if (this.t > .95 && !this.tt && !this.done) { this.tt = 1; Snd.play('look'); }
      if (this.back && !this.done) { const want = Math.min(this.list.length, Math.floor((this.t - 1.25) / Math.min(.16, 1.5 / Math.max(1, this.list.length)))); while (this.n < want) { this.list[this.n].t = this.t; this.n++; Snd.play('stick'); this.sq = .6; }
        if (this.n >= this.list.length && this.t > 1.5) { this.hold = (this.hold || 0) + dt; if (this.hold > .75) { this.done = true; this.tt = 0; const r = this.R.me.rank; this.face = r === 1 ? 'smug' : r === 4 ? 'cry' : r === 2 ? 'whistle' : 'sus2'; this.ft = 1e9; Snd.play(r === 1 ? 'win' : r === 4 ? 'lose' : 'hit'); this.app.resultSheet(this.R); } } }
      this.k = clamp(this.k + (this.done ? dt * 2.6 : 0)); if (this.done) { this.face = this.ft > 0 ? this.face : 'idle'; if (!this.wild && (this.after = (this.after || 0) + dt) > .5) { this.wild = RANKED[this.R.me.rank]; this.sq = 1; if (DING[this.wild]) Snd.play(DING[this.wild]); } }
    }
    frame(c) {
      const A = this.A, B = this.B, k = ease.io(this.k), t = this.t, boil = Math.floor(t * 7); this.L = { ...A, gy: lerp(A.gy, B.gy, k), s: lerp(A.s, B.s, k), cx: lerp(A.cx, B.cx, k) }; const L = this.L; c.clearRect(0, 0, A.W, A.H);
      if (this.wild && !this.who) { c.save(); if (this.wild === 'noir') c.globalAlpha = .22; Bao.WILD[this.wild].bg(c, A.W, A.H, L.cx, L.gy - 196 * L.s, 104 * L.s, t, boil); c.restore(); } else if (this.done && this.R.me.rank === 1) Art.focus(c, A.W, A.H, L.cx, L.gy - 130 * L.s, 215 * L.s, boil, 44, '#d8d8de');
      this.body(c, (q, back) => { if (back) onBody(q, this.list.slice(0, this.n), t, t); else { onBody(q, this.deco, 1e9, t); onBody(q, this.faceOn, 1e9, t); } }, this.done && this.who ? { tag: this.back ? this.who.name : null, mark: 'none', wild: null, prop: Bao.propFor(this.who) } : { prop: Bao.propFor(this.R.me), ...(this.wild ? { mark: 'none' } : {}) });
      if (this.done && this.who && this.back) Art.letter(c, `${this.list.length}장`, A.W * .84, L.gy - 250 * L.s, 44, { rot: .08, scale: 1 + this.sq * .3 });
      if (!this.done) { Art.letter(c, this.back ? '내 등에…' : '내 등 공개', A.W / 2, 66, 44, { rot: -.02 }); if (this.back) Art.letter(c, `${this.n}장`, Math.min(A.W * .8, A.W - 26 - Art.width(c, `${this.n}장`, 66) / 2), 128, 66, { rot: .08, scale: 1 + this.sq * .3 }); }
    }
  }

  window.Scenes = { Home, Deco, Lobby, Reveal };
})();
