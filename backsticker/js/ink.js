/* 잉크 엔진 ------------------------------------------------------------
   모든 캐릭터 선은 여기서 그린다. 굵기가 들쭉날쭉하고, 끝이 살짝 어긋나고,
   매 순간 조금씩 떨리는(boil) '손으로 그린 선'을 만드는 게 전부다.
------------------------------------------------------------------------ */
(function () {
  const TAU = Math.PI * 2;
  const INK = '#17171a';
  const hash = n => { const s = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, s) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), o = s * 57.31;
    return (hash(i + o) * (1 - u) + hash(i + 1 + o) * u) * 2 - 1;
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const ease = {
    out: t => 1 - Math.pow(1 - clamp(t), 3),
    in: t => Math.pow(clamp(t), 3),
    io: t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    back: t => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; },
    elastic: t => { t = clamp(t); return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * TAU / 3) + 1; },
  };

  // 점들을 지나는 곡선(Catmull-Rom). 점의 세 번째 값이 1이면 뾰족한 모서리.
  function curve(pts, closed, step = 5) {
    const n = pts.length, out = [], segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p1 = pts[i], p2 = pts[(i + 1) % n];
      const p0 = p1[2] ? p1 : (closed || i > 0) ? pts[(i - 1 + n) % n] : p1;
      const p3 = p2[2] ? p2 : (closed || i < segs - 1) ? pts[(i + 2) % n] : p2;
      const k = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let j = 0; j < k; j++) {
        const t = j / k, a = t * t, b = a * t;
        out.push([
          .5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * a + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * b),
          .5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * a + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * b)]);
      }
    }
    if (!closed) out.push(pts[n - 1].slice(0, 2));
    return out;
  }

  let MESS = 0; // 망가진 정도 0~1. bao.js의 rough와 같이 움직인다
  class Pen {
    constructor(c, { seed = 1, boil = 0, lw = 1, wob = 1, ink = INK, paper = '#fff' } = {}) {
      Object.assign(this, { c, seed, boil, lw, wob, ink, paper, k: 0 });
    }
    // 굵기가 변하는 선 하나를 다각형으로 채운다
    stroke(p, { w = 5, seed, taper = .45, color, closed = false, wob = 1, over = 3, start: o_st } = {}) {
      const c = this.c, W = w * this.lw / 2, A = 1.15 * wob * this.wob, bs = seed + this.boil * 3.17;
      let n = p.length;
      if (closed) { // 시작점과 끝점이 살짝 어긋나게 덧그린다
        const st = Math.floor((o_st ?? hash(seed)) * n), q = [];
        for (let i = 0; i <= n + over; i++) q.push(p[(st + i) % n]);
        p = q; n = p.length;
      }
      const L = [], R = [];
      let s = 0;
      for (let i = 0; i < n; i++) {
        const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)];
        let dx = b[0] - a[0], dy = b[1] - a[1];
        const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        if (i) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        const e = Math.min(i, n - 1 - i) / Math.min(5, n / 2);
        const tp = lerp(taper, 1, clamp(e));
        const h = W * (1 + .36 * noise(s * .03, seed + 3)) * tp;
        const x = p[i][0] + noise(s * .04, bs) * A, y = p[i][1] + noise(s * .04, bs + 50) * A;
        L.push([x - dy * h, y + dx * h]); R.push([x + dy * h, y - dx * h]);
      }
      c.fillStyle = color || this.ink;
      c.beginPath();
      c.moveTo(L[0][0], L[0][1]);
      for (let i = 1; i < n; i++) c.lineTo(L[i][0], L[i][1]);
      for (let i = n - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
      c.closePath(); c.fill();
      // 둥근 끝
      for (const [a, b] of [[L[0], R[0]], [L[n - 1], R[n - 1]]]) {
        c.beginPath(); c.arc((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, 0, TAU); c.fill();
      }
    }
    next() { return this.seed * 31.7 + (this.k++) * 7.13; }
    // 손이 크게 흔들린 자국. 떨림과 달리 그림마다 고정이다.
    loose(p, seed, amt) {
      let s = 0;
      return p.map((q, i) => { if (i) s += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); const e = Math.min(1, Math.min(i, p.length - i) / 6); return [q[0] + noise(s * .017, seed + 21) * amt * e, q[1] + noise(s * .017, seed + 33) * amt * e]; });
    }
    line(pts, o = {}) { const seed = this.next(), p = curve(pts, false, o.step); this.stroke(MESS && p.length > 9 ? this.loose(p, seed, MESS * 8) : p, { ...o, seed }); return this; }
    // 닫힌 모양: 채우고 외곽선
    shape(pts, o = {}) {
      const c = this.c, seed = this.next();
      let p = curve(pts, true, o.step), len = 0;
      for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (len > 120) p = this.loose(p, seed, (o.loose ?? 3) + MESS * 8);
      if (o.over === undefined) o = { ...o, over: len > 260 ? (hash(seed + 5) > .45 ? -2 : 4) : 2 };
      if (o.fill !== null) {
        c.fillStyle = o.fill || this.paper; c.beginPath();
        p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]));
        c.closePath(); c.fill();
      }
      if (o.w !== 0) this.stroke(p, { ...o, seed, closed: true });
      return this;
    }
    clip(pts) { const c = this.c; c.beginPath(); curve(pts, true).forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.clip(); return this; }
    ring(x, y, rx, ry = rx, o = {}) {
      const n = o.n || 8, r = o.rot || 0, pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * TAU + r; pts.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); }
      return this.shape(pts, { step: Math.max(1.2, Math.min(5, rx * .3)), ...o });
    }
    dot(x, y, rx, ry = rx, color) {
      const s = this.next() + this.boil * 2.1, c = this.c;
      c.fillStyle = color || this.ink; c.beginPath();
      c.ellipse(x + noise(1, s) * .5, y + noise(2, s) * .5, rx * (1 + noise(3, s) * .08), ry * (1 + noise(4, s) * .08), noise(5, s) * .3, 0, TAU);
      c.fill(); return this;
    }
    // 빗금 음영
    hatch(x, y, w, h, { n = 7, ang = 1.2, lw = 2, a = .8, color } = {}) {
      const c = this.c; c.save(); c.globalAlpha *= a;
      for (let i = 0; i < n; i++) {
        const s = this.next(), t = (i + .5) / n, L = h * (.65 + .5 * hash(s)), px = x + w * (t - .5), py = y + (hash(s + 1) - .5) * h * .25;
        const dx = Math.cos(ang) * L / 2, dy = Math.sin(ang) * L / 2;
        this.stroke(curve([[px - dx, py - dy], [px + 1, py], [px + dx, py + dy]], false, 6), { w: lw, seed: s, taper: .15, color, wob: .6 });
      }
      c.restore(); return this;
    }
    text(str, x, y, size, { font = 'Gaegu', weight = 700, align = 'center', rot = 0, color, stroke, sw = 6 } = {}) {
      const c = this.c, s = this.next() + this.boil * 1.7;
      c.save(); c.translate(x + noise(1, s) * .4, y + noise(2, s) * .4); c.rotate(rot + noise(3, s) * .008);
      c.font = `${weight} ${size}px ${font}, "Apple SD Gothic Neo", sans-serif`; c.textAlign = align; c.textBaseline = 'middle';
      if (stroke) { c.lineJoin = 'round'; c.lineWidth = sw; c.strokeStyle = stroke; c.strokeText(str, 0, 0); }
      c.fillStyle = color || this.ink; c.fillText(str, 0, 0); c.restore(); return this;
    }
  }

  window.Ink = { mess: v => { const o = MESS; if (v !== undefined) MESS = v; return o; }, Pen, curve, noise, hash, lerp, clamp, ease, TAU, INK };
})();
