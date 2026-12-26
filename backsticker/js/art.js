/* 배경, 말풍선, 효과 글자 ------------------------------------------------ */
(function () {
  const { Pen, hash, noise, lerp, clamp, ease, TAU, INK } = Ink;
  const FONT = 'Gaegu, "Apple SD Gothic Neo", sans-serif', GREY = '#c3c3ca';
  const off = (w, h) => { const e = document.createElement('canvas'); e.width = Math.ceil(w); e.height = Math.ceil(h); return e; };

  // 손글씨 효과음: 흰 테두리 두른 굵은 글자
  function letter(c, str, x, y, size, { rot = 0, sw = size < 40 ? .3 : .22, color = INK, edge = '#fff', bold = size < 40 ? .012 : .045, alpha = 1, scale = 1, align = 'center' } = {}) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(scale, scale); c.globalAlpha *= alpha; c.font = `700 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (edge) { c.strokeStyle = edge; c.lineWidth = size * sw; c.strokeText(str, 0, 0); }
    c.strokeStyle = c.fillStyle = color; c.lineWidth = size * bold; c.strokeText(str, 0, 0); c.fillText(str, 0, 0); c.restore();
  }
  const width = (c, str, size, weight = 700) => { c.save(); c.font = `${weight} ${size}px ${FONT}`; const w = c.measureText(str).width; c.restore(); return w; };

  // 말풍선. (x,y)는 가운데, tail은 꼬리 끝 좌표
  function bubble(c, str, x, y, { size = 21, tail, boil = 0, pad = 15, pop = 1, max = 280, fill = '#fff', ink = INK, fit = 0 } = {}) {
    if (!str) return; const L = String(str).split('\n'), w = Math.min(max, Math.max(...L.map(l => width(c, l, size)))) + pad * 2, h = L.length * size * 1.12 + pad * 1.15, p = new Pen(c, { seed: 71 + str.length, boil }); if (fit) x = clamp(x, w / 2 + 9, fit - w / 2 - 9); // fit: 화면 너비 안으로
    c.save(); c.translate(x, y); c.scale(pop, pop); const a = w / 2, b = h / 2;
    if (tail) { const tx = tail[0] - x, ty = tail[1] - y, s = Math.sign(ty) || 1, bx = clamp(tx * .6, -a + 22, a - 22); p.shape([[bx - 9, s * (b - 4), 1], [bx + 9, s * (b - 4), 1], [tx, ty, 1]], { w: 3.4, fill, step: 6 }); }
    p.shape([[-a + 10, -b], [0, -b - 2], [a - 10, -b], [a, -b + 12], [a, b - 12], [a - 10, b], [0, b + 1], [-a + 10, b], [-a, b - 12], [-a, -b + 12]], { w: 3.4, fill, step: 8, loose: 1.4 });
    if (tail) { const tx = tail[0] - x, ty = tail[1] - y, s = Math.sign(ty) || 1, bx = clamp(tx * .6, -a + 22, a - 22); c.fillStyle = fill; c.beginPath(); c.moveTo(bx - 7, s * (b - 7)); c.lineTo(bx + 7, s * (b - 7)); c.lineTo(lerp(bx, tx, .3) + 3, s * b + (ty - s * b) * .28); c.lineTo(lerp(bx, tx, .3) - 3, s * b + (ty - s * b) * .28); c.fill(); }
    c.fillStyle = ink; c.font = `700 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; L.forEach((l, i) => c.fillText(l, 0, (i - (L.length - 1) / 2) * size * 1.12 + 1)); c.restore();
  }

  // 만화 집중선
  function focus(c, W, H, x, y, r, boil, n = 64, color = INK) {
    c.save(); c.fillStyle = color; const R = Math.hypot(W, H);
    for (let i = 0; i < n; i++) { const s = i * 7.7 + boil * 3.1, a = (i + hash(s) * .8) / n * TAU, k = r * (.92 + hash(s + 1) * .5), d = .006 + hash(s + 2) * .02; c.beginPath(); c.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k * 1.15); c.lineTo(x + Math.cos(a - d) * R, y + Math.sin(a - d) * R); c.lineTo(x + Math.cos(a + d) * R, y + Math.sin(a + d) * R); c.fill(); }
    c.restore();
  }
  // 카메라가 휙 돌 때
  function speed(c, W, H, k, boil) { c.save(); c.globalAlpha = k; c.fillStyle = INK; for (let i = 0; i < 26; i++) { const s = i * 3.3 + boil * 9.1, y = hash(s) * H, h = 1 + hash(s + 1) * 4.5, x = hash(s + 2) * W * .7 - W * .15, w = W * (.3 + hash(s + 3) * .7); c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y - h / 2); c.lineTo(x + w, y + h / 2); c.fill(); } c.restore(); }
  // 붙었을 때 튀는 선
  function burst(c, x, y, k, r = 40, n = 9, seed = 1) { const p = new Pen(c, { seed }); c.save(); c.globalAlpha *= 1 - k * k; for (let i = 0; i < n; i++) { const a = i / n * TAU + hash(seed + i) * .5, r0 = r * (1 + k * .7), r1 = r0 + r * (.5 - k * .35) * (.6 + hash(i + seed) * .8); p.line([[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * (r0 + r1) / 2, y + Math.sin(a) * (r0 + r1) / 2], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], { w: 4.4, taper: .2, step: 6 }); } c.restore(); }
  function shadow(c, x, y, w, seed = 3) { const p = new Pen(c, { seed }); c.save(); c.globalAlpha = .55; for (let i = 0; i < 5; i++) p.line([[x - w * (.98 - i * .13), y - 4 + i * 4.4], [x + w * .1, y - 3 + i * 4.6], [x + w * (.95 - i * .16), y - 5 + i * 4.4]], { w: 2.4, taper: .2, color: '#9d9da6', step: 12 }); c.restore(); }

  /* 운동장. 똑같이 생긴 전교생이 줄지어 서 있다. 한 번만 그려서 재사용.
     note: 끝나기 직전, 그릴 시간이 없을 때 쓰는 것. 뭐가 있어야 하는지만 적어 둔다 */
  const paper = (W, H, dpr, seed) => { const e = off(W * dpr, H * dpr), c = e.getContext('2d'); c.scale(dpr, dpr); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); return [e, c, new Pen(c, { seed, ink: GREY })]; };
  const NG = '#a9a9b2', jot = (c, str, x, y, size, rot = 0) => letter(c, str, x, y, size, { rot, color: NG, edge: null }), potato = (p, x, y, rx, ry, w = 3) => p.shape(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, k = 1 + (hash(i + x) - .5) * .16; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; }), { w, loose: 5 });
  function yard(W, H, { gy, s, hz, dpr = 2, note }) {
    const [e, c, p] = paper(W, H, dpr, 41);
    if (note) { p.line([[-6, hz + 4], [W * .26, hz - 5], [W * .62, hz + 6], [W + 6, hz - 3]], { w: 3 }); p.shape([[W * .05, hz - 48, 1], [W * .42, hz - 57, 1], [W * .45, hz - 1, 1], [W * .03, hz + 3, 1]], { w: 3, loose: 5 }); jot(c, '학교', W * .24, hz - 25, 30, -.05); }
    else {
    p.line([[-6, hz], [W * .3, hz - 1], [W * .7, hz + 2], [W + 6, hz]], { w: 3 });
    p.shape([[W * .04, hz - 56, 1], [W * .44, hz - 58, 1], [W * .44, hz, 1], [W * .04, hz, 1]], { w: 3 }); p.shape([[W * .19, hz - 56, 1], [W * .24, hz - 76, 1], [W * .29, hz - 57, 1]], { w: 3 }); p.ring(W * .24, hz - 46, 7, 7, { w: 2 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) if (i !== 2 && i !== 3 || j) p.shape([[W * (.07 + i * .061), hz - 42 + j * 20, 1], [W * (.07 + i * .061) + 13, hz - 42 + j * 20, 1], [W * (.07 + i * .061) + 13, hz - 31 + j * 20, 1], [W * (.07 + i * .061), hz - 31 + j * 20, 1]], { w: 1.8 }); }
    const rows = 5; for (let r = 0; r < rows; r++) { const k = r / (rows - 1), y = lerp(hz + 24, gy - 12, k * k * .82 + k * .18), z = lerp(.15, .56, k) * s / 1.15; for (const side of [-1, 1]) for (let q = 0; q < 3; q++) { const x = W / 2 + side * (lerp(W * .2, W * .5, k) + q * 224 * z); if (x < -90 * z - 20 || x > W + 90 * z + 20) continue; c.save(); c.translate(x + (hash(r * 5 + q + side) - .5) * 6, y); if (note) { potato(p, 0, -140 * z, 98 * z, 132 * z); jot(c, '애', 0, -140 * z, Math.max(12, 118 * z), (hash(r + q * 3 + side) - .5) * .4); c.restore(); continue; } c.scale(z, z); Bao.draw(c, { view: 'back', lw: clamp(.62 / z, 1.1, 2.6), ink: GREY, seed: r * 9 + q * 3 + side, mark: hash(r + q * 11 + side * 3) > .82 ? 'z' : 'none' }); c.restore(); } }
    return e;
  }
  /* 옆에서 본 운동장. 여기에는 다른 판다를 그리지 않는다: 뒤·나·앞 셋만 보여야 누가 누군지 안 헷갈린다. 글자도 쓰지 않는다: 줄이 돌면 뒤집어 쓴다 */
  function aisle(W, H, { top, gy, z, dpr = 2, paint, note }) {
    const [e, c, p] = paper(W, H, dpr, 91), hz = top + clamp((gy - 284 * z - top) * .62, 66, 128), tree = (x, s) => { p.line([[x, hz], [x, hz - 18 * s]], { w: 3 }); p.shape([[x - 16 * s, hz - 16 * s], [x - 15 * s, hz - 36 * s], [x, hz - 47 * s], [x + 15 * s, hz - 35 * s], [x + 16 * s, hz - 16 * s], [x, hz - 12 * s]], { w: 3 }); };
    if (note) { // 줄이 돈 다음에만 나오니까 처음부터 뒤집어 그린다
      p.line([[-6, hz - 4], [W * .3, hz + 5], [W * .66, hz - 5], [W + 6, hz + 3]], { w: 3 }); for (const [x, k] of [[.93, 1.15], [.79, .85], [.08, 1]]) { p.line([[W * x, hz + 2], [W * x + 2, hz - 17 * k]], { w: 3 }); potato(p, W * x, hz - 34 * k, 21 * k, 19 * k); jot(c, '나무', W * x, hz - 34 * k, 18 * k, .06); }
      p.shape([[W * .32 - 78, hz - 35, 1], [W * .32 + 2, hz - 30, 1], [W * .32, hz + 8, 1], [W * .32 - 80, hz + 5, 1]], { w: 3, loose: 5 }); jot(c, '골대', W * .32 - 38, hz - 13, 27, -.04); for (const [x, y] of [[.7, .2], [.14, .3], [.93, .46], [.5, .1]]) jot(c, '풀', W * x, lerp(hz + 18, gy, y), 18, (x - .5) * .5);
      p.line([[-6, gy - 7 * z], [W * .35, gy - 1 * z], [W * .7, gy - 9 * z], [W + 6, gy - 3 * z]], { w: 3 }); paint?.(c); return e;
    }
    p.line([[-6, hz], [W * .3, hz + 1], [W * .7, hz - 1], [W + 6, hz]], { w: 3 });
    tree(W * .06, 1.15); tree(W * .19, .8); tree(W * .93, 1); // 골대
    { const x = W * .68, w = 78, h = 40; p.line([[x, hz + 7], [x, hz + 7 - h], [x + w, hz + 7 - h], [x + w, hz + 7]], { w: 3.4, loose: 1 }); for (let i = 1; i < 5; i++) p.line([[x + w * i / 5, hz + 6 - h], [x + w * i / 5, hz + 5]], { w: 1.4 }); for (let i = 1; i < 3; i++) p.line([[x + 2, hz + 7 - h * i / 3], [x + w - 2, hz + 7 - h * i / 3]], { w: 1.4 }); }
    for (const [x, y] of [[.3, .2], [.86, .3], [.07, .46], [.5, .1]]) { const a = W * x, b = lerp(hz + 18, gy, y); p.line([[a - 7, b - 7], [a - 3, b]], { w: 2.2 }); p.line([[a, b - 11], [a, b]], { w: 2.2 }); p.line([[a + 7, b - 7], [a + 3, b]], { w: 2.2 }); } // 풀
    p.line([[-6, gy - 5 * z], [W * .4, gy - 3 * z], [W + 6, gy - 6 * z]], { w: 3 }); paint?.(c); return e;
  }

  // 교장바오와 조회대
  function boss(c, x, y, s, { talk, t, boil, mad, note }) {
    const p = new Pen(c, { seed: 17, boil }); c.save(); c.translate(x, y); c.scale(s, s);
    if (note) { potato(new Pen(c, { seed: 17, boil }), 0, -196 - (talk ? 6 : 0), 104, 92, 6); letter(c, '교장', 0, -196 - (talk ? 6 : 0), 86, { edge: null }); } // 생략하라더니 본인도 생략됨
    else { c.save(); c.translate(0, -84); Bao.draw(c, { face: mad ? 'angry' : talk ? 'talk' : 'hm', mark: mad ? '#' : 'none', acc: 'boss', t, boil, lw: 1.5 }); c.restore(); }
    p.shape([[-118, -96, 1], [118, -98, 1], [108, 4, 1], [-108, 4, 1]], { w: 7 }); p.text('교장바오', 0, -46, 48); if (!note) { p.line([[60, -98], [62, -150], [40, -176]], { w: 6 }); p.dot(36, -180, 13, 11); } c.restore();
  }

  window.Art = { jot, letter, width, bubble, focus, speed, burst, shadow, yard, aisle, boss, off, FONT, GREY };
})();
