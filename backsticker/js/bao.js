/* 이따바오 --------------------------------------------------------------
   이 게임의 유일한 캐릭터. 판다. 뭐든 "이따가" 한다고 해서 이따바오다(이따 봐요).
   - 기본은 맹하게: 눈은 작은 점, 코와 입은 턱 가까이, 입꼬리는 올리지도 내리지도 않는다
   - 눈가 무늬가 눈썹 노릇을 한다: 기분에 따라 기울고, 동그래지고, 처진다
   - 돌아보기 직전에 고개가 스르륵 기운다(tilt)
   - 혼내려다가도 귀찮으면 그냥 눕는다(lay)
   - 몸은 흰색, 선과 무늬는 먹색뿐. 색은 스티커만 갖는다. 털 자국과 주름은 그리지 않는다
   - 화면에서 '나'인 판다만 노란 테두리(halo)와 깃발(prop: me)을 단다. 다 똑같은 판다라서 이게 없으면 누가 나인지 모른다
   좌표계: 발끝이 (0,0), 위로 갈수록 -y. 귀 끝까지 대략 284.
------------------------------------------------------------------------ */
(function () {
  const { noise, lerp, clamp, TAU, curve } = Ink, K = '#17171a', HI = '#e8ff47', W = 4;

  /* ---- 펜 ---- 가늘고 둥근 선. 살짝 삐뚤고, 순간마다 조금 떨린다(boil) */
  let ROUGH = 0; // 그림이 망가진 정도. 0은 평소, 1은 마감 직전: 선이 삐뚤고, 끝이 안 맞고, 까만 데는 대충 칠한다
  class Crayon {
    constructor(c, { seed = 1, boil = 0, lw = 1, ink = K, rough = ROUGH } = {}) { this.c = c; this.s = seed * 13.7 + boil * 5.3; this.z = seed * 3.1; this.lw = lw; this.col = ink; this.k = 0; this.m = rough; }
    pts(q, closed, wob = 1) {
      const a = curve(q, closed, 5), n = a.length, s = this.s + (this.k += 7.1), z = this.z + this.k, g = this.m && this.m * 10 * clamp(n / 90, .1, 1), at = (i, f, o) => closed ? lerp(noise(i * f, o), noise((i - n) * f, o), i / n) : noise(i * f, o);
      return a.map(([x, y], i) => [x + wob * (at(i, .13, s) * 1.1 + at(i, .045, z) * 2.4) + (g && g * at(i, .07, z + 60)), y + wob * (at(i, .13, s + 31) * 1.1 + at(i, .045, z + 17) * 2.4) + (g && g * at(i, .07, z + 77))]);
    }
    // 까만 데를 연필로 북북 칠한 것. 흰 바탕을 먼저 깔아서 뒤가 비치지 않는다
    scrub(x, y, rx, ry, color) {
      const c = this.c, s = this.s + (this.k += 7.1), z = this.z + this.k, g = 5 + this.m * 2.6 + Math.max(0, ry - 30) * .05, n = Math.max(5, Math.round(ry * 2 / g)); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
      c.strokeStyle = color || this.col; c.lineWidth = 5.2 * this.lw; c.lineCap = c.lineJoin = 'round'; c.beginPath();
      for (let i = 0; i <= n; i++) { const v = i / n * 2 - 1, h = Math.sqrt(Math.max(.05, 1 - v * v)) * rx * (.86 + .3 * Ink.hash(z + i)), e = i % 2 ? 1 : -1; c[i ? 'lineTo' : 'moveTo'](x + e * h + noise(i, s) * 1.2, y + v * ry - e * h * .2 + noise(i, s + 9) * 1.2); } c.stroke(); return this;
    }
    go(a, closed) { const c = this.c; c.beginPath(); a.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); closed && c.closePath(); }
    // 점들을 따라 띠를 채워 선을 긋는다. 굵기는 길이를 따라 조금씩 변하고, 열린 선은 끝이 살짝 가늘다
    ink(a, w, color, closed) {
      if (closed && this.m > .3 && a.length > 36) { const k = Math.round(a.length * .06), d = this.m * 9, b = [...a, ...a.slice(0, k)]; a = b.map(([x, y], i) => { const u = i / b.length - .5; return [x + u * d, y - u * d]; }); closed = false; } // 한 바퀴 돌고 왔더니 끝이 안 맞는다
      const c = this.c, s = this.s + this.k, r = w * this.lw / 2; if (closed) a = [...a, a[0]]; const n = a.length, D = [0], N = []; for (let i = 1; i < n; i++) D.push(D[i - 1] + Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]));
      const L = D[n - 1], R = D.map(d => r * (closed ? 1 : Math.min(1, .7 + Math.min(d, L - d) / 34)) * (1 + (closed ? lerp(noise(d * .021, s), noise((d - L) * .021, s), d / L) : noise(d * .021, s)) * .18));
      c.fillStyle = color || this.col; c.beginPath(); const spot = i => { c.moveTo(a[i][0] + R[i], a[i][1]); c.arc(a[i][0], a[i][1], R[i], 0, TAU, true); };
      for (let i = 0; i < n; i++) { const p = a[i ? i - 1 : closed ? n - 2 : 0], q = a[i < n - 1 ? i + 1 : closed ? 1 : n - 1], o = a[i]; let ax = o[0] - p[0], ay = o[1] - p[1], bx = q[0] - o[0], by = q[1] - o[1]; const A = Math.hypot(ax, ay), B = Math.hypot(bx, by); if (A) { ax /= A; ay /= A; } if (B) { bx /= B; by /= B; } const x = ax + bx, y = ay + by, m = Math.hypot(x, y) || 1; N.push([-y / m, x / m]); if (A && B && ax * bx + ay * by < .82) spot(i); }
      for (let i = 0; i < n - 1; i++) { const [x0, y0] = a[i], [x1, y1] = a[i + 1], [u0, v0] = N[i], [u1, v1] = N[i + 1], r0 = R[i], r1 = R[i + 1]; c.moveTo(x0 + u0 * r0, y0 + v0 * r0); c.lineTo(x1 + u1 * r1, y1 + v1 * r1); c.lineTo(x1 - u1 * r1, y1 - v1 * r1); c.lineTo(x0 - u0 * r0, y0 - v0 * r0); c.closePath(); }
      if (!closed) { spot(0); spot(n - 1); } c.fill();
    }
    line(q, { w = W, color, wob = 1 } = {}) { this.ink(this.pts(q, false, wob), w, color); return this; }
    // 닫힌 모양. gap: [[자리, 길이], …] 둘레를 1로 봤을 때 선을 떼는 곳. inside: 모양 안쪽에만 그릴 것
    shape(q, { w = W, fill = '#fff', color, wob = 1, gap, inside } = {}) {
      const a = this.pts(q, true, wob), c = this.c; if (fill) { this.go(a, true); c.fillStyle = fill; c.fill(); if (this.m > .35 && fill === this.col && a.length > 16) { const X = a.map(v => v[0]), Y = a.map(v => v[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); c.fillStyle = '#fff'; c.fill(); this.scrub((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2); } }
      if (inside) { c.save(); this.go(a, true); c.clip(); inside(); c.restore(); }
      if (w) { const n = a.length; if (gap) gap.forEach(([u, l], g) => { const b = [], to = Math.round(((gap[g + 1] || [gap[0][0] + 1])[0]) * n); for (let i = Math.round((u + l) * n); i <= to; i++) b.push(a[i % n]); this.ink(b, w, color); }); else this.ink(a, w, color, true); } return this;
    }
    // 채우기는 닫고, 선은 열어 두는 모양 (몸에 붙는 것)
    flap(q, { w = W, fill = '#fff', color, wob = 1 } = {}) { const a = this.pts(q, false, wob), c = this.c; if (fill) { this.go(a, true); c.fillStyle = fill; c.fill(); } this.ink(a, w, color); return this; }
    dot(x, y, rx, ry = rx, color, rot = 0) { if (this.m > .35 && !color && rx > 11 && ry > 9) return this.scrub(x, y, rx, ry); const c = this.c; c.fillStyle = color || this.col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); return this; }
    text(str, x, y, size) { const c = this.c; c.font = `700 ${size}px Gaegu, "Apple SD Gothic Neo", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = this.col; c.fillText(str, x, y); return this; }
  }
  // 둥근 네모와 동그라미 사이. pear는 아래쪽이 퍼지는 정도
  const blob = (cx, cy, rx, ry, { n = 2.35, pear = 0, m = 28 } = {}) => { const q = []; for (let i = 0; i < m; i++) { const a = i / m * TAU - Math.PI / 2, C = Math.cos(a), S = Math.sin(a), v = Math.sign(S) * Math.pow(Math.abs(S), 2 / n); q.push([cx + Math.sign(C) * Math.pow(Math.abs(C), 2 / n) * rx * (1 + pear * v), cy + v * ry]); } return q; };
  const mv = (q, x, y, s = 1) => q.map(([a, b, k]) => [a * s + x, b + y, k]);

  /* ---- 몸 ---- [가운데 x, y, 반지름 x, y] */
  const HEAD = [0, -196, 104, 78], TORSO = [0, -69, 84, 67], PIVOT = [0, -130], TOP = -276;
  const HB = blob(...HEAD, { n: 2.4, pear: .05 }), HC = curve(HB, true, 5), BB = blob(...TORSO, { n: 2.3, pear: .12 }), EAR = [72, -258, 27, 26];
  const REST = [[-26, -22], [10, -14], [28, 12], [22, 34], [2, 40], [-14, 26], [-20, 4]]; // 배 위에 얹은 앞발
  // 옆모습: 몸은 줄 선 쪽을 보고 고개만 돌아간다. yaw는 고개가 보는 쪽(-1 왼쪽, 0 정면, 1 오른쪽)
  const SB = blob(0, -69, 78, 67, { n: 2.3, pear: .12 }), ARM = [[-22, -26], [8, -22], [24, 4], [26, 26], [8, 36], [-10, 22], [-22, 0]], YAW = 36, THIN = .13;
  const yawX = (x, y, k) => y < -246 && Math.abs(x) > 50 ? x - k * 12 : clamp(x * (1 - THIN * Math.abs(k)) + k * YAW, -90, 90), unyawX = (x, k) => (x - k * YAW) / (1 - THIN * Math.abs(k)); // 얼굴 위의 점이 고개를 따라 가는 자리

  // 앞에서 본 몸통만. 몸을 새로 그리는 그림체(wreck.js)가 갖다 쓴다
  const torso = p => { p.k = 0; p.shape(BB); for (const s of [-1, 1]) p.shape(mv(REST, 55 * s, -100, s), { fill: p.col, w: 3 }); for (const s of [-1, 1]) { p.dot(44 * s, -18, 28, 20); p.dot(44 * s, -15, 10, 7.6, '#fff'); } };

  /* ---- 머리 위 기분 ---- 뒷모습에서도 보이는 유일한 신호. '!'가 뜨면 곧 돌아본다 */
  function mark(p, m, t = 0, pop = 1, dx = 0, up = 0) {
    if (m === 'none') return; const c = p.c, w = 7; c.save(); c.translate(dx, TOP - 3 - up); c.rotate(Math.sin(t * 2.1) * .07); c.scale(pop, pop);
    const L = (q, o) => p.line(q, { w, wob: .5, ...o }), dot = (x = 0) => p.dot(x, -7, 5.4, 5.4);
    switch (m) {
      case '!': dot(); L([[0, -22], [1, -38], [2, -59]], { w: 10.5 }); break;
      case '!!': dot(-8); dot(12); L([[-9, -22], [-10, -40], [-11, -60]], { w: 10 }); L([[13, -21], [15, -38], [18, -57]], { w: 10 }); break;
      case '…': for (let i = 0; i < 3; i++) p.dot(-16 + i * 16, -12 - 3 * Math.max(0, Math.sin(t * 5 - i * .9)), 5, 5); break;
      case '♪': p.dot(-4, -12, 8, 6.4, null, -.3); L([[3, -14], [4, -36], [5, -57]], { w: 5 }); L([[5, -57], [17, -51], [21, -39]], { w: 6 }); break;
      case 'ㅋ': for (const x of [-12, 16]) { L([[x - 9, -42], [x + 6, -44], [x + 9, -40], [x + 6, -12]], { w: 5.4 }); L([[x - 9, -28], [x + 7, -29]], { w: 5 }); } break;
      case '♥': p.shape([[0, -6, 1], [-19, -26], [-16, -42], [-5, -42], [0, -32, 1], [5, -42], [17, -42], [19, -26]], { fill: p.col, wob: .4 }); break;
      case 'z': L([[-10, -38, 1], [8, -40, 1], [-10, -12, 1], [10, -13]], { w: 6 }); L([[17, -60, 1], [29, -61, 1], [18, -45, 1], [31, -46]], { w: 4.6 }); break;
      case '#': for (const s of [-1, 1]) { L([[s * 5, -48], [s * 6, -34], [s * 19, -31]], { w: 5.4 }); L([[s * 5, -8], [s * 6, -22], [s * 19, -25]], { w: 5.4 }); } break;
      case '@': { const q = []; for (let i = 0; i < 18; i++) { const a = i * .8 + t * 4, r = 2 + i * 1.25; q.push([Math.cos(a) * r, -30 + Math.sin(a) * r * .8]); } L(q, { w: 5, wob: .2 }); break; }
      case 'ㅠ': for (const x of [-14, 14]) { L([[x - 11, -36], [x + 11, -37]], { w: 5.4 }); for (const q of [-4, 4]) L([[x + q, -35], [x + q * 1.2, -12]], { w: 5 }); } break;
      case '?': dot(); L([[0, -20], [1, -30], [13, -40], [17, -52], [8, -64], [-7, -64], [-15, -54]]);
    }
    c.restore();
  }

  /* ---- 눈 ---- 검은 무늬 안에 흰색으로 그린다. s는 왼쪽 -1, 오른쪽 1 */
  function eye(p, sty, x, y, s, t, inv) {
    const w = inv ? p.col : '#fff', k = p.col, c = p.c, L = (q, W = 3.6) => p.line(q, { w: W, color: w, wob: .3 }), ball = (dx, dy, r = 9, q = 4.2) => { if (!inv) p.dot(x, y, r, r * 1.06, w); p.dot(x + dx, y + dy, q, q * 1.08, k); };
    if (inv) switch (sty) { // 안경알처럼 하얀 데서는 검은 눈동자만
      case 'lid': case 'glare': { const a = sty === 'glare' ? s * -4 : 0; L([[x - 11, y - 3 - a], [x + 11, y - 3 + a]], 4); p.dot(x, y + 1.5, 4.4, 4, k); return; }
      case 'wet': p.dot(x, y, 8, 8.6, k); p.dot(x - 2.6, y - 3, 3, 3, '#fff'); return;
    }
    switch (sty) {
      // 생김새마다 하나씩 있는 눈
      case 'melt': L([[x - 9.5, y - 3.4], [x - 5.4, y + 1.6], [x, y + 3.2], [x + 5.4, y + 1.6], [x + 9.5, y - 3.4]], 4.2); break;
      case 'gloss': L([[x - 17, y + 7], [x - 7, y - 11]], 5); L([[x - 7, y + 9], [x, y - 4]], 3.2); break;
      case 'bulge': p.dot(x - s * 3, y + 1, 7.6, 8, k); p.dot(x - s * 3 - 2.4, y - 2, 2.3, 2.3, '#fff'); break;
      case 'slit': p.dot(x + clamp(Math.sin(t * 1.7 + .9) * 3, -1, 1) * 12.5, y, 6.6, 7.6, k); break;
      case 'shine': p.dot(x - 7, y - 9, 8.4, 9, w); p.dot(x + 7, y + 8, 4.2, 4.4, w); p.dot(x - 6, y + 11, 2.2, 2.2, w); break;
      case 'iris': p.dot(x + 1, y, 6.8, 6.8, k); p.dot(x - 1.4, y - 2.4, 2.3, 2.3, '#fff'); break;
      case 'line': L([[x - 7, y], [x, y + 2.6], [x + 7, y]]); break;
      case 'arc': L([[x - 7, y + 4], [x, y - 4], [x + 7, y + 4]], 4); break;
      case 'shut': L([[x + s * 6, y - 5.5], [x - s * 5, y, 1], [x + s * 6, y + 5.5]], 3.8); break;
      case 'big': p.dot(x, y, 4.6, 5, w); break;
      case 'ring': ball(0, 0, 10, 2.8); break;
      case 'side': ball(4.2, 0); break;
      case 'sideL': ball(-4.2, 0); break;
      case 'up': ball(2, -4.2); break;
      case 'derp': ball(s * 3.8, -s * 3); break;
      case 'lid': case 'glare': case 'coy': { const a = sty === 'glare' ? s * -.42 : 0, q = sty === 'coy' ? 4.4 : 0; c.save(); c.translate(x, y + 1); c.rotate(a); c.beginPath(); c.rect(-14, 0, 28, 14); c.clip(); p.dot(0, 0, 10, 9.4, w); p.dot(q, 1.4, 4.2, 4.6, k); c.restore(); break; }
      case 'wet': { const q = Math.sin(t * 9) * .5; p.dot(x - 2 + q, y - 3, 6, 6.4, w); p.dot(x + 5, y + 6 - q, 2.9, 2.9, w); p.dot(x - 5, y + 7, 1.7, 1.7, w); break; }
      case 'heart': c.fillStyle = w; c.beginPath(); c.moveTo(x, y + 9); c.bezierCurveTo(x - 17, y - 3, x - 8, y - 13, x, y - 4.5); c.bezierCurveTo(x + 8, y - 13, x + 17, y - 3, x, y + 9); c.fill(); break;
      case 'dizzy': { const q = []; for (let i = 0; i < 15; i++) { const a = i * .85 + t * 5 * s, r = i / 14 * 11; q.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } p.line(q, { w: 2.8, color: w, wob: .1 }); break; }
      default: p.dot(x, y, 3.4, 3.8, w, s * .15);
    }
  }

  /* ---- 입 ---- */
  const arcs = (x, y, w, d, cut) => { const q = []; for (let i = 0; i <= 7; i++) { const a = cut + (Math.PI - cut) * i / 7; q.push([x - w / 4 - Math.cos(a) * w / 4, y + Math.sin(a) * w * d, i === 7 ? 1 : 0]); } for (let i = 1; i <= 7; i++) { const a = (Math.PI - cut) * i / 7; q.push([x + w / 4 - Math.cos(a) * w / 4, y + Math.sin(a) * w * d * .94]); } return q; };
  function mouth(p, m, x, y, t) {
    const L = (q, o) => p.line(q.map(([a, b, k]) => [x + a, y + b, k]), { w: 3.7, wob: .35, ...o }), F = (q, o) => p.shape(q.map(([a, b, k]) => [x + a, y + b, k]), { w: 3.6, wob: .35, ...o });
    // 벌린 입: 웃을 땐 위가, 울 땐(cry) 아래가 평평한 반달. 먹색에 흰 혀
    const gape = (w, h, y0 = 0, cry) => { const c = p.c, a = y + y0 + (cry ? h : 0), b = y + y0 + (cry ? -h * .34 : h * 1.34); c.save(); c.beginPath(); c.moveTo(x - w, a); c.bezierCurveTo(x - w, b, x + w, b, x + w, a); c.closePath(); c.fillStyle = c.strokeStyle = p.col; c.lineWidth = 3.4; c.lineJoin = 'round'; c.fill(); c.stroke(); c.clip(); p.dot(x, y + y0 + h * 1.04, w * .6, h * .34, '#fff'); c.restore(); };
    switch (m) {
      case 'prim': L([[-7, 7], [0, 0, 1], [7, 7]]); break;
      case 'aah': gape(8, 9, 2); break;
      case 'dash': L([[0, 4], [16, 3]]); break;
      case 'beam': gape(18, 20, -3); p.shape([[x - 8, y - 2, 1], [x + 8, y - 2, 1], [x + 7, y + 4.5], [x - 7, y + 4.5]], { w: 0, wob: .2 }); p.line([[x, y - 2], [x, y + 4]], { w: 1.8, wob: .1 }); break;
      case 'gawp': F([[0, 0], [8, 11], [-8, 11]], { fill: p.col, w: 3 }); break;
      case 'lips': { const q = 1 + Math.sin(t * 4.2) * .3; p.dot(x, y + 5, 15.5, 11.5); p.dot(x, y + 5, 11.6, 7.8, '#fff'); p.dot(x, y + 5, 4.6, 3.4 * q); break; }
      case 'sour': L([[-11, 6], [-5.5, 1], [0, 6], [5.5, 1], [11, 6]]); for (const s of [-1, 1]) { L([[s * 17, -2], [s * 22, -6]], { w: 2.8 }); L([[s * 18, 8], [s * 24, 10]], { w: 2.8 }); } break;
      case 'firm': L([[-13, 4], [13, 4]], { w: 4.4, wob: .2 }); break;
      case 'chew': L([[-6, 5], [0, 5 + Math.sin(t * 7) * 2.4], [6, 5]]); break;
      case 'dot': p.dot(x, y + 4, 3.8, 4.4); break;
      case 'suave': L([[-13, 2], [-2, 5], [14, -2]]); L([[-4, 12], [6, 12]], { w: 3 }); break;
      case 'flat': L([[-9, 4], [0, 3], [9, 4]]); break;
      case 'frown': L([[-8, 7], [0, 1], [8, 7]]); break;
      case 'wavy': L([[-14, 4], [-7, 0], [0, 5], [7, 0], [14, 4]]); break;
      case 'smirk': L([[-9, 3], [2, 6], [14, -3]]); L([[12, -7], [16, -3], [14, 1]], { w: 2.8 }); break;
      case 'o': p.dot(x, y + 5, 4.6, 6); break;
      case 'kiss': p.dot(x, y + 6, 5.8, 6.6); p.dot(x, y + 6, 2.5, 3.2, '#fff'); break;
      case 'smile': p.line(arcs(x, y - 2, 36, .24, 0), { w: 3.7, wob: .35 }); break;
      case 'tongue': F([[-6.5, 4], [6.5, 4], [7, 13], [0, 19], [-7, 13]], { w: 3.2 }); L([[0, 8], [0, 12]], { w: 2.6 }); p.line(arcs(x, y - 3, 36, .24, 0), { w: 3.7, wob: .35 }); break;
      case 'laugh': gape(15, 17, 2); break;
      case 'open': gape(9, 13, 2); break;
      case 'talk': gape(9, 6 + Math.abs(Math.sin(t * 13)) * 8, 2); break;
      case 'wail': gape(13, 14 + Math.sin(t * 15) * 1.2, 4, 1); break;
      case 'drool': p.line(arcs(x, y, 35, .22, .72), { w: 3.7, wob: .35 }); F([[17, 5, 1], [21, 14], [17, 19], [13, 14]], { w: 2.6, wob: .1 }); break;
      case 'pout': L([[-7, 7], [0, 2], [7, 7]]); for (const s of [-1, 1]) L([[s * 31, -6], [s * 37, 2], [s * 32, 10]], { w: 3 }); break; // 볼을 부풀림
      default: p.line(arcs(x, y, 35, .22, .72), { w: 3.7, wob: .35 }); // 기본: 아무 생각 없음
    }
  }
  const sweat = (p, x, y, s = 1) => p.shape([[x, y - 10 * s, 1], [x + 5.5 * s, y + 1 * s], [x, y + 6 * s], [x - 5.5 * s, y + 1 * s]], { w: 3, wob: .3 });

  /* ---- 표정 ----
     e 눈 / m 입 / k 머리 위 기분 / pr 무늬 기울기(.62 처짐이 기본, 음수면 화남) / ps 무늬 크기 / up 오른쪽 무늬만 올라간 만큼
     gx gy 얼굴이 쏠린 만큼 / z 크기 / r 기울기 / sweat 땀 / tears 눈물 */
  const FACE = {
    idle: { k: 'none' },
    blink: { e: 'line', k: 'none' },
    derp: { e: 'derp', m: 'drool', k: 'none', ps: 1.2, pr: .4 },
    hm: { e: 'up', m: 'flat', k: '…', ps: 1.18, pr: .4, up: 7 },
    sus: { e: 'lid', m: 'flat', k: '…', ps: 1.2, pr: -.3, gy: 3, z: 1.05 },
    sus2: { e: 'lid', m: 'frown', k: '…', ps: 1.2, pr: .2, up: 8 },
    shock: { e: 'ring', m: 'o', k: '!', ps: 1.24, pr: .1, sweat: 1 },
    caught: { e: 'side', m: 'wavy', k: '!', ps: 1.2, pr: .5, gx: 9, sweat: 2 },
    lie: { e: 'sideL', m: 'kiss', k: '♪', ps: 1.18, pr: .3, gx: -15, gy: -4 },
    whistle: { e: 'up', m: 'kiss', k: '♪', ps: 1.18, pr: .4, gx: 13, gy: -5 },
    cry: { e: 'line', m: 'wail', k: 'ㅠ', ps: 1.05, pr: .9, tears: 2 },
    sob: { e: 'wet', m: 'wavy', k: 'ㅠ', ps: 1.24, pr: .8, tears: 1 },
    smug: { e: 'arc', m: 'smirk', k: 'ㅋ', ps: 1.08, pr: .2 },
    laugh: { e: 'shut', m: 'laugh', k: 'ㅋ', ps: 1.12, pr: .5 },
    tongue: { e: 'arc', m: 'tongue', k: 'ㅋ', ps: 1.08, pr: .5 },
    angry: { e: 'glare', m: 'pout', k: '#', ps: 1.22, pr: -.6, z: 1.04 },
    stare: { e: 'big', m: 'flat', k: 'none', ps: 1.12, pr: .4, own: 1 },
    dizzy: { e: 'dizzy', m: 'wavy', k: '@', ps: 1.3, pr: .1 },
    ouch: { e: 'shut', m: 'open', k: '!', ps: 1.14, pr: .75 },
    sleep: { e: 'line', m: 'drool', k: 'z', pr: .75, gy: 5 },
    love: { e: 'heart', m: 'smile', k: '♥', ps: 1.26, pr: .3 },
    wow: { e: 'wet', m: 'open', k: '♥', ps: 1.26, pr: .2 },
    talk: { m: 'talk', k: 'none' },
  };

  /* ---- 생김새 ----
     몸은 똑같은 판다인데 얼굴은 딴사람이다: 눈가 무늬, 눈, 눈썹, 입이 통째로 다르다. 머리에 얹은 것과 한 쌍이라 그 이름을 그대로 쓴다. 여기 없으면 이따바오의 맹한 얼굴.
     기분이 바뀌면 눈과 입은 그 기분 것이 되지만 무늬와 눈썹, 덧그린 것은 남는다. 그래서 울어도 화내도 누구인지 안다
     at 무늬 자리 / P 무늬(바깥쪽이 +x) / w 무늬 폭의 반 / e 가만히 있을 때의 눈, es 그 크기, eo 무늬에서 비켜난 만큼 / ms 기분의 눈 크기 / m 입 / mm 기분의 입을 제 입으로 바꿀 것 / X 얼굴에 덧그리는 것 / Z 머리 밖으로 나오는 것
     up 한쪽 눈썹 드는 정도 / rk pk 기분 따라 무늬가 기울고 커지는 정도. 옆으로 넓은 무늬는 음수라야 화날 때 안쪽이 내려간다 / inv 흰자 위의 검은 눈 / nb 깜빡이지 않음 / nose 0이면 코 없음 */
  const rim = (s, yw, x) => (x - s * yw * YAW) / (1 - THIN * Math.abs(yw)); // 고개를 돌려도 화면에서 ±x인 자리
  const hatch = (p, x, y) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.line([[s * x + (i - 1) * 9 - 3, y + 7], [s * x + (i - 1) * 9 + 3, y - 6]], { w: 2.8, wob: .3 }); };
  const LOOK = {
    // 친구들
    bow: { at: [45, 1], w: 26, rk: -.35, e: 'coy', es: 1.2, eo: [1, 1], ms: 1.1, m: 'prim', P: p => { p.shape([[-20, 5], [-16, -12], [-2, -21], [13, -21], [33, -31, 1], [26, -8], [19, 9], [4, 20], [-12, 17]], { w: 0, fill: p.col, wob: .5 }); p.line([[22, -8], [42, -14]], { w: 4, wob: .3 }); p.line([[20, 4], [37, 2]], { w: 4, wob: .3 }); }, X: p => p.dot(35, 38, 3.2) }, // 새침
    towel: { at: [46, 4], w: 22, rk: .7, e: 'melt', es: 1.25, nb: 1, ms: 1.15, m: 'aah', P: p => p.dot(0, 0, 18, 24, null, -.9), X: p => hatch(p, 67, 38) }, // 노곤
    phones: { at: [46, -2], w: 34, rk: -.45, e: 'lid', es: 1.3, eo: [0, 1], ms: 1.2, m: 'dash', P: p => p.shape([[-26, -6, 1], [25, -10, 1], [26, 7], [14, 21], [-4, 24], [-20, 15]], { w: 0, fill: p.col, wob: .5 }) }, // 무심
    bucket: { at: [47, 3], w: 33, rk: -.22, pk: .3, up: 0, e: 'gloss', nb: 1, ms: 1.3, m: 'smirk', P: p => p.shape([[-34, -21, 1], [35, -24, 1], [38, 0], [27, 21], [-8, 26], [-29, 13]], { w: 0, fill: p.col, wob: .5 }), X: (p, t, yw) => { p.line([[-18, -9], [0, -12], [18, -9]], { w: 8, wob: .3 }); for (const s of [-1, 1]) { const x = rim(s, yw, 101); if (x > 80) p.line([[s * 76, -14], [s * x, -18]], { w: 6, wob: .3 }); } } }, // 선글라스
    flower: { at: [46, -2], w: 20, e: 'arc', es: 1.35, nb: 1, ms: 1.2, m: 'beam', P: p => p.dot(0, 0, 20, 20), X: p => { for (const s of [-1, 1]) for (const [x, y] of [[58, 34], [69, 30], [66, 42]]) p.dot(s * x, y, 2.5); } }, // 해맑
    shroom: { at: [70, 13], w: 15, e: 'derp', m: 'gawp', P: p => p.dot(0, 0, 15, 17) }, // 멍
    fish: { at: [51, -8], w: 25, rk: .3, pk: .3, inv: 1, e: 'bulge', nb: 1, ms: 1.6, nose: 0, m: 'lips', mm: { flat: 'lips', frown: 'lips', wavy: 'lips', o: 'lips', kiss: 'lips' }, P: p => { p.dot(0, 0, 25, 25); p.dot(0, 0, 19, 19, '#fff'); } }, // 뻐끔
    orange: { at: [46, 2], w: 25, rk: -.5, e: 'shut', es: 1.5, nb: 1, ms: 1.2, m: 'sour', P: p => p.dot(0, 0, 25, 17, null, .2), X: p => { for (const x of [-7, 0, 7]) p.line([[x, -34], [x * .7, -20 + Math.abs(x) * .4]], { w: 3, wob: .3 }); } }, // 셔
    // 로봇들
    hair: { w: 21, rk: .4, e: s => s < 0 ? 'ring' : 'line', es: 1.1, ms: 1.05, m: 'drool', P: (p, s, own) => s < 0 ? p.dot(0, -3, 21, 23) : own ? p.dot(2, 5, 21, 10, null, -.12) : p.dot(0, 2, 15, 14), X: p => { for (let i = 0; i < 3; i++) p.line([[58 + i * 10, 26], [64 + i * 10, 42]], { w: 2.8, wob: .3 }); } }, // 막 깸
    pencil: { at: [47, -2], w: 32, rk: -.12, pk: .25, up: 0, inv: 1, ms: 1.2, m: 'firm', P: p => { p.shape(blob(0, 0, 32, 27, { n: 5 }), { w: 0, fill: p.col, wob: .5 }); p.shape(blob(0, 0, 22, 17.5, { n: 4 }), { w: 0, wob: .4 }); p.line([[-16, -38], [14, -42]], { w: 6, wob: .3 }); }, X: p => p.line([[-18, -5], [18, -5]], { w: 7, wob: .2 }) }, // 뿔테
    cap: { at: [47, -1], w: 20, rk: .16, pk: .35, e: 'lid', es: 1.15, m: 'drool', P: p => p.shape([[-15, -13], [3, -20], [18, -9], [21, 13], [18, 38], [10, 58], [-1, 45], [-13, 17]], { w: 0, fill: p.col, wob: .5 }) }, // 다크서클
    feeler: { at: [48, -2], w: 31, rk: -.3, pk: .5, inv: 1, e: 'slit', ms: 1.3, m: 'wavy', P: p => { p.dot(0, 0, 31, 18, null, .05); p.dot(0, 0, 23, 10, '#fff', .05); }, Z: p => sweat(p, 84, -38, 1.25) }, // 곁눈질
    rice: { at: [38, -10], m: 'chew', P: p => p.dot(0, 0, 13, 15.5), Z: (p, t, yw) => { for (const s of [-1, 1]) { const k = Math.sin(t * 7 + s) * 2, q = (x, y, z) => [s * rim(s, yw, x), y, z]; p.flap([q(99, -16), q(115 + k, 4), q(123 + k, 31), q(113 + k, 57), q(90, 73.5 + k), q(64, 78.5), q(36, 78)], { w: 4, wob: .4 }); p.line([[s * 40, 32], [s * 31, 44], [s * 36, 59]], { w: 3.4, wob: .3 }); } p.shape(blob(17, 40, 5.6, 3.8, { n: 2, m: 8 }), { w: 2.6, wob: .1 }); } }, // 볼 빵빵
    sprout: { at: [47, 1], w: 25, rk: .6, pk: .3, e: 'shine', ms: 1.6, m: 'dot', P: p => p.dot(0, 0, 25, 29), X: p => hatch(p, 70, 42) }, // 초롱초롱
    grad: { at: [45, -1], w: 27, rk: -.25, pk: .5, inv: 1, e: 'iris', m: 'suave', nose: 0, P: p => { p.shape([[-25, 4, 1], [-10, -11], [10, -14], [31, -9, 1], [18, 9], [-4, 13]], { w: 0, fill: p.col, wob: .4 }); p.shape([[-16, 3], [-5, -5], [10, -8], [22, -5], [11, 5], [-5, 8]], { w: 0, wob: .3 }); p.shape([[-28, -24], [-3, -38], [25, -32, 1], [-2, -28], [-26, -15]], { fill: p.col, w: 2, wob: .4 }); }, X: (p, t, yw) => { p.line([[-3, 8], [5, 34], [-4, 39]], { w: 3.4, wob: .4 }); const q = 11 + Math.sin(t * 3) * 2.5, S = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? q * .32 : q; S.push([(yw > .5 ? -72 : 80) + Math.cos(a) * r, 26 + Math.sin(a) * r * 1.25, 1]); } p.shape(S, { fill: p.col, w: 0, wob: .1 }); } }, // 잘생김
  };

  function face(p, f, o = {}) {
    const F = FACE[f] || FACE.idle, L = LOOK[o.look], A = L || {}, c = p.c, t = o.t || 0, yw = o.yaw || 0, y0 = HEAD[1], [ax, ay] = A.at || [45, 4], [ex, ey] = A.eo || [0, 0], up = F.up || 0, own = !F.e || !!(F.own && A.e);
    const ps = 1 + ((F.ps || 1) - 1) * (A.pk ?? 1), rk = A.rk ?? 1, pr = F.pr ?? .62, lean = rk < 0 ? (pr < 0 ? pr * 1.7 : Math.max(0, pr - .62)) * rk : (pr - .62) * rk, lift = s => (s > 0 ? -up : up * .35) * (A.up ?? 1), X = s => L ? s * Math.min(ax, rim(s, yw, 101) - (A.w || 15) * ps) : s * ax; // 고개를 돌리면 먼 쪽 무늬가 머리 밖으로 나가지 않게
    const into = clip => { c.save(); if (clip) { p.go(HC, true); c.clip(); } c.translate(yw * YAW, 0); c.scale(1 - THIN * Math.abs(yw), 1); }, near = () => { c.translate(F.gx || 0, y0 + 20 + (F.gy || 0)); c.rotate(F.r || 0); c.scale(F.z || 1, F.z || 1); c.translate(0, -20); };
    into(L && yw); near(); // 여기부터 머리 가운데가 (0,0)
    if (F.tears === 2) for (const s of [-1, 1]) { const q = (t * 1.4 + (s > 0 ? .4 : 0)) % 1; c.save(); c.translate(X(s) - 45 * s, 0); p.flap([[s * 38, 14], [s * 36, 38], [s * 40, 68]], { w: 3, fill: null }); p.flap([[s * 58, 14], [s * 62, 36], [s * 63, 58]], { w: 3, fill: null }); p.line([[s * 49, 26 + q * 22], [s * 50, 36 + q * 22]], { w: 2.8, wob: .2 }); c.restore(); }
    for (const s of [-1, 1]) { if (!L) { p.dot(45 * s, 4 + lift(s), 14 * ps, 19.5 * ps, null, -s * pr); continue; } c.save(); c.translate(X(s), ay + lift(s)); c.rotate(-s * lean); c.scale(s * ps, ps); A.P(p, s, own); c.restore(); }
    if (A.X) A.X(p, t, yw);
    for (const s of [-1, 1]) {
      const sty = o.blink && !(own && A.nb) ? 'line' : !own ? F.e : typeof A.e === 'function' ? A.e(s) : A.e, deep = sty && sty !== 'line' && sty !== 'big' ? 3.5 : 0, k = own ? A.es || 1 : A.ms || 1;
      if (!L) { eye(p, sty, 43 * s + s * deep * .5, (s < 0 ? -2 : -4) + deep + lift(s), s, t); continue; }
      c.save(); c.translate(X(s) + ex * s, ay + ey + lift(s)); c.scale(k, k); eye(p, sty, 0, 0, s, t, A.inv); c.restore();
    }
    if (F.tears === 1) for (const s of [-1, 1]) sweat(p, X(s) + s * 17, 33 + (t * 14 + (s > 0 ? 6 : 0)) % 12, 1.1);
    if (A.nose !== 0) p.dot(-3, 44, 5.8, 4.2); mouth(p, F.m ? A.mm?.[F.m] ?? F.m : A.m, -3, 54, t); c.restore();
    into(); if (A.Z) { c.save(); c.translate(0, y0); A.Z(p, t, yw); c.restore(); }
    if (F.sweat) for (let i = 0; i < F.sweat; i++) { const q = (t * 1.1 + i * .5) % 1; sweat(p, (i % 2 ? -1 : 1) * (100 + i * 3), y0 - 46 + i * 12 + q * 12, 1.5); }
    c.restore();
  }

  /* ---- 팔 ---- 검은 고무팔. 앞사람 등까지 닿는다 */
  function hand(p, x, y, a = -Math.PI / 2, s = 1, edge = '#fff') {
    const c = p.c, col = p.col || p.ink || K; c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.scale(s, s); c.lineJoin = c.lineCap = 'round';
    c.beginPath(); c.ellipse(0, -8, 16, 17, 0, 0, TAU);
    if (edge) { c.strokeStyle = edge; c.lineWidth = 6; c.stroke(); } c.fillStyle = col; c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2.6; for (const q of [-5.2, 5.2]) { c.beginPath(); c.moveTo(q, -21); c.lineTo(q * .96, -14); c.stroke(); } c.restore();
  }
  // w0: 어깨 쪽 굵기. 멀리 뻗을수록 굵어진다
  function noodle(p, x0, y0, x1, y1, { bend = 0, w = 22, w0 = w, hs = 1, via, edge = '#fff' } = {}) {
    const c = p.c, col = p.col || p.ink || K, s = (p.s ?? p.seed + p.boil * 2.3), mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend, pts = curve(via ? [[x0, y0], ...via, [x1, y1]] : [[x0, y0], [mx, my], [x1, y1]], false, 8);
    const P = pts.map((q, i) => [q[0] + noise(i * .35, s) * 1.3, q[1] + noise(i * .35, s + 9) * 1.3]), n = P.length - 1, q = pts[Math.max(0, n - 2)], a = Math.atan2(y1 - q[1], x1 - q[0]);
    const trace = (color, g) => { c.strokeStyle = color; if (w0 === w) { c.beginPath(); P.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.lineWidth = w + g; c.stroke(); } else for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(...P[i]); c.lineTo(...P[i + 1]); c.lineWidth = lerp(w0, w, i / n) + g; c.stroke(); } };
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; trace(edge, 6.5); hand(p, x1, y1, a, hs, edge); trace(col, 0); c.restore();
  }

  // 안내용 앞발: 짧은 팔까지
  const paw = (p, x, y, a, s = 1) => noodle(p, x - Math.cos(a) * 46 * s, y - Math.sin(a) * 46 * s, x, y, { w: 21 * s, hs: s, bend: .04 });

  /* ---- 한 마리 그리기 ----
     o: view front|back|side, dir(side에서 몸이 보는 쪽 1|-1), yaw(side에서 고개가 보는 쪽), halo(노란 테두리 굵기),
        face, mark(강제), pop, t, boil, lw, seed, ink, blink, tilt(고개 기울기 -1~1), lay(0~1 드러눕기),
        on(몸 위 스티커), onH(고개를 따라 도는 스티커), tag(이름표), acc boss|shop,
        wild(극단적인 그림체: wild.js, wreck.js, parody.js의 이름), mute(그 그림체가 쓰는 글씨를 뺀다), full(뒤 그림 bg는 부른 쪽에서 깔았으니 액자에 넣지 않는다. wide는 화면 폭의 반, low는 화면 아래 끝), name(그림 속 자막에 쓸 이름), foe(그 상대), rank(몇 등), pick(제목이 여러 개인 그림에서 몇 번째), rough(망가진 정도 0~1), wear(머리에 얹은 것: PROP의 이름), prop(그 위에 하나 더. '나' 깃발이 여기 온다),
        armL/armR: [x, y, 휨, 뒤로 보내기, 손 크기] 또는 'none'(앞발 안 그림), holdL/holdR(그 손에 든 것), under(든 것을 앞발 밑에) */
  // 극단적인 그림체(wild.js)로 얼굴을 그린다. 고개를 돌리면 머리 윤곽에서 잘린다
  function wild(p, X, t, yw, f) {
    const c = p.c, col = p.col; if (X.col) p.col = X.col; c.save(); p.go(HC, true); c.clip(); c.translate(0, HEAD[1]);
    c.translate(yw * YAW, 0); c.scale(1 - THIN * Math.abs(yw), 1); X.face(p, { t, f, yw });
    c.restore(); p.col = col;
  }

  function draw(c, o = {}) {
    const p = new Crayon(c, { seed: 3 + (o.seed || 0), boil: o.boil || 0, lw: o.lw || 1, ink: o.ink || K, rough: o.wild && o.view !== 'back' ? 0 : o.rough }), t = o.t || 0, f = o.face || 'idle', back = o.view === 'back', side = o.view === 'side', d = o.dir || 1, yw = side ? o.yaw ?? d : 0, F = FACE[f] || FACE.idle, lay = clamp(o.lay || 0), X = !back && Bao.WILD?.[o.wild], BD = side ? d > 0 ? SB : mv(SB, 0, 0, -1) : BB;
    c.save(); if (lay) { c.translate(-150 * lay, -104 * lay); c.rotate(Math.PI / 2 * lay); }
    const reach = (s, q, hold) => { const w = q[4] ? 28 : 24; p.k = s < 0 ? 300 : 340; if (o.under) hold?.(c, p); noodle(p, 60 * s, -108, q[0], q[1], { bend: s * (q[2] ?? .2), w, hs: q[4] || 1.15 }); p.dot(60 * s, -108, w * .5 + 5); if (!o.under) hold?.(c, p); }, arms = late => { if (Array.isArray(o.armL) && !!o.armL[3] !== late) reach(-1, o.armL, o.holdL); if (Array.isArray(o.armR) && !!o.armR[3] !== late) reach(1, o.armR, o.holdR); };
    const turn = (fn, lean = (o.tilt || 0) + (side ? 0 : X?.tilt || 0)) => { if (!lean) return fn(); c.save(); c.translate(...PIVOT); c.rotate(lean * .2); c.translate(-PIVOT[0], -PIVOT[1]); fn(); c.restore(); }, ears = (g = 0, col, yw_ = yw) => { for (const s of [-1, 1]) p.dot(EAR[0] * s - yw_ * 12, EAR[1], EAR[2] * (s * yw_ > 0 ? 1 - .08 * Math.abs(yw_) : 1) + g, EAR[3] + g, col); };
    if (o.halo || X?.glow) { const g = o.halo || X.glow, ring = o.halo ? HI : '#fff', H = { w: W + g * 2 / p.lw, color: ring, fill: ring }; if (!o.head) { for (const [x, y, a, b] of back ? [[-54, -11, 29, 16], [54, -11, 29, 16]] : side ? [[-80 * d, -32, 14, 13], [46 * d, -12, 27, 15], [2 * d, -11, 32, 17]] : [[-44, -18, 28, 20], [44, -18, 28, 20]]) p.dot(x, y, a + g, b + g, ring); p.k = 0; p.shape(BD, H); } turn(() => { ears(g, ring, X?.head ? 0 : yw); /* 머리를 따로 그리는 그림체는 귀가 고개를 따라 밀리지 않는다 */ p.k = 21.3; p.shape(HB, H); }); }
    const hung = X?.frame && !side && !o.full && !o.head && !lay, info = { t, f, side, full: !!o.full, mute: o.mute, name: o.name, foe: o.foe, rank: o.rank, n: o.pick || 0, prop: o.wear || o.prop, wide: hung ? 122 : side ? Math.min(104, o.wide || 104) : o.wide || 150, low: side ? 200 : o.low || 200 }; if (hung) { c.save(); c.translate(0, HEAD[1]); Bao.mount(p, X, t, o.boil || 0); c.restore(); }
    if (!o.head) if (X?.body && !side) { p.k = 0; X.body(p, o.mute, info); } else {
    if (back) for (const s of [-1, 1]) p.dot(54 * s, -11, 29, 16);
    if (side) { p.k = 180; p.shape(blob(-80 * d, -32, 14, 13, { n: 2, m: 12 })); p.dot(46 * d, -12, 27, 15); }
    p.k = 0; p.shape(BD, { inside: back ? () => p.dot(0, -142, 108, 62) : side ? () => p.dot(4 * d, -146, 108, 62) : null });
    if (back) p.shape(blob(0, -20, 14, 12, { n: 2, m: 12 })); // 꼬리
    else if (side) { p.dot(2 * d, -11, 32, 17); if (o.armR === undefined) p.shape(mv(ARM, 22 * d, -92, d), { fill: p.col, w: 3 }); }
    else {
      for (const [s, a] of [[-1, o.armL], [1, o.armR]]) if (a === undefined) p.shape(mv(REST, 55 * s, -100, s), { fill: p.col, w: 3 });
      if (o.acc === 'boss') tie(p); if (o.acc === 'shop') apron(p);
      for (const s of [-1, 1]) { p.dot(44 * s, -18, 28, 20); p.dot(44 * s, -15, 10, 7.6, '#fff'); }
    }
    if (side) X?.flank?.(p, d, BD); arms(false); }
    turn(() => { p.k = 40; if (!lay) mark(p, o.mark || F.k || 'none', t, o.pop ?? 1, (o.wear && o.prop ? -20 * d : NUDGE[o.wear || o.prop] ?? (o.prop ? 14 : 0)) - (o.wear || o.prop ? yw * 12 : 0), (o.prop && TALL[o.wear]) ?? LIFT[o.wear || o.prop]); if (X?.head) { p.k = 21.3; c.save(); c.translate(0, HEAD[1]); X.head(p, { t, f, yw, side, hung }); c.restore(); } else { ears(); p.k = 21.3; p.shape(HB, { gap: [[.4, .02]] }); } if (!back) { p.k = 140; if (X) wild(p, X, t, yw, f); else face(p, f, { t, blink: o.blink, look: o.look ?? (o.wear || o.prop), yaw: yw }); if (o.acc === 'boss') boss(p); if (o.acc === 'shop') hat(p); } const rough = p.m; p.m = Math.min(p.m, .3); /* 그림이 망가져도 머리에 얹은 것은 알아보게 */ for (const k of X?.own ? [] : [o.wear, o.prop]) if (PROP[k]) { const m = k === o.wear && o.prop && d < 0 ? -1 : 1; p.k = 420; c.save(); c.translate(-yw * 12, 0); c.scale(m, 1); PROP[k](p, t, d, yw * m); c.restore(); } p.m = rough; }); // 깃발이 왼쪽에 꽂히면 얹은 것은 오른쪽 귀로
    o.on && o.on(c, p); if (o.onH) turn(() => o.onH(c, p));
    if (X?.over) turn(() => { p.k = 520; c.save(); c.translate(0, HEAD[1]); if (hung) { c.beginPath(); c.rect(-122, -108, 244, 308); c.clip(); } const q = side && X.joke && !X.whole ? info.wide / 104 : 0; if (q) { c.translate(0, 152 * (1 - q)); c.scale(q, q); } /* 옆모습이 화면 끝에 걸리면 글자를 그만큼 줄인다. 통째로 줄였으니 안에서는 다 보이는 폭으로 그린다 */ X.over(p, { ...info, wide: q ? 104 : info.wide, turn: () => { c.translate(yw * YAW, 0); c.scale(1 - THIN * Math.abs(yw), 1); } }); c.restore(); }, o.tilt || 0);
    arms(true);
    if (o.tag) { // 옆구리 이름표
      const n = [...o.tag].length, w = Math.min(84, 18 + n * 15), z = Math.min(19, (w - 12) / n * 1.250); p.k = 220; c.save(); c.translate(-56, -36); c.rotate(-.09 + Math.sin(t * 2) * .03);
      p.shape([[2, -13, 1], [-w, -14, 1], [-w - 1, 14, 1], [2, 13, 1]], { w: 3.2, wob: .4 }); p.text(o.tag, -w / 2, 1, z); c.restore();
    }
    c.restore(); if (lay > .9) { p.k = 260; c.save(); c.translate(46, -214 - TOP); mark(p, o.mark || F.k || 'none', t); c.restore(); } return p;
  }

  /* ---- 머리에 얹은 것 ---- 같은 반 바오들은 전부 똑같은 판다라서, 앞에서 보나 뒤에서 보나 이걸로 알아본다.
     왼쪽 귀 옆에만 둔다: 가운데 위는 '!'와 '…' 자리다. 색은 쓰지 않는다 */
  const at = (p, x, y, r, fn) => { const c = p.c; c.save(); c.translate(x, y); c.rotate(r); fn(); c.restore(); };
  const PROP = {
    hair: p => p.shape([[-44, -257, 1], [-72, -286, 1], [-47, -280, 1], [-66, -312, 1], [-40, -294, 1], [-36, -326, 1], [-22, -297, 1], [-6, -320, 1], [-9, -291, 1], [12, -298, 1], [2, -267, 1], [-20, -266]], { fill: p.col, w: 3.4, wob: .5 }), // 까치집
    pencil: p => at(p, -74, -262, -.5, () => { p.shape([[-36, -7, 1], [24, -7, 1], [24, 7, 1], [-36, 7, 1]], { w: 3.4, wob: .3 }); p.shape([[24, -7, 1], [43, 0, 1], [24, 7, 1]], { w: 3.4, wob: .2 }); p.dot(38, 0, 5, 2.8); p.shape([[-47, -6], [-36, -7, 1], [-36, 7, 1], [-47, 6]], { w: 3.4, wob: .2, fill: p.col }); }), // 귀에 꽂은 연필
    cap: (p, t) => { p.shape([[12, -272, 1], [2, -300], [-30, -320], [-78, -318], [-114, -292], [-124, -262 + Math.sin(t * 1.6) * 2, 1], [-104, -272], [-86, -272], [-76, -256, 1]], { w: 3.8, wob: .6 }); for (const [x, y] of [[-22, -298], [-50, -304], [-44, -282], [-80, -298], [-12, -284]]) p.dot(x, y, 3.6); p.shape([[-84, -256, 1], [14, -285, 1], [19, -268, 1], [-78, -238, 1]], { w: 3.8, wob: .5 }); p.shape(blob(-126, -254 + Math.sin(t * 1.6) * 3, 13, 13, { n: 2, m: 10 }), { w: 3.6, wob: .4 }); }, // 수면 모자
    feeler: (p, t) => { for (const s of [-1, 1]) { const q = Math.sin(t * 3.1 + s) * 3; p.line([[s * 30, -266], [s * 33, -298], [s * 54 + q, -318]], { w: 4.4, wob: .4 }); p.dot(s * 57 + q, -320, 8.5); } }, // 눈치 안테나
    rice: p => at(p, -50, -289, -.2, () => { p.shape([[0, -36], [12, -28], [37, 13], [30, 25], [-30, 25], [-37, 13], [-12, -28]], { w: 3.8, wob: .5 }); p.shape([[-13, 3, 1], [13, 3, 1], [13, 25, 1], [-13, 25, 1]], { fill: p.col, w: 3, wob: .3 }); }), // 삼각김밥
    sprout: (p, t) => at(p, -40, -268, Math.sin(t * 1.7) * .05 - .06, () => { p.line([[0, 4], [2, -14], [0, -28]], { w: 4.6, wob: .3 }); p.shape([[0, -27, 1], [-14, -48], [-38, -52], [-46, -44, 1], [-34, -27], [-16, -21]], { w: 3.8, wob: .4 }); p.shape([[0, -27, 1], [10, -50], [32, -58], [42, -52, 1], [34, -32], [16, -22]], { w: 3.8, wob: .4 }); }), // 새싹
    grad: (p, t) => at(p, -34, -290, -.16, () => { p.shape([[-28, 0, 1], [28, 0, 1], [27, 24], [0, 29], [-27, 24]], { fill: p.col, w: 3, wob: .3 }); const b = [[0, -21, 1], [56, -2, 1], [0, 17, 1], [-56, -2, 1]], q = Math.sin(t * 2.3) * 2; p.shape(b, { w: 8, wob: .4, color: '#fff' }); p.k -= 7.1; p.shape(b, { fill: p.col, w: 3, wob: .4 }); p.line([[0, -2], [38, 5], [44 + q, 30]], { w: 6.4, wob: .2, color: '#fff' }); p.k -= 7.1; p.line([[0, -2], [38, 5], [44 + q, 30]], { w: 3, wob: .2 }); p.dot(44 + q, 34, 4.6, 7); }), // 학사모
    // 여기부터는 진짜 친구들 것. 로봇 것과도, 서로도 윤곽부터 다르게
    bow: (p, t) => at(p, -62, -274, -.3 + Math.sin(t * 1.9) * .03, () => { for (const s of [-1, 1]) { p.shape([[0, -5, 1], [22 * s, -30], [54 * s, -38], [66 * s, -8], [57 * s, 24], [24 * s, 20], [0, 7, 1]], { w: 3.8, wob: .5 }); p.line([[17 * s, -4], [38 * s, -9]], { w: 3, wob: .3 }); p.line([[17 * s, 5], [33 * s, 9]], { w: 3, wob: .3 }); } p.dot(0, 1, 12, 14); }), // 리본
    towel: p => { p.shape([[-92, -244, 1], [-70, -264], [-34, -283], [0, -287], [34, -283], [70, -264], [92, -244, 1], [84, -228, 1], [52, -240], [0, -252], [-52, -240], [-84, -228, 1]], { w: 3.8, wob: .5 }); p.line([[-66, -250], [-30, -266], [0, -269], [30, -266], [66, -250]], { w: 2.6, wob: .3 }); for (const s of [-1, 1]) at(p, 86 * s, -254, 0, () => { p.shape(blob(0, 0, 37, 34, { n: 2, m: 16 }), { w: 3.8, wob: .5 }); const q = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU * 1.6 + 1.2, k = 25 * (1 - i / 17.5); q.push([Math.cos(a) * k * s, Math.sin(a) * k * .92]); } p.line(q, { w: 3.2, wob: .3 }); }); }, // 찜질방 양머리
    phones: (p, t, d, yw) => { const far = k => k > 0 ? 8 * k : 9 * k, X = s => s * (107 + far(s * yw)), l = X(-1), e = X(1), b = [[l + 3, -208], [l + 8, -246], [-74, -286], [-32, -299], [0, -301], [32, -299], [74, -286], [e - 8, -246], [e - 3, -208]]; p.line(b, { w: 17, wob: .4 }); p.k -= 7.1; p.line(b, { w: 8, wob: .4, color: '#fff' }); for (const s of [-1, 1]) { const k = s * yw, x = X(s), q = blob(x, -193, 19 * (k > 0 ? 1 - .4 * k : 1), 36, { n: 2.8, m: 16 }); p.shape(q, { w: 8, wob: .3, color: '#fff' }); p.k -= 7.1; p.shape(q, { fill: p.col, w: 3, wob: .3 }); p.line([[x + 5 * s, -212], [x + 7 * s, -194], [x + 5 * s, -176]], { w: 4, wob: .2, color: '#fff' }); } }, // 헤드폰. 고개를 돌리면 먼 쪽이 뒤로 숨는다
    bucket: p => at(p, -36, -262, -.2, () => { const crown = [[-49, 2, 1], [-48, -26], [-40, -47], [-18, -56], [18, -56], [40, -47], [48, -26], [49, 2, 1]], brim = [[-49, -7, 1], [0, 1], [49, -7, 1], [64, 10], [73, 28], [58, 34], [0, 39], [-58, 34], [-73, 28], [-64, 10]]; for (const q of [crown, brim]) { p.shape(q, { w: 10, wob: .4, color: '#fff' }); p.k -= 7.1; p.shape(q, { fill: p.col, w: 3, wob: .4 }); } p.line([[-49, -6], [0, 2], [49, -6]], { w: 3.4, wob: .2, color: '#fff' }); for (const [y, x] of [[13, 58], [23, 62]]) p.line([[-x, y - 1], [0, y + 6], [x, y - 1]], { w: 2, wob: .2, color: '#fff' }); }), // 벙거지
    flower: (p, t) => at(p, -68, -270, Math.sin(t * 1.5) * .07, () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - .3; p.shape(blob(Math.cos(a) * 28, Math.sin(a) * 28, 18, 18, { n: 2, m: 12 }), { w: 3.6, wob: .4 }); } p.dot(0, 0, 15, 15); }), // 꽃
    shroom: (p, t) => at(p, -52, -268, Math.sin(t * 1.4) * .04 - .1, () => { p.shape([[-14, 6], [-11, -20], [-13, -34, 1], [13, -34, 1], [11, -20], [15, 6]], { w: 3.6, wob: .4 }); const q = [[-46, -30], [-44, -54], [-26, -74], [0, -80], [26, -74], [44, -54], [46, -30], [24, -24], [0, -22], [-24, -24]]; p.shape(q, { w: 9, wob: .4, color: '#fff' }); p.k -= 7.1; p.shape(q, { fill: p.col, w: 3, wob: .4 }); for (const [x, y, k] of [[-24, -48, 8], [2, -62, 7], [25, -46, 8.5], [1, -38, 5.5]]) p.dot(x, y, k, k * .9, '#fff'); }), // 버섯
    fish: p => at(p, -50, -293, -.12, () => { p.shape([[-58, 2], [-40, -25], [-6, -31], [26, -18], [40, -7], [64, -27, 1], [59, 0], [66, 24, 1], [40, 8], [24, 19], [-8, 28], [-42, 23]], { w: 3.8, wob: .5 }); p.dot(-37, -7, 4.8, 5.6); p.line([[-21, -21], [-14, 0], [-22, 19]], { w: 3, wob: .2 }); for (const [x, y] of [[-6, -15], [10, -10], [-6, 0], [11, 5], [-5, 14]]) p.line([[x - 4, y - 6], [x + 4, y - 3], [x + 4, y + 3], [x - 4, y + 6]], { w: 2.6, wob: .15 }); p.line([[-55, 9], [-46, 7]], { w: 2.8, wob: .1 }); }), // 붕어빵
    orange: (p, t) => at(p, -50, -297, Math.sin(t * 1.3) * .04, () => { p.shape(blob(0, 0, 38, 31, { n: 2.1, m: 18 }), { w: 3.8, wob: .5 }); p.shape([[1, -27, 1], [12, -47], [38, -55, 1], [32, -34], [16, -25]], { fill: p.col, w: 3, wob: .3 }); for (const [x, y] of [[-17, 4], [-5, 14], [12, 9], [21, -4]]) p.dot(x, y, 2.6); }), // 귤
    me: (p, t, d) => at(p, 36 * d, -268, d * .1 + Math.sin(t * 2.2) * .04, () => { const w = Math.sin(t * 4) * 2; p.line([[0, 6], [0, -30], [d, -66]], { w: 5, wob: .3 }); p.shape([[d, -68, 1], [30 * d, -66 + w], [62 * d, -70, 1], [60 * d, -34], [63 * d, -22, 1], [30 * d, -20 - w], [d, -24, 1]], { fill: HI, wob: .4 }); p.text('나', 31 * d, -43, 40); }), // '나' 깃발. 늘 앞쪽에 꽂는다: 고개는 반대쪽으로 돌아가니까
  };
  const NUDGE = { hair: 34, pencil: 0, cap: 40, feeler: 0, grad: 46, me: -26, bow: 36, towel: 0, phones: 0, bucket: 54, flower: 14, shroom: 24, fish: 44, orange: 24 }, LIFT = { towel: 12, phones: 32 }, TALL = { bow: 48, towel: 16, phones: 34, bucket: 54, flower: 44, shroom: 76, fish: 50, orange: 76, hair: 12, cap: 40, feeler: 30, rice: 46, sprout: 40, grad: 40 }; // 소품이 넓으면 기분 표시가 옆으로, 가운데를 덮으면 위로 비킨다. TALL은 얹은 것의 키. 깃발까지 꽂은 나(옆이 막힘)와 말풍선은 이만큼 위로 올라간다
  const HATS = ['bow', 'towel', 'phones', 'bucket', 'flower', 'shroom', 'fish', 'orange'];
  const PROPS = { 지각바오: 'hair', 반장바오: 'pencil', 졸린바오: 'cap', 눈치바오: 'feeler', 급식바오: 'rice', 전학바오: 'sprout', 엄친바오: 'grad' }, propOf = name => PROPS[name], propFor = q => q ? q.hat || (q.kind === 'bot' ? PROPS[q.name] : undefined) : undefined, tallFor = q => TALL[propFor(q)] || 0; // 친구는 나눠 받은 것(hat), 로봇은 이름에 딸린 것. 친구가 '급식바오'라고 이름 지어도 삼각김밥은 로봇에게만

  /* ---- 어른 바오들 ---- */
  const tie = p => { p.shape([[-7, -106], [7, -106], [12, -58], [0, -44, 1], [-12, -58]], { fill: p.col, w: 3 }); };
  function boss(p) { // 교장바오: 안경, 팔자수염, 세 가닥
    for (const s of [-1, 1]) p.shape(blob(45 * s, HEAD[1] + 2, 27, 25, { n: 2.2, m: 16 }), { fill: null, w: 3.8, wob: .5 }); p.line([[-18, -196], [0, -200], [18, -196]], { w: 3.8 });
    p.shape([[-3, -146, 1], [-24, -149], [-42, -134], [-22, -132], [-3, -137, 1], [16, -132], [36, -134], [18, -149]], { w: 3.4, wob: .4 });
    for (const q of [-1, 0, 1]) p.line([[q * 9, -271], [q * 12, -283], [q * 20, -292 + Math.abs(q) * 4]], { w: 3.4, wob: .5 });
  }
  function apron(p) { p.shape([[-46, -112, 1], [46, -112, 1], [60, -24, 1], [-60, -24, 1]], { w: 3.4, wob: .5 }); p.text('사장바오', 0, -82, 20); p.shape([[-27, -62, 1], [27, -62, 1], [23, -34], [-23, -34]], { w: 3, wob: .4 }); p.line([[12, -68], [15, -46]], { w: 5 }); }
  function hat(p) { // 사장바오: 종이 접어 만든 모자
    p.shape([[-52, -262, 1], [2, -322, 1], [54, -260, 1]], { w: 3.8, wob: .5 }); p.shape([[-66, -268, 1], [68, -266, 1], [58, -240, 1], [-57, -241, 1]], { w: 3.8, wob: .5 }); p.line([[2, -318], [2, -270]], { w: 3 });
  }

  // 얼굴 아이콘. size가 머리 폭쯤 된다
  function icon(c, size, o = {}) { const k = size / 226; c.save(); c.scale(k, k); c.translate(0, 190); c.beginPath(); c.rect(-130, -364, 260, 250); c.clip(); draw(c, { lw: 1.6, ...o, head: 1, armL: 'none', armR: 'none' }); c.restore(); }

  // 점이 몸 위에 있나? 'head' | 'back' | null. 귀에 붙여도 뒤통수로 쳐준다
  function hit(x, y, m = 1) {
    const q = ([cx, cy, rx, ry], n) => Math.pow(Math.abs(x - cx) / (rx * m), n) + Math.pow(Math.abs(y - cy) / (ry * m), n) < 1;
    return q(HEAD, 2.4) || Math.hypot(Math.abs(x) - EAR[0], y - EAR[1]) < 23 * m ? 'head' : q(TORSO, 2.3) ? 'back' : null;
  }
  // 고개가 기운 만큼 점을 돌린다: 화면에서 짚은 곳 → 똑바로 선 머리에서의 자리
  function untilt(x, y, k) { const a = -k * .2, X = x - PIVOT[0], Y = y - PIVOT[1]; return [PIVOT[0] + X * Math.cos(a) - Y * Math.sin(a), PIVOT[1] + X * Math.sin(a) + Y * Math.cos(a)]; }
  // 몸 밖에 있는 스티커를 몸 위로 데려온다
  function snap(x, y) { for (let i = 0; i < 40 && !hit(x, y, .86); i++) { const cy = y < -128 ? HEAD[1] : TORSO[1]; x *= .94; y += (cy - y) * .06; } return [Math.round(x), Math.round(y)]; }

  // 앞모습 꾸미기 자리: 이마, 배, 볼, 귀. 눈은 가리지 않는다
  const SPOTS = [[0, -248], [2, -62], [-84, -150], [84, -152], [-68, -264], [68, -262]];

  window.Bao = { SPOTS, HATS, LOOK, propOf, propFor, tallFor, draw, icon, face, mark, noodle, hand, paw, hit, untilt, yawX, unyawX, snap, sweat, FACE, HEAD, TORSO, PIVOT, TOP, Crayon, rough: v => { ROUGH = v; Ink.mess(v); }, wildKit: { blob, HB, BB, torso, facing: (c, yw) => { c.translate(yw * YAW, 0); c.scale(1 - THIN * Math.abs(yw), 1); } } };
})();
