/* 조회시간 화면 ----------------------------------------------------------
   규칙은 engine.js가 정하고, 여기서는 보여주고 만지게만 한다.
   전부 똑같은 판다라서 누가 누군지 헷갈리면 끝이다. 그래서 저마다 머리에 다른 것을 얹고(Bao.propFor), 늘 셋을 같은 방식으로 보여준다.
     앞  앞사람의 등. 여기에 붙인다
     나  노란 테두리에 '나' 깃발. 앞 화면에서는 오른쪽 아래에 서 있고, 누르면 돌아본다
     뒤  내 등에 붙이는 사람. 돌아봤을 때만 보인다
   돌아보면 카메라가 줄 옆으로 빠져서 내 고개가 뒤로 돌아가는 게 보인다. 노란 쪽이 뒤, 흰 쪽이 앞.
------------------------------------------------------------------------ */
(function () {
  const { Pen, noise, hash, lerp, clamp, ease, TAU, INK } = Ink, { NONE, TELL, LOOK, T } = Engine;
  const ST = 62, HI = '#e8ff47'; // 몸에 붙은 스티커 크기(몸 좌표)
  const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);

  const CUT = 1.4; // 걸렸을 때 장면 길이. 벌서는 시간(T.stun)과 같이 끝난다
  const RUSH = 7; // 끝나기 몇 초 전부터 그릴 시간이 없어지나. 붙이는 자리와 규칙은 그대로고 그림만 무너진다
  const CALM = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const SAY = {
    ready: ['에~ 학생 여러분'],
    h1: ['짧게 하겠습니다', '첫째,', '제가 어렸을 때는', '둘째,', '여기서 잠깐', '셋째가 뭐였더라'],
    flip: ['뒤로~ 돌아!'],
    h2: ['에~ 마지막으로', '진짜 마지막으로', '끝으로 한마디만', '정말 끝으로', '이상… 은 아니고', '다시 한번 말하지만'],
    end: ['이상. 해산!'],
    rush: ['시간 관계상 생략!', '이하 생략'], // 진짜로 전부 생략한다. 그림까지
  };
  const LOOKED = ['뭐.', '…너냐?', '방금 뭐지', '이따 두고 봐', '왜 봐', '기분 탓인가'], CAUGHT = ['야.', '손.', '뭐 해?', '다 보임.', '걸렸다.'], LATER = ['혼내는 건 이따가', '이따 혼남', '화내기도 귀찮음'], INNOCENT = ['왜.', '나 아님.', '이따 얘기해.', '날씨 좋네.', '뭐가?', '안 했는데.', '왜요. 제가 붙인\n바오처럼 생겼나요?'];
  // 그림체가 바뀌는 순간. 앞 묶음이 밈과 제목 패러디(meme.js), 뒤 묶음이 극단적인 그림체, 망가진 그림체, 명화와 형식 패러디(wild.js, wreck.js, parody.js). 표정이 바뀌면 저절로 풀린다
  const CUTS = Bao.mix(['molu', 'geuk', 'king', 'slow', 'arrest', 'crown', 'zip', 'but', 'reflect', 'buy', 'load', 'liz', 'ell', 'rofan', 'hunter', 'blade', 'poster'], ['noir', 'dark', 'grin', 'sketch', 'rose', 'scrawl', 'nofile', 'loose', 'undone', 'words', 'typed', 'pixel', 'team', 'melt', 'poly', 'moai', 'pearl', 'mona', 'pharaoh', 'starry', 'miin', 'thinker', 'napo', 'tile', 'drama', 'ko', 'ghost', 'pick', 'exam', 'tarot']),
    BUSTS = Bao.mix(['molu', 'sorry', 'muffle', 'crumb', 'zip', 'load', 'liz', 'buy', 'kick', 'quake', 'news', 'mug', 'cctv'], ['shake', 'flood', 'loose', 'typed', 'words', 'nofile', 'scream', 'wave', 'culprit']), wildOf = v => v.wild && v.wf === v.face ? v.wild : null, turnTo = (v, k) => { v.wild = k; v.nth = k ? Bao.nth(k) : 0; return k; };

  // 몸 위의 스티커들. now를 주면 방금 붙은 건 통 튄다
  function onBody(c, list, now = 1e9, t = 0) {
    for (const k of list) { const a = now - (k.t ?? -9), s = a < .4 ? lerp(1.7, 1, ease.elastic(a / .4)) : 1; Stickers.draw(c, k.id, k.x, k.y, ST, k.r, { t: t + k.x * .01, scale: s }); }
  }
  // 옆을 보는 몸에 붙은 스티커: 얼굴 건 고개를 따라 돌고, 배에 붙은 건 앞쪽으로 밀린다
  const aside = (list, yaw, d) => list.map(k => ({ ...k, x: k.y < -118 ? Bao.yawX(k.x, k.y, yaw) : k.x * .6 + 34 * d }));
  const decoOf = d => (Array.isArray(d) ? d : []).map(q => ({ id: q[0], x: q[1], y: q[2], r: q[3] || 0 })).filter(q => Stickers.valid(q.id));

  class MatchView {
    constructor(eng, { deck, tut = false, hud = {}, onEnd } = {}) {
      Object.assign(this, { eng, hud, onEnd, tut: tut ? { a: 0, b: 0, c: 0, wait: 0 } : null, t: 0, pan: 0, k: 1, yaw: 1, pops: [], slaps: [], shake: 0, bag: [], deck: deck.length ? deck : ['babo'] });
      this.v = eng.seats.map(s => ({ turn: 0, yaw: 1, hop: 0, sq: 0, face: 'idle', line: '', lt: 0, deco: decoOf(s.deco) }));
      this.slots = [0, 1, 2, 3].map(i => ({ id: this.draw1(), born: -i * .06 }));
      this.say = { k: 'ready', i: 0, t: 0, str: SAY.ready[0] }; this.old = eng.front(eng.me).i;
      Stickers.warm([...new Set([...this.deck, ...eng.pool])]);
      eng.on((ev, local) => this.event(ev, local));
      if (this.tut) { const a = eng.front(eng.me); if (a.b) a.b.next = 99; const b = eng.behind(eng.me); if (b.b) b.b.wait = 99; }
    }
    draw1() { if (!this.bag.length) this.bag = [...this.deck].sort(() => Math.random() - .5); let id = this.bag.pop(); if (this.slots && this.bag.length && this.slots.some(s => s.id === id)) { this.bag.unshift(id); id = this.bag.pop(); } return id; }

    layout(W, H, dpr) {
      const tray = clamp(H * .185, 108, 134), top = 50, gy = H - tray - 16, s = Math.min((gy - top - 72) / 352, W * .97 / 268, 1.5), ty = H - tray, room = ty - top;
      const L = this.L = { W, H, dpr, tray, top, ty, gy, s, cx: W / 2, hz: top + Math.max(84, (gy - top) * .3), sw: (W - 108) / 4, mx: W - 57, my: H - 40, ms: Math.min(.46, tray / 280) }; // m: 앞 화면에 서 있는 나
      L.bx = L.mx; L.by = L.my - 132 * L.ms; L.br = 186 * L.ms; L.bh = 40 + 290 * L.ms;
      { const near = Math.min(W / 460, (room - 56) / 370), far = Math.min(W / 640, (room - 56) / 400), y = z => top + (room - 340 * z - 46) * .64 + 340 * z; L.near = { z: near, x: .08, y: y(near) }; L.far = { z: far, x: 0, y: y(far) }; } // 옆 장면: 돌아볼 때는 가까이, 줄 전체를 보여줄 때는 멀리
      const q = Math.min(2, dpr); this.bgF = Art.yard(W, H, { gy, s, hz: L.hz, dpr: q }); this.bgS = Art.aisle(W, H, { top, gy: L.near.y, z: L.near.z, dpr: q, paint: c => this.zone(c, new Pen(c, { seed: 14, lw: 1.2 }), this.cam(1), 1) }); this.bgW = Art.aisle(W, H, { top, gy: L.far.y, z: L.far.z, dpr: q }); if (this.mess) this.notes();
    }
    // 노란 쪽이 뒤. q는 노란색이 있는 쪽(1 왼쪽)
    zone(c, p, { me, z }, q, dx = 0) { const { W, top, ty } = this.L, a = me - q * 8 * z + dx, e = me - q * 108 * z + dx, o = q > 0 ? -40 : W + 40; c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = HI; c.beginPath(); c.moveTo(o, top); c.lineTo(a, top); c.lineTo(e, ty); c.lineTo(o, ty); c.fill(); c.restore(); p.line([[a, top], [(a + e) / 2 + 1, (top + ty) / 2], [e, ty]], { w: 3, step: 16 }); }
    // 옆 장면에서 뒤·나·앞이 서는 자리. d는 줄이 보는 쪽(1 오른쪽)
    cam(d = this.eng.dir, far = false) { const L = this.L, q = far ? L.far : L.near, D = 214 * q.z, me = L.W * (.5 + q.x * d); return { z: q.z, gy: q.y, d, me, back: me - d * D, front: me + d * D }; }

    pop(str, x, y, size = 40, o = {}) { this.pops.push({ str, x, y, size, t: 0, life: .75, rot: rnd(-.14, .14), ...o }); if (this.pops.length > 14) this.pops.shift(); }
    toScreen(x, y) { const L = this.L; return [L.cx + x * L.s, L.gy + y * L.s]; }
    toRear(x, y) { const C = this.cam(), k = this.v[this.eng.behind(this.eng.me).i].yaw * C.d; return [C.back + Bao.yawX(x, y, k) * C.z, C.gy + y * C.z]; }

    /* ---- 사건 → 연출 ---- */
    event(ev) {
      const E = this.eng, me = E.me, L = this.L; if (!L) return;
      if (ev.k === 's') {
        const o = this.v[ev.o]; o.sq = 1;
        if (ev.o === me) { if (ev.z === 2) { this.slaps.push({ id: ev.s, x: L.W * rnd(.4, .6), y: L.H * rnd(.37, .42), r: rnd(-.3, .3), t: 0 }); this.shake = 1; Snd.play('slap'); if (!this.cut) this.pop('철썩!', L.W * .5, L.H * .16, 62, { life: .9 }); } else { Snd.play('tick2'); this.felt = 1; } this.hud.back?.(); }
        else if (ev.f === me && ev.z === 2) { Snd.play('slap'); this.shake = .8; const [x, y] = this.toRear(ev.x, ev.y); this.pops = this.pops.filter(p => p.str !== '딱 걸림!'); this.pop('딱!', x + 66 * E.dir, y - 70, 70, { life: .9, rot: .16 }); this.hit = { x, y, t: 0 }; this.won = 1.2; this.v[ev.o].face = 'ouch'; this.v[ev.o].lt = .5; this.hud.score?.(E.my.pts); }
        else if (ev.f === E.front(me).i && this.pan < .3) this.pop('착', L.cx - 96 * L.s, L.gy - 312 * L.s, 24, { life: .5, color: '#8b8b94' });
      } else if (ev.k === 'c') {
        if (ev.w === me) { this.drop(true); this.cut = { t: 0, who: ev.b, line: pick(CAUGHT), late: pick(LATER), wild: turnTo(this, CUTS()), nth: this.nth }; this.shake = 1; Snd.duck(true); Snd.play('caught'); }
        else if (ev.b === me) { const v = this.v[ev.w]; v.face = v.wf = 'caught'; turnTo(v, BUSTS()); v.lt = 9; v.line = ''; this.bust = { t: 0, id: E.seats[ev.w].armId || pick(E.pool) }; Snd.play('bust'); this.pops = this.pops.filter(p => p.str !== '휙!'); this.pop('딱 걸림!', L.W / 2, L.top + 44, 56, { life: 1.3, rot: -.05 }); }
        else if (ev.w === E.front(me).i && this.pan < .3) this.pop('야!', L.W * .5, L.gy - 300 * L.s, 40, { life: .6, color: '#8b8b94' });
      } else if (ev.k === 'fake' && ev.o === E.front(me).i) { Snd.play('fake'); this.v[ev.o].line = '…'; this.v[ev.o].lt = .7; }
      else if (ev.k === 'clear') { const v = this.v[ev.o], b = E.seats[ev.o].b, sly = b && b.dodge && E.t - b.dodge < 1.4, late = !sly && E.my.on.some(k => k.by === ev.o && k.z < 2 && E.t - k.t < 1.6), guilty = sly || late; v.face = guilty ? 'lie' : pick(['whistle', 'idle', 'derp', 'lie']); v.line = guilty ? '나 아님.' : pick(INNOCENT); v.lt = 1.2; this.hide = sly ? E.seats[ev.o].armId : null; this.note = sly ? '방금 손 뺀 듯' : late ? '한발 늦은 듯' : '기분 탓이었나'; Snd.play(guilty || v.face !== 'derp' ? 'whistle' : 'fake'); }
      else if (ev.k === 'phase') this.phase(ev.p);
    }
    phase(p) {
      const E = this.eng; this.say = { k: p, i: 0, t: 0, str: SAY[p][0] }; Snd.play('mumble', 7); for (const v of this.v) { v.line = ''; v.face = 'idle'; v.lt = 0; } this.sly = 0;
      if (p === 'h1') { Snd.bgm('sneak'); Snd.play('referee'); }
      if (p === 'flip') { this.notes(); this.drop(true); this.old = E.front(E.me).i; Snd.play('referee'); Snd.duck(true); this.flipT = 0; }
      if (p === 'h2') { Snd.duck(false); Snd.bgm('sneak', 1.16); this.old = E.front(E.me).i; }
      if (p === 'end') { this.drop(true); Snd.duck(false); Snd.bgm(null); Snd.play('referee'); this.endT = 0; }
    }

    /* ---- 손 ---- */
    down(x, y, pid) {
      const E = this.eng, L = this.L; if (!L || this.drag) return;
      if (E.my.look === LOOK && E.my.hit != null) { const C = this.cam(); let bx = Bao.unyawX((x - C.back) / C.z, this.v[E.behind(E.me).i].yaw * C.d), by = (y - C.gy) / C.z; if (Bao.hit(bx, by) !== 'head') { bx = rnd(-16, 16); by = -240; } E.slap(this.slots[0].id, bx, by, rnd(-.3, .3)); this.bust = null; return; }
      if (y > L.ty - 16 && x < L.W - 102 && E.my.stun <= 0 && !E.my.look && (E.live || E.phase === 'ready')) {
        const i = clamp(Math.floor((x - 6) / L.sw), 0, 3), s = this.slots[i]; if (this.t - s.born < .12) return;
        this.drag = { i, id: s.id, pid, x, y, sx: x, sy: y, bx: 0, by: 0, v: 0, vx: 0, lift: 0, rt: 0, slot: 6 + (i + .5) * L.sw }; Snd.play('pick'); this.back = null;
      }
    }
    move(x, y, pid) { const d = this.drag; if (d && d.pid === pid) { d.x = x; d.y = y; } }
    up(pid) { const d = this.drag; if (d && d.pid === pid) this.drop(); }
    drop(quiet) { const d = this.drag; if (!d) return; this.eng.pull(); this.back = { x: d.sx, y: d.sy, id: d.id, t: 0, slot: d.slot, keep: true }; this.drag = null; if (!quiet) Snd.play('drop'); }
    look() { if (this.eng.turn()) { this.drop(true); const C = this.cam(); this.note = ''; this.hide = null; this.won = 0; this.pop('휙!', clamp(C.me + C.d * 96 * C.z, 48, this.L.W - 48), Math.max(this.L.top + 34, C.gy - 392 * C.z), Math.min(58, this.L.near.z * 70), { t: -.24, life: .6, rot: -.08 }); Snd.play('whip'); if (this.tut && this.tut.c === 1) this.tut.c = 2; return true; } return false; }

    /* ---- 매 프레임 ---- */
    step(dt) {
      const E = this.eng, L = this.L, A = E.front(E.me), C = E.behind(E.me); this.t += dt;
      let k = 1; if (this.tut) k = this.teach(dt, A, C);
      E.step(dt * k);
      for (const s of E.seats) if (s.arm) s.armId = s.arm.id;
      // 손
      const d = this.drag;
      if (d) {
        d.lift = Math.min(1, d.lift + dt * 8); const f = 1 - Math.exp(-dt * 45), px = d.sx, ty = d.y - 56 * ease.out(d.lift);
        d.sx = lerp(d.sx, d.x, f); d.sy = lerp(d.sy, ty, f); d.vx = lerp(d.vx, (d.sx - px) / dt, .3);
        const bx = (d.sx - L.cx) / L.s, by = (d.sy - L.gy) / L.s, v = Math.hypot(bx - d.bx, by - d.by) / dt; d.v = d.seen ? lerp(d.v, v, .3) : 0; d.seen = 1; d.bx = bx; d.by = by;
        d.out = d.sy < L.ty - 6 && this.pan < .04 && E.live && !E.my.look && E.my.stun <= 0; { const T = Bao.untilt(bx, by, this.v[A.i].tilt || 0), on = d.out && (Bao.hit(...T) === 'head' ? 'head' : Bao.hit(bx, by) === 'back' ? 'back' : null); d.zone = on || null; d.hx = on === 'head' ? T[0] : bx; d.hy = on === 'head' ? T[1] : by; }
        if (d.out) { const r = E.reach(dt * k, { x: bx, y: by, id: d.id, v: d.v, zone: d.zone }); if (r) this.stuck(d); else if (d.v > 430 && (d.rt -= dt) < 0) { d.rt = .1; Snd.play('rustle', clamp((d.v - 400) / 900)); if (d.v > 700) this.pop('바스락', d.sx + rnd(-46, 46), d.sy + rnd(-10, 34), 19, { life: .4, color: '#8b8b94' }); } } else E.pull();
      }
      if (this.back && (this.back.t += dt) > .22) this.back = null;
      // 카메라
      const F = E.phase === 'flip' ? E.pt / T.flip : 0, want = E.my.look ? 1 : 0; this.pan = clamp(this.pan + (want ? dt / .24 : -dt / .3)); // pan: 내가 돌아본 정도
      this.k = F ? ease.io((F - .02) / .11) - ease.io((F - .76) / .1) : E.phase === 'ready' ? 1 - ease.io((E.pt - T.ready + 1.3) / .3) : ease.io(this.pan); // k: 옆 장면이 화면을 차지한 정도
      { const go = want && this.pan > .8; this.yaw = clamp(this.yaw + (go ? -1 : 1) * dt * 11, -1, 1); this.sw = go ? (this.sw || 0) + dt : 0; } if (F > .3 && !this.spun) { this.spun = 1; Snd.play('whip'); }
      if (this.k > .5 !== !!this.isRear) { this.isRear = !this.isRear; this.hud.rear?.(this.isRear); }
      if (!this.pan && this.bust) this.bust = null; if (this.bust) this.bust.t += dt; if (this.hit && (this.hit.t += dt) > .45) this.hit = null; if (this.won) this.won = Math.max(0, this.won - dt);
      // 앞사람
      E.seats.forEach((s, i) => { const v = this.v[i]; let tt = 0;
        if (i === A.i) tt = s.look === LOOK || (this.cut && this.cut.who === i) || E.phase === 'end' ? 1 : 0;
        v.yaw = lerp(v.yaw, s.look === LOOK ? -1 : i === C.i && E.my.look === LOOK && (v.face === 'lie' || v.face === 'whistle') ? -.3 : 1, 1 - Math.exp(-dt * 18)); // 옆 장면에서 고개: 1 앞, -1 뒤. 딴청 부릴 때는 딴 데를 본다
        if (tt && !v.tt && i === A.i && s.look === LOOK) { Snd.play('look'); Snd.duck(true); v.face = v.wf = pick(['sus', 'sus2', 'sus']); turnTo(v, Math.random() < .4 ? CUTS() : null); v.line = pick(LOOKED); v.lt = 9; if (!E.my.arm) this.sly = 1.2; }
        if (!tt && v.tt && i === A.i && E.live && !this.cut) Snd.duck(false);
        v.tt = tt; v.turn = clamp(v.turn + (tt ? 1 : -1) * dt * 8.5, 0, 1); v.lt -= dt; if (v.lt <= 0) { v.line = ''; if (i !== A.i || !tt) v.face = s.stun > 0 ? 'dizzy' : 'idle'; }
        if (s.look === TELL && v.ps !== TELL && i === A.i) { v.hop = 1; v.pop = 0; if (this.pan < .5) Snd.play('tell'); } v.ps = s.look; v.tilt = lerp(v.tilt || 0, tt ? 0 : s.look === TELL ? -1.25 : s.sus > .5 && s.stun <= 0 ? -.3 : 0, 1 - Math.exp(-dt * 15)); v.pop = Math.min(1, (v.pop ?? 1) + dt * 4.5); v.hop = Math.max(0, v.hop - dt * 3.4); v.sq = Math.max(0, v.sq - dt * 5); });
      if (this.sly) this.sly = Math.max(0, this.sly - dt);
      // 뒤가 쎄함
      if (E.chill > .5 && !this.cold && E.live && !E.my.look) { this.cold = true; Snd.play('chill'); } if (E.chill < .15) this.cold = false;
      if (this.felt) this.felt = Math.max(0, this.felt - dt * 1.4);
      // 장면들
      if (this.cut && (this.cut.t += dt) > CUT) { this.cut = null; if (E.front(E.me).look !== LOOK) Snd.duck(false); }
      this.shake = Math.max(0, this.shake - dt * 3.2);
      for (const p of this.pops) p.t += dt; this.pops = this.pops.filter(p => p.t < p.life);
      for (const p of this.slaps) p.t += dt; this.slaps = this.slaps.filter(p => p.t < 1.75);
      // 훈화 말씀
      this.rush(); const S = this.say, list = SAY[S.k]; S.t += dt * k; if (list.length > 1) { const i = Math.min(list.length - 1, Math.floor((S.k === 'rush' ? 1 - E.left / RUSH : E.pt / T.half) * list.length)); if (i !== S.i) { S.i = i; S.str = list[i]; S.t = 0; if (this.pan < .5) Snd.play('mumble', S.str.length); } }
      this.hud.time?.(E.left, E.phase);
      if (E.phase === 'end') { this.endT += dt; if (this.endT > 1.5 && !this.done) { this.done = true; this.onEnd?.({ ...E.result(), wild: this.wild, nth: this.nth }); } }
    }
    stuck(d) {
      const E = this.eng, L = this.L, r = clamp(d.vx * .0004, -.2, .2) + rnd(-.24, .24), ev = E.place(d.hx, d.hy, r, d.id, d.zone), head = d.zone === 'head';
      Snd.play(head ? 'head' : 'stick'); this.pop(head ? '뒤통수!' : pick(['착!', '착.', '탁!', '척!']), d.sx + (d.sx > L.cx ? 60 : -60), d.sy - 34, head ? 50 : 46, { rot: d.sx > L.cx ? .14 : -.14 });
      this.pops.push({ burst: 1, x: d.sx, y: d.sy, t: 0, life: .3, r: ST * L.s * .56, seed: Math.random() * 99 });
      if (head) this.pop('+2', d.sx + (d.sx > L.cx ? 62 : -62), d.sy + 8, 28, { life: .8 }); if (ev.close) { this.pop('아슬아슬 +1', L.cx, L.gy - 98, 34, { life: 1.1, rot: 0 }); Snd.play('spark'); }
      const s = this.slots[d.i]; this.used?.(d.id); s.id = this.draw1(); s.born = this.t + .22; this.back = { x: d.sx, y: d.sy, t: 0, slot: d.slot }; this.drag = null; this.hud.score?.(E.my.pts);
      if (this.tut && !this.tut.a) { this.tut.a = 1; const a = E.front(E.me); if (a.b) a.b.next = 2.2; }
    }

    /* ---- 첫 판 과외: 딱 세 가지만, 처음 겪는 순간에 ---- */
    teach(dt, A, C) {
      const u = this.tut, E = this.eng; if (!E.live) return 1; u.wait += dt;
      if (!u.a) return this.drag?.out ? 1 : u.wait > 14 ? 1 : 0; // 첫 장을 붙일 때까지 시계를 세워둔다
      if (u.b < 2) { if (A.look === TELL && !u.b) { u.b = 1; u.bt = 0; } if (u.b === 1) { u.bt += dt; if (A.look !== TELL || u.bt > 4) { u.b = 2; if (C.b) C.b.wait = 2; } else return this.drag?.out ? .16 : .5; } }
      if (u.c < 2 && u.b === 2) { if (E.chill > .6 && C.arm && !u.c) { u.c = 1; u.ct = 0; } if (u.c === 1) { u.ct += dt; if (!C.arm || u.ct > 5) u.c = C.arm ? 2 : 0; else return .12; } }
      return 1;
    }

    /* ---- 그릴 시간 없음 ---- 끝나기 직전에 그림이 네 단계로 무너진다. 선이 삐뚤어지고, 배경은 글자로 바뀌고, 까만 데는 북북 칠한다 */
    notes() { const L = this.L, { W, H, top } = L, dpr = Math.min(2, L.dpr); L.nF = Art.yard(W, H, { gy: L.gy, s: L.s, hz: L.hz, dpr, note: 1 }); L.nS = Art.aisle(W, H, { top, gy: L.near.y, z: L.near.z, dpr, note: 1, paint: c => this.zone(c, new Pen(c, { seed: 14, lw: 1.2 }), this.cam(-1), -1) }); }
    rush() {
      const E = this.eng, u = E.phase === 'h2' ? RUSH - E.left : E.phase === 'end' ? 9 : 0, m = u > 0 ? Math.min(1, Math.ceil(u / .45) / 4) : 0; if (m === (this.mess || 0)) return;
      if (!this.L.nF) this.notes(); if (E.phase === 'h2') { if (!this.mess) { this.say = { k: 'rush', i: 0, t: 0, str: SAY.rush[0] }; Snd.play('mumble', 7); Snd.bgm('sneak', 1.34); } Snd.play('scrub'); } this.mess = m;
      if (m === .5 && this.pan < .3 && !this.cut) this.pop('그림도 생략', this.L.W * .5, this.L.gy - 150 * this.L.s, 46, { life: 1.1, rot: -.05 });
    }

    /* ---- 그리기 ---- */
    frame(c) { Bao.rough(this.mess || 0); try { this.paint(c); } finally { Bao.rough(0); } }
    paint(c) {
      const L = this.L, { W, H } = L, E = this.eng, t = this.t, boil = Math.floor(t * 7); this.boil = boil;
      c.save(); if (this.shake > 0 && !CALM) { const a = this.shake * this.shake * 11; c.translate(noise(t * 38, 1) * a, noise(t * 38, 5) * a); }
      c.fillStyle = '#fff'; c.fillRect(-20, -20, W + 40, H + 40);
      const f = E.phase === 'flip' ? E.pt / T.flip : 0, k = this.k, d = f && f < .36 ? 1 : E.dir, far = f > 0 || E.phase === 'ready'; // 줄은 f .36에 돈다
      this.panel(c, k * W * 1.15 * d, () => { const i = f && f < .5 ? this.old : E.front(E.me).i; this.front(c, i, f); this.tray(c); this.badge(c, '앞', E.seats[i].name, L.cx - 8, L.gy + 5, { size: 22, right: L.mx - 122 * L.ms }); this.arm(c); this.mini(c, k < .02); });
      this.panel(c, (k - 1) * W * 1.15 * d, () => this.side(c, d, far, f, k > .98));
      if (k >= .02 && k <= .98) this.grow(c, d, far, k);
      if (k > .02 && k < .98) Art.speed(c, W, H, Math.sin(k * Math.PI) * .8, boil);
      for (const p of this.pops) { if (p.t < 0) continue; if (p.burst) { Art.burst(c, p.x, p.y, p.t / p.life, p.r, 9, p.seed); continue; } const k = p.t / p.life; Art.letter(c, p.str, p.x, p.y - ease.out(k) * 18, p.size, { rot: p.rot, scale: lerp(.4, 1, ease.back(p.t / .13)), alpha: k > .7 ? (1 - k) / .3 : 1, color: p.color || INK }); }
      c.restore();
      this.big(c, f); if (this.tut) this.hints(c);
      const dim = !!this.cut && this.closeup(c); if (dim !== !!this.dim) this.hud.dim?.(this.dim = dim); // 바탕이 까매지면 윗줄 글씨를 희게
      for (const q of this.slaps) { const fall = Math.max(0, q.t - 1.05), y = q.y + fall * fall * 1500, s = lerp(2.4, 1, ease.out(q.t / .09)); Stickers.draw(c, q.id, q.x + fall * 40, y, Math.min(W, 420) * .62, q.r + fall * 1.6, { scale: s, t }); }
    }
    panel(c, x, fn) { if (Math.abs(x) >= this.L.W * 1.14) return; c.save(); c.translate(x, 0); fn(); c.restore(); }

    person(c, seat) {
      const L = this.L, V = this.v[seat.i], E = this.eng, Z = L.s, front = V.turn > .5, sx = Math.max(.04, Math.abs(Math.cos(V.turn * Math.PI))), t = this.t + seat.i * 1.7, wob = seat.stun > 0 ? Math.sin(t * 9) * .05 : 0;
      const list = seat.on.filter(k => (k.z === 2) === front), busy = seat.arm && !front, susp = seat.sus > .5;
      const W = front && wildOf(V), mark = seat.stun > 0 ? '@' : W && Bao.WILD[W].joke ? 'none' : !front ? seat.look === TELL ? '!' : busy ? '♪' : susp ? '…' : seat.b?.mark || 'none' : undefined, head = k => !front && k.z === 1;
      Art.shadow(c, L.cx, L.gy + 4, 96 * Z, seat.i + 3);
      c.save(); c.translate(L.cx + (seat.look === TELL && !front ? noise(t * 24, 3) * 3 : 0), L.gy - Math.sin(V.hop * Math.PI) * 13 * Z); c.rotate(wob); c.scale(Z * sx, Z * (1 - V.sq * .035));
      Bao.draw(c, { view: front ? 'front' : 'back', face: V.face, wild: W, pick: V.nth, name: seat.name, foe: E.my.name, low: 160 /* 아래에는 이름표와 내가 서 있다 */, mark, pop: seat.look === TELL && !front ? ease.back(V.pop) * 1.25 : 1, t, boil: this.boil, seed: seat.i * 5, tilt: front ? 0 : (V.tilt || 0) + (seat.look ? 0 : Math.sin(t * 1.4) * .12), blink: V.face === 'idle' && (t % 3.4) < .12, prop: Bao.propFor(seat),
        armL: busy ? [-92, -268 + Math.sin(t * 6) * 3, .16, 1] : undefined, holdL: busy ? x => Stickers.draw(x, seat.arm.id, -94, -298 + Math.sin(t * 6) * 3, ST) : null,
        on: x => { if (front) onBody(x, V.deco, 1e9, this.t); if (this.mess >= .75 && !front) { Art.jot(x, '등', 4, -58, 46, -.06); Art.jot(x, '꼬리', -44, -24, 21, -.08); } onBody(x, list.filter(k => !head(k)), E.t, this.t); }, onH: front ? null : x => { if (this.mess >= .75) Art.jot(x, '뒤통수', 0, -196, 40, .04); onBody(x, list.filter(head), E.t, this.t); } });
      c.restore();
    }

    /* ---- 앞: 앞사람 등 ---- */
    front(c, i, f = 0) {
      const L = this.L, { W } = L, E = this.eng, s = E.seats[i], V = this.v[i], S = this.say, bs = .3 * L.s, bx = W - 58, by = L.hz + 8;
      c.drawImage(this.mess >= .5 ? L.nF : this.bgF, 0, 0, L.W, L.H);
      const talking = S.t < S.str.length * .12 + .2; Art.boss(c, bx, by, bs, { talk: talking && Math.sin(this.t * 22) > -.2, t: this.t, boil: this.boil, mad: S.k === 'flip', note: this.mess === 1 && (S.i || S.k === 'end') });
      const str = S.str.slice(0, Math.ceil(S.t * 14)); if (str) Art.bubble(c, str, Math.max(96, (W - 116) / 2 + 4), L.top + 27, { tail: [bx - 34, by - 78 * L.s], boil: this.boil, size: 21 });
      this.person(c, s);
      if (V.line) { const up = Bao.tallFor(s), y = Math.max(L.top + 76, L.gy - (316 + up) * L.s); Art.bubble(c, V.line, L.cx - 84 * L.s, y, { size: 23, tail: V.turn > .5 ? [L.cx - 44 * L.s, Math.max(y + 32, L.gy - (262 + up) * L.s)] : null, boil: this.boil, fit: W }); } // 머리에 얹은 것을 가리지 않게 그 위에서 말한다
      if (f > .84) Art.bubble(c, '이제 얘가 앞사람', L.cx, L.gy - 62 * L.s, { size: 25, fill: HI, boil: this.boil, pop: ease.back((f - .84) / .05) });
    }

    /* ---- 옆: 뒤 - 나 - 앞 ----
       d 줄이 보는 쪽, far 셋이 다 보이게 물러선 장면(시작할 때와 줄이 돌 때), f 줄이 도는 진행 */
    side(c, d, far, f, all) {
      const L = this.L, { W, H, top, ty } = L, E = this.eng, t = this.t, boil = this.boil, C = this.cam(d, far), { z, gy } = C, me = E.my, V = this.v[me.i];
      const lf = E.seats[(E.me + 3) % 4], rt = E.seats[(E.me + 1) % 4], B = d > 0 ? lf : rt, A = d > 0 ? rt : lf, b = this.v[B.i], caught = !far && me.hit === B.i, won = !far && this.won > 0, spin = f ? clamp((f - .3) / .12) : 0;
      const note = this.mess >= .5 && !far; c.save(); if (d < 0 && !note) { c.translate(W, 0); c.scale(-1, 1); } c.drawImage(note ? L.nS : far ? this.bgW : this.bgS, 0, 0, W, H); c.restore();
      const p = new Pen(c, { seed: 14, boil, lw: 1.2 }); if (far) { const swap = f ? ease.io((f - .3) / .16) : d < 0 ? 1 : 0; if (swap < 1) this.zone(c, p, C, 1, -swap * W); if (swap > 0) this.zone(c, p, C, -1, (1 - swap) * W); } // 줄이 돌면 노란색도 반대편으로 넘어간다
      // 세 마리
      const hop = Math.sin(spin * Math.PI) * 34 * z, sx = Math.max(.05, Math.abs(Math.cos(spin * Math.PI))), put = (x, s, o) => { Art.shadow(c, x, gy + 4, 90 * z, s.i + 3); c.save(); c.translate(x, gy - hop); c.scale(z * sx, z); Bao.draw(c, { view: 'side', dir: d, t: t + s.i * 1.7, boil, seed: s.i * 5, ...o }); c.restore(); };
      const kid = (s, x, o) => { const v = this.v[s.i], yaw = v.yaw * d; put(x, s, { yaw, face: v.face, wild: wildOf(v), wide: Math.max(56, (Math.min(x, W - x) - 5) / z), pick: v.nth, name: s.name, foe: me.name, mark: s.stun > 0 ? '@' : s.look === TELL ? '!' : v.face === 'idle' ? s.b?.mark || 'none' : undefined, blink: v.face === 'idle' && (t + s.i) % 3.4 < .12, prop: Bao.propFor(s), on: q => { onBody(q, aside(v.deco, yaw, d), 1e9, t); onBody(q, aside(s.on.filter(k => k.z === 2), yaw, d), E.t, t); }, ...o }); };
      kid(A, C.front, far ? {} : { ink: Art.GREY, face: 'idle', mark: 'none' }); if (this.hide && !far && b.yaw < .9) Stickers.draw(c, this.hide, C.back - d * 8 * z, gy - 286 * z, ST * 1.1 * z, .2 * d); // 뒤로 감춘 스티커
      const arm = !far && (caught || B.arm); kid(B, C.back, arm ? { armR: 'none' } : {});
      const yaw = far ? d : this.yaw * d, face = won ? 'smug' : me.look !== LOOK ? 'idle' : caught || me.lt > .6 ? 'stare' : 'hm';
      if (this.sw > 0 && this.sw < .62) this.swoosh(c, C);
      if (all) put(C.me, me, { yaw, face, mark: caught || won ? 'none' : undefined, halo: 9, prop: 'me', wear: Bao.propFor(me), on: q => { onBody(q, aside(V.deco, yaw, d), 1e9, t); onBody(q, aside(me.on.filter(k => k.z === 2), yaw, d), E.t, t); } });
      if (arm) { // 내 등으로 뻗은 손
        const k = caught ? 1 : clamp(B.arm.z), y = caught ? -76 : clamp(B.arm.y, -226, -44), hx = lerp(C.back + d * 70 * z, C.me - d * (y < -130 ? 104 : 86) * z, k) + (caught ? Math.sin(t * 40) * 2 : 0), hy = gy + lerp(-92, y, k) * z, x0 = C.back + d * 34 * z, y0 = gy - 102 * z;
        Bao.noodle(p, x0, y0, hx - d * 16 * z, hy + 6 * z, { bend: -.12 * d, w: 25 * z, hs: 1.25 * z }); p.dot(x0, y0, 17 * z + 2); Stickers.draw(c, (caught ? this.bust?.id : B.arm.id) || 'babo', hx, hy, ST * 1.1 * z, -.12, { t });
      }
      if (caught && this.bust?.t > .12) { const k = 1 + Math.sin(t * 12) * .07; c.save(); c.translate(C.back + d * 36 * z, gy - 238 * z); c.scale(k, k); c.rotate(t); c.setLineDash([11, 8]); c.lineWidth = 4.5; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, 36 * z, 0, TAU); c.stroke(); c.restore(); }
      if (this.hit) { const h = this.hit, k = h.t < .1 ? h.t / .1 : 1 - (h.t - .1) / .35; Bao.noodle(p, C.me - d * 24 * z, gy - 102 * z, lerp(C.me - d * 60 * z, h.x + d * 16 * z, k), lerp(gy - 96 * z, h.y + 16 * z, k), { bend: -.04 * d, w: 25 * z, hs: 1.35 * z, edge: HI }); }
      // 이름표 세 개는 늘 같은 줄에
      const ly = gy + 31 * Math.max(.8, z), max = Math.min(W / 3 - 8, Math.abs(C.me - C.back) - 5), pop = f > .36 ? ease.back((f - .38) / .08) : 1; this.badge(c, '뒤', B.name, C.back, ly, { max, pop }); this.badge(c, '나', me.name, C.me, ly, { max }); this.badge(c, '앞', far ? A.name : '', C.front, ly, { max, pop });
      if (far && !f) [[A, C.front, 0, .5], [B, C.back, 48, .9]].forEach(([s, x, up, at]) => { if (s.b && E.pt > at) Art.bubble(c, s.b.line, x, gy - 372 * z - up, { size: 20, boil, fit: W, tail: [x + d * 20 * z, gy - 292 * z], pop: ease.back((E.pt - at) / .16) }); });
      else if (b.line && !far) Art.bubble(c, b.line, C.back + d * 92 * z, Math.max(top + 32, gy - (366 + Bao.tallFor(me) * .8) * z), { size: 26, tail: [C.back + d * 46 * z, gy - 268 * z], boil, fit: W });
      // 위아래 테두리와 까만 자막
      p.line([[-12, top + 1], [W * .32, top], [W * .7, top + 2], [W + 12, top]], { w: 3.6, step: 16 }); c.fillStyle = INK; c.fillRect(-20, ty, W + 40, H - ty + 40); p.line([[-12, ty], [W * .3, ty + 2], [W * .68, ty - 1], [W + 12, ty + 1]], { w: 5, step: 16 });
      const cap = far ? f ? f > .4 ? ['앞뒤가 바뀜!', HI] : 0 : ['앞사람 등에 몰래 붙이기', '#fff'] : won ? ['복수 완료 +2', HI] : caught ? ['이마를 톡!', HI, 1 + Math.sin(t * 12) * .06] : [this.note || (me.look ? '뒤돌아보는 중…' : '다시 앞으로'), '#fff'];
      if (cap) Art.letter(c, cap[0], W / 2, ty + L.tray * .45, Math.min(caught && !won ? 50 : 36, W * .092 * (caught ? 1.3 : 1)), { color: cap[1], edge: null, scale: cap[2] || 1 });
    }
    // 앞 화면의 작은 내가 그대로 커지면서 옆 장면의 내가 된다(돌아올 때는 거꾸로). 눈이 나를 놓치지 않게
    grow(c, d, far, k) {
      const L = this.L, C = this.cam(d, far), my = this.eng.my, V = this.v[my.i], t = this.t, z = lerp(L.ms, C.z, k), yaw = far ? d : this.yaw * d;
      c.save(); c.translate(lerp(L.mx, C.me, k), lerp(L.my, C.gy, k)); c.scale(z, z); Bao.draw(c, { halo: lerp(12, 9, k), prop: 'me', wear: Bao.propFor(my), t: t + my.i * 1.7, boil: this.boil, seed: my.i * 5, lw: lerp(1.45, 1, k), mark: 'none', ...(k < .3 ? { view: 'back' } : { view: 'side', dir: d, yaw, on: q => onBody(q, aside(V.deco, yaw, d), 1e9, t) }) }); c.restore();
    }
    // 고개가 휙 돌아간 자국
    swoosh(c, { me, gy, z, d }) {
      const u = this.sw, k = ease.out(u / .2), r = 158 * z, x = a => me + Math.cos(a) * r * d, y = a => gy - 190 * z + Math.sin(a) * r, a0 = -.62, a1 = lerp(a0 - .1, -Math.PI + .74, k), p = new Pen(c, { seed: 52, boil: this.boil }), q = []; for (let i = 0; i <= 8; i++) { const a = lerp(a0, a1, i / 8); q.push([x(a), y(a)]); }
      c.save(); c.globalAlpha = clamp((.62 - u) / .16); for (const [w, color] of [[15, '#fff'], [7, INK]]) { p.k = 0; p.line(q, { w, color, taper: .3, step: 8 }); const a = a1 - .04, h = 20 * z; p.line([[x(a) + (Math.cos(a + 1.05) * h) * d + 3 * d, y(a) + Math.sin(a + 1.05) * h - h * .9, 1], [x(a), y(a), 1], [x(a) + h * 1.15 * d, y(a) + h * .12]], { w, color, taper: .7, step: 4 }); } c.restore();
    }
    // 이름표: 앞·나·뒤는 어디서든 이 모양. 노란 건 나뿐
    badge(c, role, name, x, y, { size = 21, max = 150, pop = 1, right = this.L.W - 6 } = {}) {
      if (name === role) name = ''; const w = str => Art.width(c, str, 100) / 100; let z = size, a = w(role) * z + 15, b = name ? w(name) * z + 15 : 0; if (a + b > max) { const k = max / (a + b); z *= k; a *= k; b *= k; }
      const mine = role === '나', half = (a + b) / 2, h = z * .82, p = new Pen(c, { seed: 61 + role.charCodeAt(0) % 9, boil: this.boil }); x = Math.max(half + 6, Math.min(x, right - half));
      c.save(); c.translate(x, y); c.scale(pop, pop); const m = a - half; if (b) { p.shape([[m - 5, -h, 1], [half, -h - 1, 1], [half + 1, h, 1], [m - 5, h, 1]], { w: 3, fill: '#fff', step: 10, loose: 1 }); Art.letter(c, name, m + b / 2, 1, z, { edge: null }); }
      p.shape([[-half, -h - 1, 1], [m, -h - 1, 1], [m, h + 1, 1], [-half - 1, h + 1, 1]], { w: 3, fill: mine ? HI : INK, step: 10, loose: 1 }); Art.letter(c, role, m - a / 2, 1, z, { color: mine ? INK : '#fff', edge: null }); c.restore();
    }

    // 앞 화면의 나. 앞사람 뒤에서 단추를 밟고 서 있다
    mini(c, here) {
      const L = this.L, E = this.eng, my = E.my, t = this.t, boil = this.boil, z = L.ms, ch = E.live && !my.look ? E.chill : 0, hot = ch > .4, stun = my.stun > 0, sly = this.sly > 0 && !this.drag, p = new Pen(c, { seed: 23, boil }), tall = Bao.tallFor(my) * z, x = L.mx + noise(t * 40, 2) * ch * 5, y = L.my + noise(t * 40, 6) * ch * 3, w = 47, h = 16;
      p.shape([[L.mx - w, L.my + 2 - h + 14, 1], [L.mx + w, L.my + 1 - h + 14, 1], [L.mx + w + 1, L.my + h + 16, 1], [L.mx - w - 1, L.my + h + 17, 1]], { w: 3.4, fill: hot ? HI : '#fff', step: 10, loose: 1.2 }); Art.letter(c, '뒤돌기', L.mx, L.my + 17, 23, { edge: null });
      const up = s => [96 * s, -262 + Math.sin(t * 11 + s) * 5, .1], pose = stun ? { face: 'sob', mark: 'none', armL: up(-1), armR: up(1) } : sly ? { view: 'side', face: 'whistle' } : { view: 'back', mark: hot ? '!' : this.felt > .3 ? '…' : 'none', tilt: Math.sin(t * 1.6) * .16 };
      if (!here) return; c.save(); c.translate(x, y); c.scale(z, z); Bao.draw(c, { prop: 'me', wear: Bao.propFor(my), halo: hot ? 17 + Math.sin(t * 22) * 6 : 12, lw: 1.45, seed: E.me * 5, t, boil, on: stun ? q => onBody(q, this.v[my.i].deco, 1e9, t) : null, ...pose }); c.restore();
      if (ch > .25 && this.tut?.c !== 1) { const q = new Pen(c, { seed: 3, boil: Math.floor(t * 14) }), { W, ty } = L; c.save(); c.globalAlpha = ch; Art.bubble(c, '쎄함…', L.mx - 92 + noise(t * 30, 4) * 3, L.my - 330 * z - tall, { size: 25, boil, tail: [L.mx - 40 * z, L.my - 262 * z], fill: INK, ink: '#fff' }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = s < 0 ? 7 + i * 7 : W - 7 - i * 7, r = 60 + hash(i + s * 3) * 70, y = ty - (s < 0 ? 60 : 110); q.line([[a, y - r], [a + 4, y - r * .66], [a - 4, y - r * .33], [a, y]], { w: 2.6, taper: .2, step: 6 }); } c.restore(); }
      if (sly) { c.save(); c.globalAlpha = Math.min(1, this.sly * 3); Art.bubble(c, '♪ 딴청 부리는 중', L.mx - 104, L.my - 318 * z - tall, { size: 22, boil, tail: [L.mx - 20 * z, L.my - 268 * z] }); c.restore(); }
    }

    arm(c) {
      const L = this.L, d = this.drag, b = this.back, t = this.t; if (!d && !b) return;
      const w = 25 * L.s, o = { w, w0: 20 * L.ms + 3, hs: 1.42 * L.s, edge: HI }, x0 = L.mx - 30 * L.ms, y0 = L.my - 100 * L.ms, p = new Pen(c, { seed: 5, boil: this.boil, lw: 1.25 }), bend = (x, y) => clamp((x0 - x) / 900, 0, .3) + .06 * clamp((y0 - y) / 200); // 팔은 오른쪽 아래의 나한테서 나온다
      if (d) {
        const sz = ST * L.s * lerp(1, 1.1, d.lift), rot = clamp(d.vx * .0005, -.3, .3), h = this.eng.my.arm?.h || 0;
        if (d.sy < L.ty + 10) Bao.noodle(p, x0, y0, d.sx + 4, d.sy + sz * .42, { ...o, bend: bend(d.sx, d.sy) });
        Stickers.draw(c, d.id, d.sx, d.sy, sz, rot, { t });
        if (d.zone) { c.save(); c.lineCap = 'round'; c.lineWidth = 8; c.strokeStyle = '#fff'; c.beginPath(); c.arc(d.sx, d.sy, sz * .64, 0, TAU); c.stroke(); c.lineWidth = 2.5; c.strokeStyle = '#c9c9cf'; c.stroke(); c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); c.arc(d.sx, d.sy, sz * .64, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(h)); c.stroke(); c.restore(); if (d.zone === 'head') Art.letter(c, '뒤통수 +2', d.sx, d.sy - sz * .9, 22); }
      } else { const k = 1 - ease.out(b.t / .2), x = lerp(b.keep ? b.slot : x0, b.x, k), y = lerp(b.keep ? L.H + 10 : y0, b.y, k); if (k > .03) { Bao.noodle(p, x0, y0, lerp(x0, b.x, k), lerp(y0, b.y + 30, k), { ...o, bend: bend(b.x, b.y) * k }); if (b.keep) Stickers.draw(c, b.id, x, y, ST * L.s, 0, { t }); } }
    }

    tray(c) {
      const L = this.L, { W, H, ty, sw } = L, E = this.eng, t = this.t, p = new Pen(c, { seed: 23, boil: this.boil }), my = E.my, lock = my.stun > 0 || my.look;
      c.fillStyle = '#fff'; c.fillRect(-20, ty, W + 40, L.tray + 40); p.line([[-12, ty], [W * .3, ty + 2], [W * .68, ty - 1], [W + 12, ty + 1]], { w: 4.6, step: 16 });
      const cy = ty + L.tray * .5 - 2, z = Math.min(sw * 1.1, L.tray * .74);
      this.slots.forEach((s, i) => { const x = 6 + (i + .5) * sw, a = t - s.born; if (this.drag?.i === i || (this.back?.keep && Math.abs(this.back.slot - x) < 2) || a < 0) { c.save(); c.globalAlpha = .5; c.setLineDash([6, 7]); c.strokeStyle = '#b9b9c0'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - z * .34, cy - z * .34, z * .68, z * .68, 12); c.stroke(); c.restore(); return; }
        Stickers.draw(c, s.id, x, cy + Math.sin(t * 1.6 + i * 1.3) * 1.6, z, (hash(i * 3 + s.id.length) - .5) * .24, { t: t + i * .4, scale: a < .3 ? ease.back(a / .3) : 1, alpha: lock ? .3 : 1 }); });
      if (my.stun > 0) Art.letter(c, '벌서는 중…', 6 + sw * 2, cy, 32);
    }

    big(c, f) { // 화면 가득 글자
      const E = this.eng, L = this.L, { W, H } = L;
      if (E.phase === 'ready' && E.pt > T.ready - .92) { const k = (E.pt - T.ready + .92) / .9; Art.letter(c, '차렷!', W / 2, H * .4, 96, { scale: ease.back(k / .25), rot: -.05, alpha: k > .85 ? (1 - k) / .15 : 1 }); }
      if (f > .05 && f < .42) { const { y, z } = L.far; Art.letter(c, '뒤로~ 돌아!', W / 2, Math.max(L.top + 42, y - 420 * z), Math.min(68, W * .17), { scale: ease.back((f - .05) / .07), rot: -.05, alpha: f > .38 ? (.42 - f) / .04 : 1 }); }
      if (E.phase === 'end') Art.letter(c, '해산!', W / 2, H * .4, 116, { scale: ease.back((this.endT || 0) / .25), rot: .05 });
    }

    hints(c) {
      const u = this.tut, L = this.L, E = this.eng, t = this.t, B = (s, x, y, o) => Art.bubble(c, s, x, y, { size: 24, boil: this.boil, max: L.W - 40, fill: '#e8ff47', fit: L.W, ...o }); if (!E.live || this.cut || E.my.look) return;
      if (!u.a && !this.drag) { const k = (t * .55) % 1, m = ease.io(clamp(k / .6)), x = lerp(6 + 1.5 * L.sw, L.cx + 6, m), y = lerp(L.ty + L.tray * .5, L.gy - 70 * L.s, m), p = new Pen(c, { seed: 8, boil: this.boil, lw: 1.2 }); c.save(); c.globalAlpha = k > .85 ? (1 - k) / .15 : 1; Stickers.draw(c, this.slots[1].id, x, y, ST * L.s, 0, { t, alpha: .85 }); Bao.paw(p, x + 6, y + 30, -Math.PI / 2 - .3, 1.4 * L.s); c.restore(); B('스티커를 끌어서\n등에 꾸욱', L.cx, L.gy - 222 * L.s, {}); }
      else if (!u.a) B(this.drag.zone ? '그대로 멈춰!' : '등까지 살살', L.cx, L.gy - 280 * L.s + 20, {});
      else if (u.b === 1) B(this.drag?.out ? '! 뜨면\n손 떼!!' : '! 뜨면\n곧 돌아봄', L.cx - 104 * L.s, L.gy - 292 * L.s, { size: 29, tail: [L.cx - 18 * L.s, L.gy - 268 * L.s] });
      else if (u.c === 1) { c.save(); c.fillStyle = 'rgba(23,23,26,.4)'; c.beginPath(); c.rect(0, 0, L.W, L.H); c.arc(L.bx, L.by, L.br + 10, 0, TAU, true); c.fill(); c.restore(); B('뒤가 쎄하면 나를 눌러!\n누가 붙이는 중', L.W * .5, L.my - 420 * L.ms, { size: 28, tail: [L.mx - 34 * L.ms, L.my - 300 * L.ms] }); }
    }

    // 걸렸다: 맹하게 다가오다가 두 번째 '둥'에 그림체가 통째로 바뀐다. 그래 놓고 혼내기도 귀찮아서 그냥 눕는다. 읽어야 웃긴 그림(joke)은 눕지 않고 끝까지 버틴다
    closeup(c) {
      const { W, H } = this.L, q = this.cut, k = q.t, z = Math.min(W / 390, H / 620), who = this.eng.seats[q.who], lay = Bao.WILD[q.wild].joke ? 0 : ease.io(clamp((k - .76) / .24)), X = k > .19 && lay < .4 ? Bao.WILD[q.wild] : null, a = k > CUT - .12 ? Math.max(0, (CUT - k) / .12) : 1, s = lerp(lerp(2.5, 1.74, ease.out(k / .1)) * (X ? 1 + .14 * (1 - ease.out((k - .19) / .14)) : 1), 1.1, lay) * z, boil = Math.floor(this.t * 9), fy = H * .56 + (Bao.tallFor(who) * .4 - 4) * s, night = !!(X?.glow || X?.night);
      c.save(); c.globalAlpha = a; c.fillStyle = '#fff'; c.fillRect(-20, -20, W + 40, H + 40); if (lay < 1) { c.save(); if (X) X.bg(c, W, H, W / 2, fy, 104 * s, this.t, boil, 1 /* 맨 위는 시간 자리라 그림 제목을 뺀다 */); else { c.globalAlpha = a * (1 - lay); Art.focus(c, W, H, W / 2, H * .55, Math.min(W * .62, H * .42), boil); } c.restore(); }
      c.save(); c.translate(W / 2 + noise(this.t * 30, 1) * 4 * Math.max(0, 1 - k * 2), lerp(fy + 196 * s, H * .93, lay)); c.scale(s, s); Bao.draw(c, { face: lay > .4 ? 'sleep' : 'stare', wild: X ? q.wild : null, pick: q.nth, name: who.name, foe: this.eng.my.name, full: 1, wide: W / 2 / s, low: (H - fy) / s, mark: lay > .4 ? 'z' : 'none', prop: Bao.propFor(who), lay, t: this.t, boil, on: x => onBody(x, who.on.filter(o => o.z === 2), 1e9, this.t) }); c.restore();
      if (lay < .5) Art.letter(c, q.line, W / 2, H * .15, Math.min(104, W * .25), { alpha: a, sw: .5, scale: ease.back((k - .06) / .12) * (1 - lay), rot: -.05, ...(night ? { color: '#fff', edge: INK } : {}) });
      else Art.letter(c, q.late, W / 2, H * .15, Math.min(54, W * .128), { alpha: a, scale: ease.back((lay - .5) / .4), rot: -.03 }); this.badge(c, '앞', who.name, W / 2, H * .15 + Math.min(104, W * .25) * .8, { size: 24 }); c.restore(); return night;
    }
  }

  window.MatchView = MatchView; window.onBody = onBody; window.decoOf = decoOf;
})();
