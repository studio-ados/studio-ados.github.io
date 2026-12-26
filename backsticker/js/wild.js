/* 극단적인 그림체 ------------------------------------------------------
   평소에는 끝까지 맹하다가 결정적인 순간에만 그림체가 통째로 바뀐다. 자주 나오면 안 웃기다.
   좌표계는 머리 가운데가 (0,0): 머리는 가로 ±104, 세로 ±78, 바닥은 y 196.
   먹색과 흰색뿐이고 핏발, 콧구멍, 털은 그리지 않는다(징그러워진다).
     bg   화면 뒤에 까는 것. (x, y)는 얼굴이 있을 자리, r은 얼굴 반지름
     face 얼굴 / head, body 머리와 몸까지 새로 그릴 때 / over 머리 밖으로 넘치는 것 / glow 까만 바탕에서 몸에 두를 흰 테두리
------------------------------------------------------------------------ */
(function () {
  const { hash, noise, lerp, clamp, TAU, curve, INK } = Ink, WHITE = '#fff', CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, tick = t => CALM || Math.floor(t * 18) % 2 ? 1 : -1;

  /* ---- 붓 ---- */
  const at = (a, u) => { const f = clamp(u) * (a.length - 1), i = Math.min(a.length - 2, Math.floor(f)), k = f - i; return [lerp(a[i][0], a[i + 1][0], k), lerp(a[i][1], a[i + 1][1], k)]; };
  // 굵기가 변하는 붓자국. W는 처음부터 끝까지의 굵기 목록
  function brush(p, q, W, col, wob = .8) {
    const a = p.pts(q, false, wob), n = a.length, c = p.c, L = [], R = [];
    for (let i = 0; i < n; i++) { const b = a[Math.max(0, i - 1)], d = a[Math.min(n - 1, i + 1)], m = Math.hypot(d[0] - b[0], d[1] - b[1]) || 1, u = i / (n - 1) * (W.length - 1), j = Math.min(W.length - 2, Math.floor(u)), h = lerp(W[j], W[j + 1], u - j) / 2, x = -(d[1] - b[1]) / m * h, y = (d[0] - b[0]) / m * h; L.push([a[i][0] + x, a[i][1] + y]); R.push([a[i][0] - x, a[i][1] - y]); }
    c.fillStyle = col || p.col; c.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill();
  }
  // 빗금: A에서 B 쪽으로 그은 끝이 뾰족한 선 n개. lo는 제일 짧은 것의 길이
  function flick(p, A, B, n, { w = 3, lo = .5, jig = .8, col, seed = 1 } = {}) {
    const a = curve(A, false, 4), b = curve(B, false, 4), c = p.c, s = seed * 17.3, z = (p.k += 7.1) + p.s; c.fillStyle = col || p.col; c.beginPath();
    for (let i = 0; i < n; i++) { const u = (i + .5 + (hash(s + i * 3.1) - .5) * jig) / n, [x0, y0] = at(a, u), [X, Y] = at(b, u), k = lerp(lo, 1, hash(s + i * 5.7)), x1 = lerp(x0, X, k) + noise(i, z) * 1.2, y1 = lerp(y0, Y, k) + noise(i, z + 9) * 1.2, m = Math.hypot(x1 - x0, y1 - y0) || 1, h = w * (.6 + hash(s + i * 7.9) * .7) / 2, nx = -(y1 - y0) / m * h, ny = (x1 - x0) / m * h; c.moveTo(x0 + nx, y0 + ny); c.lineTo(x1, y1); c.lineTo(x0 - nx, y0 - ny); c.closePath(); }
    c.fill();
  }
  // 연필 빗금: 모양 안을 한 방향으로 나란히 칠한다. 양 끝이 가늘다
  function hatch(p, area, { ang = -1.05, gap = 4.4, w = 1.7, col, lo = .55, seed = 1 } = {}) {
    const c = p.c, q = curve(area, true, 5), X = q.map(a => a[0]), Y = q.map(a => a[1]), x = (Math.min(...X) + Math.max(...X)) / 2, y = (Math.min(...Y) + Math.max(...Y)) / 2, R = Math.hypot(Math.max(...X) - x, Math.max(...Y) - y), C = Math.cos(ang), S = Math.sin(ang), z = (p.k += 7.1) + p.s;
    c.save(); p.go(q, true); c.clip(); c.fillStyle = col || p.col; c.beginPath();
    for (let d = -R, i = 0; d < R; d += gap * (.7 + .6 * hash(seed + i)), i++) { const s = seed * 9.1 + i, L = R * lerp(lo, 1, hash(s)), m = (hash(s + .5) - .5) * R * .5, k = d + noise(i, z) * .5, a = [x - S * k + C * (m - L), y + C * k + S * (m - L)], b = [x - S * k + C * (m + L), y + C * k + S * (m + L)], o = [(a[0] + b[0]) / 2 + S * 1.6, (a[1] + b[1]) / 2 - C * 1.6], h = w * (.7 + .5 * hash(s + 3)) / 2; c.moveTo(...a); c.lineTo(o[0] - S * h, o[1] + C * h); c.lineTo(...b); c.lineTo(o[0] + S * h, o[1] - C * h); c.closePath(); }
    c.fill(); c.restore();
  }
  const fill = (p, q, col, wob = .6) => { p.go(p.pts(q, true, wob), true); p.c.fillStyle = col || p.col; p.c.fill(); };
  const both = fn => { for (const s of [-1, 1]) fn(s); }, mx = (s, q) => q.map(([x, y, k]) => [s * x, y, k]);
  // 머리 윤곽 위의 점. a는 오른쪽이 0, 아래가 π/2
  const rim = (a, k = 1) => { const C = Math.cos(a), S = Math.sin(a), v = Math.sign(S) * Math.pow(Math.abs(S), 2 / 2.4); return [Math.sign(C) * Math.pow(Math.abs(C), 2 / 2.4) * 104 * (1 + .05 * v) * k, v * 78 * k]; };
  const arc = (a, b, k = 1, n = 9) => Array.from({ length: n }, (_, i) => rim(lerp(a, b, i / (n - 1)), k));
  const star = (p, x, y, r, col) => { const q = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i % 2 ? r * .2 : r; q.push([x + Math.cos(a) * k * .8, y + Math.sin(a) * k * 1.2, 1]); } fill(p, q, col, .1); };

  // 빙글빙글 아무렇게나 칠한 동그라미
  const scribble = (p, x, y, r, n) => { const q = []; for (let i = 0; i < n; i++) { const a = i * .83 + noise(i * .3, r) * 1.2, k = r * (.25 + .75 * Math.abs(Math.sin(i * .37 + r))) * (1 + noise(i * .7, r + 4) * .18); q.push([x + Math.cos(a) * k * 1.1, y + Math.sin(a) * k]); } p.line(q, { w: 3.2, wob: .5 }); };

  const WILD = {
    // 극화체: 눈썹, 눈가, 콧대가 한 덩어리 먹그림자
    noir: {
      bg(c, W, H, x, y, r, t, boil) { Art.focus(c, W, H, x, y, r * 1.25, boil, 90); },
      face(p) {
        brush(p, arc(2.2, 4.3), [3, 9, 6, 2]); brush(p, arc(.9, 2.5), [2, 8, 7, 3]); flick(p, arc(-.35, 1.05), arc(-.2, 1.0, .62), 20, { w: 5, lo: .35 }); flick(p, arc(2.15, 2.95), arc(2.2, 2.9, .74), 11, { w: 5, seed: 3 });
        both(s => { fill(p, mx(s, [[12, -4, 1], [24, -20], [58, -34], [88, -30, 1], [82, -6], [62, 14], [34, 13]])); fill(p, mx(s, [[27, -1, 1], [44, -9], [68, -10, 1], [56, 3], [40, 5]]), WHITE, .3); p.dot(s * 47 - 2, -4, 6.4, 6.8); p.dot(s * 47 - 4, -6.5, 1.8, 1.8, WHITE); brush(p, mx(s, [[38, 20], [54, 21], [68, 12]]), [1, 3, 1]); });
        fill(p, [[-13, -5, 1], [-3, -2], [1, 14], [4, 32], [17, 40, 1], [4, 47], [-14, 47], [-24, 40, 1], [-13, 28], [-9, 10]]);
        brush(p, [[-29, 61], [-12, 56], [-2, 59], [8, 56], [27, 60]], [1.5, 6, 4, 6.5, 1.5]); brush(p, [[-13, 69], [0, 71], [13, 68]], [1, 5, 1]); brush(p, [[27, 40], [36, 50], [35, 62]], [1, 3.4, 1]);
      },
    },
    // 연필 소묘: 갑자기 사람 얼굴. 밑그림 선까지 남아 있다
    sketch: {
      col: '#2b2b31',
      bg(c, W, H, x, y, r) { const p = new Bao.Crayon(c, { seed: 4 }), q = '#b4b4bd'; hatch(p, [[x - r * .4, y + r * .1], [x + r * 1.1, y - r * 1.2], [x + r * 1.9, y - r * .5], [x + r * 1.7, y + r * 1.5], [x + r * .5, y + r * 1.9]], { gap: 11, w: 3.6, col: q, seed: 2 }); hatch(p, [[x + r * .8, y - r * .5], [x + r * 1.6, y - r * .2], [x + r * 1.5, y + r * 1.3], [x + r * .9, y + r * 1.4]], { gap: 12, w: 3, col: q, ang: -.6, seed: 5 }); },
      face(p) {
        const g = '#6d6d77', l = '#b1b1ba', T = o => ({ wob: .4, ...o });
        p.line([[0, -78], [1, 0], [0, 78]], T({ w: 1.2, color: l })); p.line([[-104, 2], [0, 5], [104, 1]], T({ w: 1.2, color: l })); p.line([[-60, 57], [0, 59], [60, 56]], T({ w: 1.1, color: l })); // 밑그림
        hatch(p, [...arc(-.75, 1.2, 1.02), [26, 62], [52, 44], [70, 14], [74, -22]], { col: g, gap: 4.2, seed: 1 }); hatch(p, [...arc(-.3, .95, 1.02), [66, 48], [86, 8]], { col: g, gap: 5, ang: -.45, seed: 3 }); hatch(p, [...arc(2.0, 2.8, 1.02), [-84, 26], [-58, 52]], { col: l, gap: 4.6, seed: 5 });
        both(s => {
          const E = mx(s, [[19, 4, 1], [31, -6], [47, -8], [68, 3, 1], [54, 11], [34, 11]]), sx = s * 44;
          hatch(p, mx(s, [[10, -16], [38, -28], [80, -18], [82, 6], [62, 20], [28, 20], [12, 8]]), { col: s > 0 ? g : '#8c8c96', gap: 3.5, w: 1.8, seed: 7 + s, ang: -.95 }); hatch(p, mx(s, [[12, -14], [42, -22], [76, -12], [64, -2], [30, -8]]), { col: g, gap: 3.4, seed: 11 + s, ang: -.35 }); // 판다 무늬 자리는 눈그늘로
          fill(p, E, WHITE, .2); p.c.save(); p.go(p.pts(E, true, 0), true); p.c.clip(); p.dot(sx + 1, 0, 10.4, 11, '#55555e'); p.dot(sx + 1, 0, 5, 5.4); p.dot(sx - 2.6, -4, 2.8, 2.6, WHITE); fill(p, mx(s, [[16, -12], [70, -12], [70, 0], [48, -3], [30, -2], [17, 5]]), 'rgba(43,43,49,.42)', 0); p.c.restore();
          brush(p, mx(s, [[16, 6], [30, -6.5], [48, -9], [72, 4]]), [1.4, 5, 5.6, 1.6], null, .3); brush(p, mx(s, [[24, 10], [40, 13.5], [60, 9]]), [.6, 1.8, .6], g, .3); brush(p, mx(s, [[22, -9], [46, -17], [70, -8]]), [.6, 2.2, .6], null, .3);
          brush(p, mx(s, [[12, -26], [34, -34], [58, -36], [86, -22]]), [4, 9, 7, 1], null, .4); // 살짝 처진 눈썹
        });
        hatch(p, [[-9, -16], [-3, -10], [-6, 14], [-10, 30], [-22, 36], [-20, 18], [-15, 0]], { col: g, gap: 3, seed: 21, ang: -1.2 }); brush(p, [[7, -10], [5, 10], [10, 27]], [.5, 1.6, .5], g, .3);
        brush(p, [[-17, 31], [-17, 38], [-9, 38], [0, 42.5], [8, 38], [15, 38], [15, 30]], [.8, 3, 2.4, 3.2, 2.4, 3, .8], null, .3); hatch(p, [[-15, 38], [0, 43], [14, 38], [8, 50], [-9, 50]], { col: g, gap: 3.2, seed: 6, ang: -.7 });
        fill(p, [[-24, 58, 1], [-9, 53], [-1, 55.5], [8, 53], [24, 57, 1], [0, 60]], '#5b5b64', .3); brush(p, [[-27, 58], [-10, 58], [0, 60], [10, 58], [27, 57]], [1, 3, 3.4, 3, 1], null, .3); brush(p, [[-15, 67], [0, 69.5], [15, 66]], [.6, 3, .6], g, .3);
      },
    },
    // 공포만화: 바탕까지 새까맣다
    dark: {
      glow: 5,
      bg(c, W, H, x, y, r, t, boil) { c.fillStyle = INK; c.fillRect(-20, -20, W + 40, H + 40); Art.focus(c, W, H, x, y, r * 1.5, boil, 46, '#5a5a64'); },
      face(p, { t }) {
        flick(p, arc(Math.PI + .12, TAU - .12, 1), [[-88, 6], [-44, -16], [0, -4], [44, -16], [88, 6]], 44, { w: 7, lo: .55 });
        both(s => { const x = s * 43, y = 4; p.dot(x, y, 27, 28, WHITE); p.shape(Array.from({ length: 14 }, (_, i) => [x + Math.cos(i / 14 * TAU) * 24, y + Math.sin(i / 14 * TAU) * 25]), { w: 4.6, wob: .7 }); p.line(Array.from({ length: 11 }, (_, i) => [x + Math.cos(i / 12 * TAU + s) * 14.5, y + Math.sin(i / 12 * TAU + s) * 15]), { w: 1.8, wob: .5 }); p.dot(x + noise(t * 9, 3) * 1.4, y + noise(t * 9, 7) * 1.4, 4, 4.2); flick(p, [[x - 15, y + 31], [x, y + 34], [x + 15, y + 31]], [[x - 13, y + 38], [x, y + 43], [x + 13, y + 38]], 5, { w: 2.6, lo: .8, seed: 6 + s }); });
        p.dot(-3, 43, 4.4, 3.4); brush(p, [[-70, 46], [-46, 59], [0, 67], [46, 59], [70, 46]], [1.4, 4, 5, 4, 1.4]); both(s => brush(p, mx(s, [[66, 40], [74, 43], [75, 51]]), [1, 3.4, 1]));
      },
    },
    // 폭풍오열
    flood: {
      bg(c, W, H, x, y, r, t, boil) { const p = new Ink.Pen(c, { seed: 9, boil, ink: '#c9c9d2' }); for (let i = 0; i < 46; i++) { const X = hash(i * 3.3) * W * 1.2 - W * .1, Y = ((hash(i * 7.1) + t * 1.5) % 1.2 - .1) * H; p.line([[X, Y], [X - 9, Y + 46]], { w: 2.6, taper: .1, step: 24 }); } },
      face(p, { t }) {
        both(s => { fill(p, mx(s, [[20, -2, 1], [34, -20], [58, -24], [76, -8, 1], [66, 6], [34, 8]])); brush(p, mx(s, [[27, -2], [46, -9], [68, -3]]), [2, 4.6, 2], WHITE, .4); brush(p, mx(s, [[16, -44], [36, -42], [62, -28]]), [8, 9, 2]); });
        const k = Math.sin(t * 17) * 1.6; p.dot(-1, 30, 6, 4.6);
        const M = [[-37, 46 + k], [-24, 40], [-9, 44 - k], [8, 41], [24, 45 + k], [36, 42], [32, 62], [15, 73], [-12, 74], [-32, 64]]; fill(p, M); p.c.save(); p.go(p.pts(M, true, 0), true); p.c.clip(); p.dot(0, 77 + k, 21, 12, WHITE); p.shape([[-24, 34, 1], [24, 34, 1], [22, 51, 1], [-22, 51, 1]], { w: 2.6, wob: .3 }); for (const x of [-7.5, 7.5]) p.line([[x, 36], [x, 51]], { w: 2.2, wob: .1 }); p.c.restore();
      },
      over(p, { t, turn }) {
        turn(); const c = p.c, w = (y, o) => noise(y * .03 - t * 5, o) * 5;
        both(s => { const A = [], B = []; for (let i = 0; i <= 10; i++) { const y = 2 + i * 19.6, g = i * 2.3; A.push([s * (30 - g * .3) + w(y, 2 + s), y]); B.push([s * (66 + g) + w(y, 5 + s), y]); } c.fillStyle = WHITE; p.go([...curve(A, false, 6), ...curve(B, false, 6).reverse()], true); c.fill(); p.line(A, { w: 3.8 }); p.line(B, { w: 3.8 });
          for (let i = 0; i < 9; i++) { const u = (hash(i * 3.7 + s) + t * 1.7) % 1, x = s * lerp(36, 62 + u * 18, hash(i * 9.1 + s)), y = 6 + u * 178; brush(p, [[x, y], [x + s, y + 14], [x + s * 2, y + 24]], [1, 3.4, 1], null, .3); }
          for (let i = 0; i < 6; i++) { const u = (t * 2.1 + i * .37) % 1, a = -Math.PI * (.12 + .76 * hash(i * 5.1 + s)), r = 16 + u * 40, x = s * 60 + Math.cos(a) * r * 1.5, y = 194 + Math.sin(a) * r * .9 + u * u * 16; p.shape([[x - 4, y], [x, y - 7], [x + 4, y], [x, y + 5]], { w: 2.4, wob: .3 }); }
          brush(p, [[s * 14, 199], [s * 60, 204], [s * 118, 198]], [2, 5, 1]); });
      },
    },
    // 부들부들: 얼굴이 옆으로 번질 만큼 떤다
    shake: {
      bg(c, W, H, x, y, r, t, boil) { Art.focus(c, W, H, x, y, r * 1.35, boil, 40, '#c9c9d2'); },
      face(p, { t }) {
        const c = p.c, j = tick(t), g = '#9a9aa4';
        for (const [d, k] of [[-30, g], [27, g], [-13, '#5d5d66'], [12, '#5d5d66'], [j * 3, p.col]]) { const F = k === p.col; both(s => { const x = s * 45 + d; p.dot(x, 2, 15.5, 19.5, k); if (F) { p.dot(x + j * 2, 1, 10, 10.6, WHITE); p.dot(x + j * 3, 1, 2.6, 2.8); } }); p.dot(d - 2, 38, 6, 4.4, k);
          const M = [[d - 26, 56], [d - 13, 50 + j], [d, 55 - j], [d + 13, 50 + j], [d + 26, 56], [d + 13, 64 - j], [d, 60 + j], [d - 13, 65 - j]]; fill(p, M, k, .8); }
        flick(p, [[-104, -24], [-108, 66]], [[-22, -20], [-14, 64]], 19, { w: 4, lo: .25, jig: 1, seed: 3 }); flick(p, [[104, -24], [108, 66]], [[22, -20], [14, 64]], 19, { w: 4, lo: .25, jig: 1, seed: 8 }); // 옆으로 번진 선
        flick(p, [[-74, -12], [-74, 18]], [[74, -14], [74, 16]], 4, { w: 2.6, lo: .5, jig: .7, col: WHITE, seed: 5 + j }); flick(p, [[62, -10], [60, 62]], [[-64, -8], [-58, 60]], 5, { w: 2.6, lo: .4, jig: .7, col: WHITE, seed: 12 + j });
        both(s => { brush(p, mx(s, [[24 - j * s, -27], [44 - j * s, -35], [66 - j * s, -28]]), [1, 4.4, 1]); }); for (let i = 0; i < 5; i++) { const u = (t * 1.6 + i * .29) % 1; Bao.sweat(p, [-84, 80, -66, 62, 90][i], lerp(-58, -26, u) + (i % 3) * 7, .95); }
      },
      over(p, { t }) { const j = tick(t) * 3; both(s => { for (const k of [1.045, 1.09]) p.line(arc(s > 0 ? -.8 : Math.PI - .7, s > 0 ? .7 : Math.PI + .8, k).map(([x, y]) => [x + j, y]), { w: 2.4 }); }); },
    },
    // 씨익
    grin: {
      bg(c, W, H, x, y, r, t, boil) { Art.focus(c, W, H, x, y, r * 1.3, boil, 70); },
      face(p) {
        flick(p, arc(Math.PI + .5, TAU - .5), arc(Math.PI + .6, TAU - .6, .66), 26, { w: 4, lo: .3 });
        both(s => { fill(p, mx(s, [[14, -2, 1], [30, -14], [60, -32], [90, -40, 1], [80, -10], [56, 6], [30, 6]])); fill(p, mx(s, [[30, -3, 1], [48, -12], [70, -20, 1], [60, -5], [44, 0]]), WHITE, .2); p.dot(s * 52, -8, 3.4, 3.8); });
        fill(p, [[-11, 14, 1], [11, 14, 1], [2, 25, 1], [-3, 25]]);
        const M = [[-84, 12, 1], [-58, 28], [-26, 35], [0, 36], [26, 35], [58, 28], [84, 12, 1], [70, 46], [40, 66], [0, 72], [-40, 66], [-70, 46]]; p.shape(M, { w: 5 }); p.c.save(); p.go(p.pts(M, true, 0), true); p.c.clip();
        for (let i = -6; i < 6; i++) { const u = i / 6, v = (i + 1) / 6, m = (u + v) / 2, T = x => 36 - x * x * 26, B = x => 74 - x * x * 46, C = x => 53 - x * x * 34; fill(p, [[u * 84, C(u), 1], [m * 84, T(m) - 1, 1], [v * 84, C(v), 1], [m * 84, C(m) + 1, 1]], null, .2); fill(p, [[u * 84, C(u), 1], [m * 84, C(m) + 2, 1], [v * 84, C(v), 1], [m * 84, B(m) - 2, 1]], WHITE, .2); p.line([[u * 84, C(u), 1], [m * 84, B(m) - 4, 1], [v * 84, C(v), 1]], { w: 2.4, wob: .2 }); } p.c.restore();
        both(s => { brush(p, mx(s, [[84, 4], [91, 10], [88, 22]]), [1, 4, 1]); });
      },
    },
    // 순정만화
    rose: {
      bg(c, W, H, x, y, r, t) {
        const p = new Ink.Pen(c, { seed: 3, boil: 0 }); c.save(); c.fillStyle = '#d3d3da'; for (let i = 0, g = 15; i * g < H + g; i++) for (let j = 0; j * g < W + g; j++) { const X = j * g + (i % 2) * g / 2, Y = i * g, d = Math.hypot((X - x) / r, (Y - y) / r) - 1.35; if (d <= 0) continue; c.beginPath(); c.arc(X, Y, Math.min(5, d * 3.4), 0, TAU); c.fill(); } c.restore();
        const rose = (X, Y, z, a) => { c.save(); c.translate(X, Y); c.rotate(a); c.scale(z, z); for (const [lx, lr] of [[-44, 2.7], [46, .5]]) { c.save(); c.translate(lx, 26); c.rotate(lr); p.shape([[-24, 0, 1], [-6, -11], [22, 0, 1], [-6, 11]], { fill: INK, w: 2 }); p.line([[-18, 0], [18, 0]], { w: 1.8, color: WHITE }); c.restore(); } for (let i = 0; i < 6; i++) { const b = i / 6 * TAU; p.ring(Math.cos(b) * 21, Math.sin(b) * 19, 19, 17, { w: 3 }); } p.ring(0, 0, 23, 21, { w: 3 }); p.line([[-13, 3], [-4, -12], [11, -8], [13, 6], [1, 13], [-7, 4], [1, -4], [6, 2]], { w: 2.8 }); c.restore(); };
        rose(W * .1, H * .13, 1.25, -.3); rose(W * .93, H * .2, .95, .4); rose(W * .06, H * .4, .72, .2); rose(W * .95, H * .47, .7, -.5);
        const q = { col: INK, c, s: 1, z: 1, k: 0, pts: (a) => curve(a, true, 5), go: (a) => { c.beginPath(); a.forEach(([X, Y], i) => i ? c.lineTo(X, Y) : c.moveTo(X, Y)); c.closePath(); } }; for (let i = 0; i < 9; i++) star(q, W * hash(i * 3.1 + 2), H * .62 * hash(i * 7.7 + 1), 10 + 12 * hash(i) + Math.sin(t * 4 + i * 2) * 5);
      },
      face(p, { t }) {
        both(s => {
          const x = s * 46, c = p.c, E = mx(s, [[20, 16], [22, -14], [40, -34], [62, -30], [76, -8], [74, 18], [58, 34], [34, 34]]); fill(p, E, WHITE); c.save(); p.go(p.pts(E, true, 0), true); c.clip();
          p.dot(x, 4, 22, 31); flick(p, [[x - 20, 38], [x + 20, 38]], [[x - 15, 6], [x + 15, 6]], 15, { w: 4, lo: .7, col: WHITE, seed: 3 }); p.dot(x, 1, 10, 14); p.dot(x - 8, -11, 9, 11, WHITE, .3); p.dot(x + 9, 17, 5, 6, WHITE); p.dot(x - 9, 14, 2.4, 2.8, WHITE); star(p, x + 8, -7, 9 + Math.sin(t * 5 + s) * 2, WHITE); c.restore();
          brush(p, mx(s, [[18, 4], [24, -20], [42, -37], [64, -33], [82, -10]]), [2, 7, 10, 12, 7]); flick(p, mx(s, [[56, -34], [70, -28], [80, -14]]), mx(s, [[72, -56], [92, -46], [104, -24]]), 5, { w: 9, lo: .85, jig: .2, seed: 2 }); flick(p, mx(s, [[28, -26], [42, -36]]), mx(s, [[22, -42], [42, -54]]), 3, { w: 6, lo: .85, jig: .2, seed: 4 }); brush(p, mx(s, [[36, 36], [56, 37], [72, 24]]), [1, 3, 1.4]); flick(p, mx(s, [[54, 36], [70, 26]]), mx(s, [[60, 46], [80, 34]]), 3, { w: 4, lo: .8, jig: .2, seed: 6 }); brush(p, mx(s, [[20, -52], [44, -62], [70, -54]]), [1, 4, 1]);
          for (let i = 0; i < 3; i++) p.line(mx(s, [[60 + i * 9, 54], [66 + i * 9, 44]]), { w: 2, wob: .2 });
        });
        brush(p, [[-3, 33], [2, 41], [-5, 43]], [1, 2.6, 1]); brush(p, [[-14, 54], [-5, 60], [7, 60], [16, 53]], [1.4, 3.6, 3.6, 1.4]); brush(p, [[-4, 68], [5, 68]], [1, 2.4, 1]);
      },
    },
    // 작화 붕괴: 3초 만에 왼손으로 그림. 뭔지 모를까 봐 배에 적어 둔다
    scrawl: {
      bg() {},
      body(p, mute) {
        const L = (q, o) => p.line(q, { w: 3.6, wob: 1.8, ...o }), S = [[-46, -122], [-62, -92], [-66, -44], [-50, -6], [2, -2], [52, -8], [60, -50], [52, -98], [40, -124]]; p.go(p.pts(S, false, 0), true); p.c.fillStyle = WHITE; p.c.fill(); L(S);
        for (const s of [-1, 1]) { L([[s * 50, -104], [s * 80, -84], [s * 100, -58 + s * 8]]); for (const a of [-.5, .25, 1]) L([[s * 100, -58 + s * 8], [s * (100 + Math.cos(a) * 15), -58 + s * 8 + Math.sin(a) * 16]], { w: 3, wob: .6 }); L([[s * 26, -6], [s * 28, 10], [s * 46, 11 - s * 2]], { wob: 1 }); }
        scribble(p, -72, -92, 15, 34); if (!mute) p.text('판다임', -2, -52, 38);
      },
      head(p) {
        scribble(p, -70, -62, 23, 46); scribble(p, 62, -72, 17, 30);
        const q = []; for (let i = 0; i <= 28; i++) { const a = -1.75 + i / 28 * (TAU + .34), [x, y] = rim(a); q.push([x * (.95 + noise(i * .42, 3) * .12) + i * .5 - 6, y * (.97 + noise(i * .38, 8) * .14) - i * .45 + 4]); } p.go(p.pts(q, false, 0), true); p.c.fillStyle = WHITE; p.c.fill(); p.line(q, { w: 3.6, wob: 1.8 });
      },
      face(p) {
        scribble(p, -45, -4, 21, 44); scribble(p, 47, 12, 13, 26); p.dot(-41, -6, 5.4, 5, WHITE); p.dot(49, 10, 2.6, 2.6, WHITE);
        p.line([[-10, 34], [6, 32], [-1, 43], [-10, 35]], { w: 3.2 }); p.line([[-24, 54], [-10, 50], [4, 60], [24, 48], [44, 57], [58, 52]], { w: 3.6, wob: 1.8 });
      },
    },
  };

  // 섞어서 하나씩 꺼낸다. 같은 그림체가 연달아 나오지 않는다
  const deal = names => { let bag = [], last; return () => { if (!bag.length) { bag = [...names].sort(() => Math.random() - .5); if (bag.length > 1 && bag[bag.length - 1] === last) bag.unshift(bag.pop()); } return last = bag.pop(); }; };

  // 밈이 주인공이고 나머지는 양념: 앞 묶음에서 p만큼, 뒤 묶음에서 나머지만큼
  const mix = (a, b, p = .65) => { const A = deal(a), B = deal(b); return () => (Math.random() < p ? A : B)(); };
  // 제목이 여러 개인 그림(로판, 웹소설…)이 나올 때마다 다음 제목으로 넘어간다
  const count = {}, nth = k => count[k] = (count[k] ?? Math.floor(Math.random() * 60)) + 1;
  Bao.WILD = WILD; Bao.deal = deal; Bao.mix = mix; Bao.nth = nth; Object.assign(Bao.wildKit, { brush, flick, hatch, fill, rim, arc, star, scribble, both, mx });
})();
