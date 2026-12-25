/* 조회시간 규칙 ----------------------------------------------------------
   화면과 소리를 모르는 순수한 규칙. 그래서 봇 시뮬레이션으로 밸런스를 잴 수 있다.

   네 명이 한 줄로 선 고리. 나는 앞사람 등에 붙이고, 뒷사람은 내 등에 붙인다.
   앞사람 머리 위: 비어 있음(안전) → … 이상한데 → ! 고개가 기운다(손 빼!) → 돌아봄
   점수 = 붙인 점수 − 내 몸에 붙은 장수. 내 등에 몇 장인지는 끝나야 안다.

   좌표는 붙임당하는 사람의 몸 좌표(발끝 0,0 / 위가 -y).
   멀티: 자기 자리는 각자 계산하고, 봇은 방장이 계산한다. 결과는 사건(ev)으로만 오간다.
------------------------------------------------------------------------ */
(function (root) {
  const T = { ready: 3.4, half: 25, flip: 3, hold: .6, holdHead: 1.05, grace: .1, stun: 1.35, bust: 3, whip: .5, peek: 1.35, slap: 1.6 };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const NONE = 0, TELL = 1, LOOK = 2;

  /* 같은 반 바오들. 생긴 건 다 똑같고 성격만 다르다.
     look 돌아보는 간격 / tell '!' 길이 / fake 헛돌아봄 / atk 붙이는 간격 / nerve 눈치 / spd 손 빠르기 */
  const BOTS = [
    { name: '지각바오', line: '일단 저지르고 봄', look: [4.4, 7.6], tell: [0.4, 0.62], fake: .1, atk: [1.2, 2.2], nerve: .45, spd: 1.25 },
    { name: '반장바오', line: '떠드는 사람 적고 있음', look: [2.8, 4.6], tell: [0.3, 0.5], fake: .12, atk: [2.2, 3.8], nerve: .85, spd: .85 },
    { name: '졸린바오', line: '서서 자는 중', look: [6, 9.5], tell: [0.5, 0.85], fake: .05, atk: [2, 3.6], nerve: .3, spd: .7, mark: 'z' },
    { name: '눈치바오', line: '뒤통수에 눈 있음', look: [2.4, 4.2], tell: [0.24, 0.42], fake: .34, atk: [1.7, 3], nerve: .92, spd: 1.05 },
    { name: '급식바오', line: '2교시부터 배고픔', look: [4, 6.6], tell: [0.36, 0.6], fake: .16, atk: [1.7, 3], nerve: .55, spd: 1 },
    { name: '전학바오', line: '아직 적응 중', look: [3.4, 5.6], tell: [0.3, 0.58], fake: .28, atk: [2, 3.4], nerve: .7, spd: .9 },
    { name: '엄친바오', line: '숙제는 어제 다 함', look: [3.2, 5.2], tell: [0.28, 0.5], fake: .1, atk: [1.5, 2.8], nerve: .8, spd: 1.1 },
  ];

  class Engine {
    /* seats: [{kind:'me'|'peer'|'bot', name, deco, bot?, peer?}] 네 자리. me: 내 자리 번호. host: 내가 봇을 돌리나 */
    constructor({ seats, me = 0, host = true, ease = 0, pool, id = '' }) {
      Object.assign(this, { me, host, ease, id, t: 0, phase: 'ready', pt: 0, dir: 1, cbs: [], seq: 0, log: [], out: [] });
      this.pool = pool || ['babo', 'merong', 'poop', 'zero', 'stamp', 'culprit'];
      this.seats = seats.map((s, i) => ({ ...s, i, arm: null, look: NONE, lt: 0, sus: 0, stun: 0, on: [], pts: 0, stuck: 0, bust: 0, oops: 0, quiet: 0, b: s.kind === 'bot' ? { ...BOTS[s.bot ?? 0], wait: rnd(2.2, 4.5), next: rnd(3, 5), st: 'idle' } : null }));
      this.chill = 0; this.falseAlarm = rnd(9, 16); this.feel = 0;
    }
    on(fn) { this.cbs.push(fn); return this; }
    front(i) { return this.seats[(i + this.dir + 4) % 4]; }
    behind(i) { return this.seats[(i - this.dir + 4) % 4]; }
    get my() { return this.seats[this.me]; }
    get live() { return this.phase === 'h1' || this.phase === 'h2'; }
    get left() { return this.phase === 'ready' ? T.half * 2 : this.phase === 'h1' ? T.half * 2 - this.pt : this.phase === 'flip' ? T.half : this.phase === 'h2' ? Math.max(0, T.half - this.pt) : 0; }
    mine(s) { return s.i === this.me || (this.host && s.kind === 'bot'); }

    /* ---- 사건 ---- */
    emit(ev) { ev.n = ++this.seq; this.out.push(ev); if (this.out.length > 14) this.out.shift(); this.apply(ev, true); return ev; }
    apply(ev, local = false) {
      const S = this.seats;
      if (ev.k === 's') { // 붙었다: f 누가, o 누구한테, s 스티커, x y r, z 0등 1뒤통수 2얼굴, p 점수
        const o = S[ev.o], f = S[ev.f]; if (!o || !f || o.on.length > 40) return;
        o.on.push({ id: ev.s, x: ev.x, y: ev.y, r: ev.r, z: ev.z, by: ev.f, t: this.t }); f.pts += ev.p; f.stuck++;
        if (o.b && !f.b && ev.z < 2 && this.host) o.sus += ev.z ? .2 : .12; // 붙일 때마다 의심이 쌓인다. 욕심내면 들킨다
      } else if (ev.k === 'c') { // 걸렸다: b 잡은 사람, w 걸린 사람, r 1이면 뒤돌아서 검거
        const w = S[ev.w], b = S[ev.b]; if (!w || !b) return;
        w.arm = null; w.stun = ev.r ? T.bust : T.stun; w.oops++; b.bust++; if (w.b) { w.b.st = 'idle'; w.b.wait = rnd(...w.b.atk) + T.bust; }
      }
      this.log.push({ ...ev, at: this.t });
      this.cbs.forEach(fn => fn(ev, local));
    }
    stick(from, to, s, x, y, r, z, p) { return this.emit({ k: 's', f: from, o: to, s, x: Math.round(x), y: Math.round(y), r: +r.toFixed(2), z, p }); }

    /* ---- 내 손 ---- */
    // 매 프레임: 손 위치(앞사람 몸 좌표), 들고 있는 스티커, 속도(단위/초), 몸 위인지(zone)
    reach(dt, { x, y, id, v = 0, zone }) {
      const m = this.my, o = this.front(this.me); if (!this.live || m.stun > 0) { m.arm = null; return 0; }
      const a = m.arm || (m.arm = { x, y, id, h: 0, z: 0 }); a.x = x; a.y = y; a.id = id; a.z = 1; a.zone = zone;
      const near = zone ? 1 : .4; if (o.kind === 'bot' && this.host) { o.sus += dt * near * (.44 + Math.max(0, v - 300) / 800); } // 서두르면 바스락
      if (zone && v < 620) a.h += dt / (zone === 'head' ? T.holdHead : T.hold); else a.h = Math.max(0, a.h - dt * 3);
      if (a.h >= 1 && o.look !== LOOK) return zone === 'head' ? 2 : 1;
      return 0;
    }
    place(x, y, r, id, zone) { // 내가 붙이기 성공
      const m = this.my, o = this.front(this.me),
        close = o.look === TELL && this.warn > .24 ? 1 : 0, // 들키기 직전에 붙이면 아슬아슬 +1
         p = (zone === 'head' ? 2 : 1) + close;
      m.arm = null;
      const ev = this.stick(this.me, o.i, id, x, y, r, zone === 'head' ? 1 : 0, p); ev.close = close; return ev;
    }
    pull() { this.my.arm = null; }

    /* ---- 내가 뒤돌아보기 ---- */
    turn() { const m = this.my; if (!this.live || m.look || m.stun > 0) return false; m.arm = null; m.look = TELL; m.lt = T.whip; m.hit = null; return true; }
    slap(id, x, y, r) { const m = this.my; if (m.hit == null) return; const w = this.seats[m.hit]; m.hit = null; m.lt = Math.min(m.lt, .75); return this.stick(this.me, w.i, id, x, y, r, 2, 2); }

    /* ---- 한 박자 ---- */
    step(dt) {
      this.t += dt; this.pt += dt;
      const go = p => { this.phase = p; this.pt = 0; this.seats.forEach(s => { s.arm = null; if (s.look && p !== 'h1') { s.look = NONE; s.hit = null; } s.sus = 0; if (s.b) { s.b.st = 'idle'; s.b.wait = rnd(1.6, 3.4); s.b.next = rnd(2.4, 4.6); } }); this.cbs.forEach(fn => fn({ k: 'phase', p }, true)); };
      if (this.phase === 'ready' && this.pt >= T.ready) go('h1');
      else if (this.phase === 'h1' && this.pt >= T.half) { go('flip'); this.dir = -1; }
      else if (this.phase === 'flip' && this.pt >= T.flip) go('h2');
      else if (this.phase === 'h2' && this.pt >= T.half) go('end');
      if (!this.live) return;
      for (const s of this.seats) {
        s.stun = Math.max(0, s.stun - dt);
        if (!this.mine(s)) continue;
        if (s.b) { this.brainLook(s, dt); this.brainHand(s, dt); }
        else if (s.look) this.myLook(s, dt);
      }
      this.sense(dt);
    }

    // 뒤가 쎄함
    sense(dt) {
      this.warn = this.front(this.me).look === TELL ? (this.warn || 0) + dt : 0;
      const c = this.behind(this.me), a = c.arm; this.falseAlarm -= dt;
      if (a && a.z > .22 && !c.back) { if (!c.felt) { c.felt = 1; this.feel = Math.random() < .88 ? rnd(.03, .3) : 99; } this.feel -= dt; if (this.feel <= 0) this.chill = Math.min(1, this.chill + dt * 7); }
      else { if (!a) c.felt = 0; this.chill = Math.max(0, this.chill - dt * 2.6); }
      if (this.falseAlarm < 0) { this.chill = 1; this.falseAlarm = rnd(10, 18); }
    }
    myLook(s, dt) {
      s.lt -= dt;
      if (s.look === TELL && s.lt <= 0) {
        s.look = LOOK; const c = this.behind(s.i);
        if (c.arm && c.arm.z > .12) { s.lt = T.slap; s.hit = c.i; this.emit({ k: 'c', b: s.i, w: c.i, r: 1 }); } else { s.lt = T.peek; s.hit = null; this.cbs.forEach(fn => fn({ k: 'clear', o: c.i }, true)); }
      } else if (s.look === LOOK && s.lt <= 0) { s.look = NONE; s.hit = null; }
    }

    // 봇: 돌아보기
    brainLook(s, dt) {
      const b = s.b, hunter = this.behind(s.i), easy = 1 + this.ease * .45;
      s.quiet += dt;
      if (s.stun > 0) { s.look = NONE; s.sus = 0; return; }
      if (s.look === NONE) {
        if (!hunter.arm) s.sus = Math.max(0, s.sus - dt * .16); if (hunter.kind === 'peer' && hunter.arm) s.sus += dt * .5;
        b.next -= dt; if (s.sus < 1 && (b.next > 0 || b.st === 'reach')) return; // 자기도 붙이는 중이면 안 돌아본다 = 기회
        b.fake = s.sus < 1 && Math.random() < b.fake; s.look = TELL; s.lt = b.tl = rnd(...b.tell) * easy; b.st = 'idle'; s.arm = null;
      } else if (s.look === TELL) {
        s.lt -= dt; if (s.lt > 0) return;
        if (b.fake) { s.look = NONE; b.next = rnd(.9, 2.4); s.sus = 0; this.cbs.forEach(fn => fn({ k: 'fake', o: s.i }, true)); return; }
        s.look = LOOK; s.lt = rnd(1.1, 1.9); b.seen = 0; b.done = false;
      } else {
        s.lt -= dt; b.seen += dt;
        if (!b.done && b.seen > T.grace && hunter.arm) {
          b.done = true; s.lt = Math.max(s.lt, 1.2); this.emit({ k: 'c', b: s.i, w: hunter.i, r: 0 });
          const id = this.pool[Math.floor(Math.random() * this.pool.length)]; b.pay = { t: .55, o: hunter.i, id };
        }
        if (b.pay && (b.pay.t -= dt) <= 0) { this.stick(s.i, b.pay.o, b.pay.id, rnd(-40, 40), rnd(-250, -226), rnd(-.4, .4), 2, 1); b.pay = null; }
        if (s.lt <= 0 && !b.pay) { s.look = NONE; s.sus = .38; b.next = rnd(...b.look) * (1 + this.ease * .25); }
      }
    }

    // 봇: 붙이기
    brainHand(s, dt) {
      const b = s.b, o = this.front(s.i);
      if (s.stun > 0 || s.look) { s.arm = null; b.st = 'idle'; return; }
      if (b.st === 'idle') {
        s.arm = null; b.wait -= dt * (o.b ? Engine.K.bot : Engine.K.me - this.ease * .4); if (b.wait > 0 || o.look) return; // 자기들끼리는 더 부지런하다
        b.st = 'reach'; b.p = 0; b.id = this.pool[Math.floor(Math.random() * this.pool.length)]; b.react = null; b.head = Math.random() < .34;
        let best = null, far = -1; for (let i = 0; i < 6; i++) { const q = b.head ? [rnd(-64, 64), rnd(-240, -156)] : [rnd(-52, 52), rnd(-96, -34)], d = Math.min(200, ...o.on.map(k => Math.hypot(k.x - q[0], k.y - q[1]))); if (d > far) { far = d; best = q; } } b.spot = best;
      } else if (b.st === 'reach') {
        b.p += dt * b.spd * (o.b ? .9 : .78 - this.ease * .2);
        const k = Math.min(1, b.p / .72); s.arm = { x: b.spot[0], y: b.spot[1], id: b.id, z: k, h: 0 };
        if (o.look === TELL && b.react === null) b.react = Math.random() < b.nerve ? rnd(.14, .42) : 99;
        if (b.react !== null && (b.react -= dt) <= 0) { b.st = 'idle'; s.arm = null; b.wait = rnd(1.4, 3); b.dodge = this.t; return; }
        if (o.look === LOOK) return; // 얼어붙음. 곧 걸린다
        if (b.p >= (b.head ? 1.25 : 1)) { this.stick(s.i, o.i, b.id, b.spot[0], b.spot[1], rnd(-.35, .35), b.head ? 1 : 0, b.head ? 2 : 1); s.arm = null; b.st = 'idle'; b.wait = rnd(...b.atk); }
      }
    }

    // 나간 사람 자리에 로봇 세우기
    toBot(i) { const s = this.seats[i], n = (i * 3 + 4) % BOTS.length; s.kind = 'bot'; s.peer = null; s.arm = null; s.look = NONE; s.hit = null; s.b = { ...BOTS[n], name: s.name, wait: rnd(1.5, 3), next: rnd(2, 4), st: 'idle' }; }

    /* ---- 결산 ---- */
    result() {
      const R = this.seats.map(s => ({ i: s.i, name: s.name, kind: s.kind, hat: s.hat, plus: s.pts, minus: s.on.length, total: s.pts - s.on.length, on: s.on, bust: s.bust, oops: s.oops }));
      const rank = [...R].sort((a, b) => b.total - a.total || a.minus - b.minus || b.plus - a.plus || a.i - b.i); rank.forEach((r, k) => r.rank = k + 1);
      const most = [...R].sort((a, b) => b.minus - a.minus || a.total - b.total)[0];
      return { rows: rank, king: rank[0], hogu: most, me: R[this.me], by: i => R[i] };
    }

    /* ---- 주고받기(멀티) ---- */
    // 내 자리(+방장이면 봇들)의 지금 상태. 전부 절대값이라 중간에 빠져도 된다
    pack() {
      const q = {}; for (const s of this.seats) if (this.mine(s)) q[s.i] = [s.arm ? [Math.round(s.arm.x), Math.round(s.arm.y), s.arm.id, +s.arm.z.toFixed(2)] : 0, s.look, s.stun > 0 ? 1 : 0, Math.round(Math.min(1, s.sus) * 9)];
      return { g: this.id, t: Math.round((this.phase === 'ready' ? this.pt : this.t) * 1000), h: this.host ? 1 : 0, q, e: this.out };
    }
    // 남의 상태 받기. from: 그 사람이 맡은 자리들
    take(m, seatsOf, hostly) {
      if (!m || m.g !== this.id) return;
      for (const k in m.q || {}) { const s = this.seats[+k], v = m.q[k]; if (!s || this.mine(s) || !seatsOf.includes(s.i) || !Array.isArray(v)) continue;
        s.arm = Array.isArray(v[0]) ? { x: +v[0][0] || 0, y: +v[0][1] || 0, id: String(v[0][2]), z: +v[0][3] || 0, h: 0 } : null; s.look = v[1] === 1 ? 1 : v[1] === 2 ? 2 : 0; if (s.kind === 'bot') s.sus = Math.min(1, (+v[3] || 0) / 9); }
      const seen = this.seen || (this.seen = {}); const key = m.from; let top = seen[key] || 0;
      for (const ev of Array.isArray(m.e) ? m.e : []) {
        if (!ev || !(ev.n > top)) continue; top = ev.n; const act = ev.k === 's' ? ev.f : ev.k === 'c' ? ev.b : -1; if (!seatsOf.includes(act)) continue;
        if (ev.k === 's' && !(Number.isFinite(ev.x) && Number.isFinite(ev.y) && Number.isFinite(ev.r) && this.seats[ev.o] && ev.p >= 0 && ev.p <= 3)) continue;
        this.apply(ev);
      }
      seen[key] = top;
      if (hostly && Number.isFinite(m.t) && this.phase !== 'end') { const d = m.t / 1000 - this.t; if (Math.abs(d) > .35 && this.phase !== 'ready') { this.t += d; this.pt = Math.max(0, this.pt + d); } }
    }
  }

  Engine.K = { bot: 3.4, me: 1.2 }; // 봇이 붙이는 부지런함: 봇끼리 / 나한테. 모의 경기 300판씩 돌려서 고른 값
  root.Engine = Engine; root.Engine.T = T; root.Engine.BOTS = BOTS; Object.assign(Engine, { NONE, TELL, LOOK });
})(typeof window === 'undefined' ? globalThis : window);
