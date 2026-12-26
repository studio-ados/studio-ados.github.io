/* 망가진 그림체 ----------------------------------------------------------
   wild.js가 '너무 잘 그린 그림'이라면 여기는 '그리다 만 그림'이다. 그림이 안 뜨고, 이목구비가 나가고, 넷이 나눠 그렸는데 하나가 잠수를 탔다.
   그래도 지킬 것: 머리에 얹은 것은 그대로 둔다(누구인지는 알아야 한다). 먹색, 흰색, 회색뿐. 징그러운 것은 안 그린다.
     nofile 엑박 / loose 이목구비 가출 / undone 그리다 맘 / words 글자로 때움
     typed 자판으로 때움 / pixel 화질구지 / team 조별 과제 / melt 녹는 중 / poly 저예산 3D
   쓰는 법은 wild.js와 같다. f는 원래 지으려던 표정, yw는 고개 방향, side면 옆을 보고 서 있다(몸은 원래 몸), mute면 몸에 쓴 글씨를 뺀다
------------------------------------------------------------------------ */
(function () {
  const { hash, noise, lerp, clamp, TAU, curve, INK } = Ink, { brush, fill, rim, arc, HB, BB, torso, both, mx } = Bao.wildKit, WILD = Bao.WILD, WHITE = '#fff', G1 = '#6d6d77', G2 = '#b1b1ba', G3 = '#e6e6eb';
  const SAD = { caught: 1, cry: 1, sob: 1, lie: 1, ouch: 1, dizzy: 1 }, MAD = { stare: 1, angry: 1, sus: 1, sus2: 1 };
  const say = (p, str, x, y, size, { rot = 0, col = INK, align = 'center', font = 'Gaegu, "Apple SD Gothic Neo", sans-serif', weight = 700 } = {}) => { const c = p.c || p; c.save(); c.translate(x, y); c.rotate(rot); c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(str, 0, 0); c.restore(); };
  const ears = (p, o = {}) => both(s => p.dot(72 * s, -62, 27, 26, o.col)), head = p => p.shape(HB.map(([x, y]) => [x, y + 196]));
  const box = (c, x, y, w, h, r = 0) => { c.beginPath(); r ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  const dash = (p, q, closed, { w = 2.6, col = G2, d = [9, 8] } = {}) => { const c = p.c; c.save(); c.setLineDash(d); c.lineWidth = w; c.lineCap = 'round'; c.strokeStyle = col; p.go(p.pts(q, closed, .8), closed); c.stroke(); c.restore(); };
  const oval = (x, y, rx, ry, r = 0, n = 10) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, X = Math.cos(a) * rx, Y = Math.sin(a) * ry; return [x + X * Math.cos(r) - Y * Math.sin(r), y + X * Math.sin(r) + Y * Math.cos(r)]; });
  // 아주 작게 그렸다가 크게 늘리기
  const shrink = (w, h, fn, keep = {}) => { const e = keep.e ||= Art.off(w, h), c = e.getContext('2d'); if (e.width !== Math.ceil(w) || e.height !== Math.ceil(h)) { e.width = Math.ceil(w); e.height = Math.ceil(h); } c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, e.width, e.height); fn(c); return e; }, coarse = (c, e, x, y, w, h) => { c.save(); c.imageSmoothingEnabled = false; c.drawImage(e, x, y, w, h); c.restore(); };

  const c0 = (p, x, y, w, h, r) => { const c = p.c; c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(r); c.fillStyle = WHITE; c.strokeStyle = INK; c.lineWidth = 2.4; box(c, -w / 2, -h / 2, w, h, 5); c.fill(); c.stroke(); c.restore(); }; // 붙임딱지
  const UI = '-apple-system, "Apple SD Gothic Neo", Roboto, "Noto Sans KR", "Noto Sans CJK KR", sans-serif';

  Object.assign(Bao.wildKit, { say, ears, head, box, oval, shrink, coarse, UI });

  Object.assign(WILD, {
    /* 엑박: 얼굴 그림 파일이 안 불러와졌다. 여기만 손그림이 아니라 진짜 고장 난 화면처럼 */
    nofile: {
      bg(c, W, H) { const g = 24; c.save(); c.fillStyle = '#ececf0'; for (let y = 0; y * g < H + g; y++) for (let x = y % 2; x * g < W + g; x += 2) c.fillRect(x * g, y * g, g, g); c.restore(); },
      head(p, { f }) {
        const c = p.c; ears(p); c.save(); c.fillStyle = '#f7f7f9'; box(c, -108, -84, 216, 166); c.fill(); c.lineWidth = 2; c.strokeStyle = '#9a9aa4'; c.stroke();
        // 찢어진 그림 아이콘
        c.translate(-88, -14); c.lineWidth = 2.6; c.lineJoin = 'miter'; c.strokeStyle = '#77777f'; c.fillStyle = WHITE;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(30, 0); c.lineTo(42, 12); c.lineTo(42, 22); c.lineTo(32, 30); c.lineTo(22, 21); c.lineTo(11, 31); c.lineTo(0, 23); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(0, 34); c.lineTo(11, 42); c.lineTo(22, 32); c.lineTo(32, 41); c.lineTo(42, 33); c.lineTo(42, 50); c.lineTo(0, 50); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(30, 0); c.lineTo(30, 12); c.lineTo(42, 12); c.stroke(); c.fillStyle = '#77777f'; c.beginPath(); c.arc(11, 11, 4.4, 0, TAU); c.fill(); c.restore();
        const n = SAD[f] ? '우는얼굴' : MAD[f] ? '화난얼굴' : '맹한얼굴', o = { font: UI, weight: 500, align: 'left', col: '#3a3a41' }; say(p, n + '_최종_', -37, -2, 18.5, o); say(p, '진짜최종.jpg', -37, 22, 18.5, o);
        c.save(); c.fillStyle = INK; box(c, -62, 42, 124, 31, 7); c.fill(); c.restore(); say(p, '이따 다시 시도', 0, 58, 16.5, { font: UI, weight: 600, col: WHITE });
      },
      face() {},
    },

    /* 이목구비 가출: 얼굴은 비었고 눈코입은 짐을 싸서 걸어 나간다. 걸린 범인이면 '면목 없음' */
    loose: {
      bg(c, W, H, x, y, r, t) { const p = new Bao.Crayon(c, { seed: 6 }); for (const [a, b, z] of [[.02, .2, 1], [.6, .27, 1.25], [.72, .5, .8], [-.02, .46, .9], [.3, .1, .7]]) { const X = W * a + noise(t * .8, a * 9) * 8, Y = H * b, k = 70 * z; p.line([[X, Y], [X + k * .6, Y - 3], [X + k * 1.2, Y + 1], [X + k * 1.62, Y - 9 * z], [X + k * 1.5, Y - 24 * z], [X + k * 1.28, Y - 19 * z], [X + k * 1.36, Y - 8 * z]], { w: 3.6, color: '#c9c9d2', wob: .5 }); } },
      face(p, { t, f }) {
        both(s => dash(p, oval(45 * s, -8, 14, 19.5, -s * .62), true)); dash(p, oval(-3, 34, 7, 5.4), true, { d: [5, 6], w: 2.2 }); // 있던 자리
        const c = p.c, sw = Math.sin(t * 5) * .05; c.save(); c.translate(-1, -44); c.rotate(sw - .03); p.line([[0, 0], [-34, 42]], { w: 2.2, wob: .3 }); p.line([[0, 0], [34, 42]], { w: 2.2, wob: .3 }); p.dot(0, 0, 4.2, 4.2);
        p.shape([[-50, 40, 1], [50, 38, 1], [51, 102, 1], [-49, 104, 1]], { w: 3.4, wob: .5 }); const [a, b] = SAD[f] ? ['면목', '없음'] : ['외출 중', '이따 옴']; say(p, a, 1, 58, 31); say(p, b, 1, 86, 31); c.restore();
      },
      over(p, { t }) { // 만화 칸 하나를 끼워 넣는다. 같은 시각, 눈 둘과 코와 입은 짐을 싸서 걸어가는 중
        const c = p.c, q = [[-105, -37, 1], [104, -39, 1], [105, 38, 1], [-103, 39, 1]]; c.save(); c.translate(0, 125); c.rotate(-.02); p.shape(q, { w: 11, color: WHITE, wob: .4 }); p.k -= 7.1; p.shape(q, { w: 3.8, wob: .4 }); c.save(); box(c, -102, -37, 204, 74); c.clip();
        p.line([[-110, 29], [-30, 28], [60, 30], [110, 28]], { w: 2.6, wob: .3 }); const go = (t * 26) % 56; for (let i = 0; i < 5; i++) p.line([[-118 + i * 56 - go + 56, 34], [-104 + i * 56 - go + 56, 34]], { w: 2.4, color: G2, wob: .1 });
        [[-62, 'bag'], [-16, 'eye'], [25, 'nose'], [68, 'mouth']].forEach(([x0, k], i) => {
          const u = t * 8.5 + i * 1.9, S = Math.sin(u), x = x0 + Math.sin(t * 1.1 + i) * 2, y = 1 - Math.abs(S) * 4, leg = (dx, a) => p.line([[x + dx, y + 15], [x + dx + a * 5, 24 - Math.max(0, a) * 5], [x + dx + a * 8, 27 - Math.max(0, a) * 7], [x + dx + a * 8 + 6, 27 - Math.max(0, a) * 7]], { w: 3.6, wob: .2 });
          if (k === 'nose') { leg(-4, S); leg(3, -S); p.dot(x, y + 13, 9, 7); } else if (k === 'mouth') { leg(-7, S); leg(6, -S); p.line([[x - 14, y + 11], [x - 7, y + 16], [x, y + 10, 1], [x + 7, y + 16], [x + 14, y + 11]], { w: 4.2, wob: .3 }); }
          else { if (k === 'bag') { p.line([[x + 12, y - 9], [x - 18, y - 17]], { w: 3.2, wob: .2 }); p.shape(oval(x - 24, y - 8, 10, 10), { w: 2.8, wob: .3 }); for (const [a, b] of [[-27, -11], [-20, -7], [-27, -4]]) p.dot(x + a, y + b, 1.7, 1.7); } leg(-6, S); leg(5, -S); p.dot(x, y, 14, 18, null, .5); p.dot(x + 4, y - 2, 3.4, 3.8, WHITE); }
        }); c.restore(); c.fillStyle = INK; box(c, -106, -41, 58, 20); c.fill(); say(p, '같은 시각', -77, -30.5, 15, { col: WHITE }); c.restore();
      },
    },

    /* 그리다 맘: 왼쪽 반은 순정만화, 오른쪽 반은 밑그림 */
    undone: {
      bg(c, W, H, x, y, r) { c.save(); c.strokeStyle = '#dfdfe5'; c.lineWidth = 1.4; c.beginPath(); for (let i = -14; i <= 14; i++) { c.moveTo(x + i * 26, -10); c.lineTo(x + i * 26, H + 10); } for (let j = -24; j <= 24; j++) { c.moveTo(-10, y + j * 26); c.lineTo(W + 10, y + j * 26); } c.stroke(); c.strokeStyle = '#c3c3cc'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, -10); c.lineTo(x, H + 10); c.moveTo(-10, y + 6); c.lineTo(W + 10, y + 6); c.stroke(); c.restore(); },
      body(p) { const c = p.c; c.save(); box(c, -200, -200, 203, 300); c.clip(); torso(p); c.restore(); c.save(); box(c, 3, -200, 200, 300); c.clip(); p.k = 0; fill(p, BB, WHITE); dash(p, BB, true); dash(p, oval(56, -92, 25, 32), true); dash(p, oval(44, -18, 28, 20), true); dash(p, [[-90, -70], [100, -70]]); c.restore(); },
      head(p, { yw = 0 }) { const c = p.c, m = Bao.yawX(3, -190, yw); c.save(); box(c, -300, -200, 300 + m, 500); c.clip(); ears(p); p.k = 21.3; head(p); c.restore(); c.save(); box(c, m, -200, 300, 500); c.clip(); dash(p, oval(72, -62, 27, 26), true); p.k = 21.3; const q = HB.map(([x, y]) => [x, y + 196]); fill(p, q, WHITE); dash(p, q, true); c.restore(); },
      face(p, { t }) {
        const c = p.c; c.save(); box(c, -200, -120, 203, 260); c.clip(); WILD.rose.face(p, { t }); c.restore();
        c.save(); box(c, 3, -120, 200, 260); c.clip(); dash(p, [[0, -44], [96, -46]]); dash(p, [[0, 58], [100, 55]]); dash(p, oval(47, 4, 36, 40, .1), true); c.restore();
        p.line([[3, -80], [5, -30], [1, 20], [4, 80]], { w: 2.4, color: G1, wob: 1 }); ['여긴', '이따', '그림'].forEach((k, i) => say(p, k, 47 + i, -19 + i * 25, 27, { rot: -.07 }));
      },
    },

    /* 글자로 때움: 그리는 대신 뭐가 있어야 하는지 적었다 */
    words: {
      bg(c, W, H, x, y, r) { const R = Math.hypot(W, H); c.save(); c.translate(x, y); for (let i = 0; i < 26; i++) { const a = (i + .5) / 26 * TAU; c.save(); c.rotate(a); let d = r * (1.3 + (i % 2) * .3); for (let z = 15; d < R * .8; z *= 1.34) { say(c, '집중선', d, 0, z, { align: 'left' }); d += z * 3.1; } c.restore(); } c.restore(); },
      body(p) { const O = { w: 3, wob: 1 }; p.shape(BB, O); say(p, '배', 0, -58, 34); both(s => { p.shape(oval(54 * s, -92, 25, 30), O); say(p, '손', 54 * s, -91, 27, { rot: s * -.12 }); p.shape(oval(44 * s, -16, 29, 20), O); say(p, '발', 44 * s, -15, 26, { rot: s * .06 }); }); },
      head(p) { const O = { w: 3, wob: 1 }; both(s => { p.shape(oval(72 * s, -62, 27, 26), O); say(p, '귀', 76 * s, -70, 24, { rot: s * .3 }); }); p.k = 21.3; p.shape(HB.map(([x, y]) => [x, y + 196]), O); },
      face(p, { t, f, yw }) {
        p.c.translate(-yw * 7, 4 * Math.abs(yw)); p.c.scale(1 - .12 * Math.abs(yw), 1 - .12 * Math.abs(yw)); const sad = SAD[f], how = sad ? '우는' : MAD[f] ? '화난' : '졸린', j = Math.floor(t * 7);
        both(s => { say(p, how, s * 48, -25, 25, { rot: s * -.08 }); say(p, '눈', s * 47 + noise(j, s) * .8, 8, 47, { rot: s * -.1 + noise(j, s + 4) * .02 }); if (sad) for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i / 3 + (s > 0 ? .17 : 0)) % 1; say(p, '눈물', s * 58, 34 + u * 46, 18); } });
        say(p, '코', -1, 30, 25); say(p, how === '화난' ? '꾹 다문 입' : how === '우는' ? '우는 입' : '입', 0, 57, how === '졸린' ? 31 : 25, { rot: .03 });
      },
    },

    /* 자판으로 때움: ㅇㅅㅇ */
    typed: {
      bg(c, W, H, x, y, r, t) { c.save(); c.font = `700 58px ${UI}`; c.textBaseline = 'middle'; c.fillStyle = G3; for (let j = 0; j * 66 < H + 66; j++) { const w = c.measureText('ㅋ').width, dx = (t * 26 * (j % 2 ? 1 : -1)) % w; c.fillText('ㅋ'.repeat(Math.ceil(W / w) + 3), dx - w - (j % 2) * w / 2, j * 66 + 26); } c.restore(); },
      face(p, { t, f, yw }) {
        const c = p.c, z = 62, str = SAD[f] ? 'ㅠㅁㅠ' : MAD[f] ? 'ㅡㅅㅡ' : 'ㅇㅅㅇ'; c.save(); c.font = `600 ${z}px ${UI}`; const w = c.measureText(str).width, k = Math.min(1, (168 - 44 * Math.abs(yw)) / w); c.translate(-8 - yw * 8, 8); c.scale(k, k); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(str, 0, 0); if (t % .9 < .5) c.fillRect(w / 2 + 6, -z * .5, 4, z * .96); c.restore();
      },
    },

    /* 화질구지: 화질이 이렇게까지 나빠도 되나 */
    pixel: {
      keep: {}, back: {},
      bg(c, W, H, x, y, r, t, boil) { const g = 26, w = Math.ceil(W / g) + 1, h = Math.ceil(H / g) + 1, e = shrink(w, h, k => { k.scale(1 / g, 1 / g); Art.focus(k, W, H, x, y, r * 1.35, Math.floor(boil / 3), 34); }, this.back); coarse(c, e, 0, 0, w * g, h * g); },
      body(p, mute, { t, f }) { const g = 13.5, w = 18, h = 23, e = shrink(w, h, k => { k.translate(w / 2, h - .6); k.scale(1 / g, 1 / g); Bao.draw(k, { face: SAD[f] ? 'cry' : 'stare', mark: 'none', lw: 2.4, t: Math.floor(t * 4) / 4, boil: Math.floor(t * 4) }); }, this.keep); coarse(p.c, e, -w / 2 * g, -(h - .6) * g, w * g, h * g); },
      head(p, { t, f, side }) { if (!side) return; const g = 13.5, w = 18, h = 13, e = shrink(w, h, k => { k.translate(w / 2, h - .4); k.scale(1 / g, 1 / g); k.translate(0, 118); Bao.draw(k, { face: SAD[f] ? 'cry' : 'stare', mark: 'none', lw: 2.4, head: 1, armL: 'none', armR: 'none' }); }, this.keep); coarse(p.c, e, -w / 2 * g, 78 - (h - .4) * g, w * g, h * g); },
      face() {},
      over(p, { t }) { // 불러오는 중
        const c = p.c, n = 10, k = Math.floor(t * 12); c.save(); c.translate(0, 118); for (const [q, col] of [[8.4, WHITE], [5.2, INK]]) for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2; c.globalAlpha = col === WHITE ? 1 : .16 + .84 * (((i - k) % n + n) % n) / n; c.fillStyle = col; c.beginPath(); c.arc(Math.cos(a) * 24, Math.sin(a) * 24, q, 0, TAU); c.fill(); } c.restore();
        c.save(); c.fillStyle = INK; box(c, 36, -112, 72, 30, 6); c.fill(); c.restore(); say(p, '144p', 72, -96.5, 21, { font: UI, weight: 700, col: WHITE });
      },
    },

    /* 조별 과제: 넷이 한 칸씩 맡았다. 한 명은 연락이 안 된다 */
    team: {
      Q: [['rose', -1, -1, -2, -1, -.02], ['dark', 1, -1, 3, 2, .035], ['grin', -1, 1, -4, 3, .03], [null, 1, 1, 2, 5, -.03]], cy: 22,
      bg(c, W, H, x, y, r, t, boil) { const Y = y + 22 / 104 * r; for (const [k, sx, sy] of [['rose', -1, -1], ['noir', 1, -1], ['grin', -1, 1], [null, 1, 1]]) { c.save(); box(c, sx < 0 ? -20 : x, sy < 0 ? -20 : Y, sx < 0 ? x + 20 : W - x + 20, sy < 0 ? Y + 20 : H - Y + 20); c.clip(); if (k) WILD[k].bg(c, W, H, x, y, r, t, boil); c.restore(); } c.save(); c.strokeStyle = WHITE; c.lineWidth = 12; c.beginPath(); c.moveTo(x, -10); c.lineTo(x, H + 10); c.moveTo(-10, Y); c.lineTo(W + 10, Y); c.stroke(); c.restore(); },
      body(p, mute) { torso(p); if (!mute) { say(p, '3조', 0, -68, 34); say(p, '과제', 0, -42, 24); } },
      face(p, { t }) {
        const c = p.c, y0 = this.cy; for (const [k, sx, sy, dx, dy, r] of this.Q) { c.save(); c.translate(dx, dy); c.rotate(r); box(c, sx < 0 ? -140 : 2, sy < 0 ? -130 : y0 + 2, 138, sy < 0 ? 128 + y0 : 130); c.clip(); if (k === 'dark') { c.fillStyle = INK; c.fillRect(-140, -130, 300, 300); } if (k) WILD[k].face(p, { t }); else { p.line([[14, 30], [60, 27], [96, 32]], { w: 2, color: G2 }); say(p, '얘', 22, 36, 19, { rot: .05 }); say(p, '잠수 탐', 42, 55, 21, { rot: .04 }); } c.restore(); }
        p.line([[1, -90], [3, -40], [-1, y0], [3, 60], [1, 90]], { w: 7, color: WHITE, wob: .6 }); p.line([[-120, y0 + 2], [-50, y0 - 1], [0, y0 + 2], [60, y0], [120, y0 + 3]], { w: 7, color: WHITE, wob: .6 }); p.line([[1, -90], [3, -40], [0, y0], [3, 60], [1, 90]], { w: 2.2, wob: .6 }); p.line([[-120, y0 + 2], [-50, y0 - 1], [0, y0 + 2], [60, y0], [120, y0 + 3]], { w: 2.2, wob: .6 });
        for (const [x, y, a] of [[-50, y0, .1], [52, y0 + 1, -.12]]) { c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); c.fillStyle = 'rgba(214,214,222,.86)'; box(c, -16, -6, 32, 12); c.fill(); c.restore(); } // 투명 테이프
      },
    },

    /* 녹는 중: 해동된 찹쌀떡처럼 눌러앉는다. 눈도 따로따로 미끄러진다 */
    melt: {
      bg(c, W, H, x, y, r, t) { const p = new Bao.Crayon(c, { seed: 8 }); for (let i = 0; i < 9; i++) { const X = W * (i + .5) / 9, q = []; for (let j = 0; j <= 9; j++) q.push([X + Math.sin(j * 1.35 + t * 3 + i) * 9, H * (.02 + j * .105)]); p.line(q, { w: 4.4, color: '#d9d9e0', wob: .2 }); } },
      body(p, mute, { t }) {
        const d = i => Math.sin(t * 1.5 + i * 1.7) * 3; p.shape([[-60, -130], [60, -130], [92, -84], [110, -50], [140, -30], [166 + d(1), -10], [150, 6], [104, 11], [62, 7], [20, 13], [-30, 9], [-84, 13], [-138, 8], [-168 + d(2), -6], [-146, -26], [-112, -46], [-94, -84]], { wob: .8 });
        for (const [x, y, s] of [[-78, -66, -1], [82, -58, 1]]) p.shape([[x - 16 * s, y - 40], [x + 6 * s, y - 34], [x + 24 * s, y], [x + 22 * s, y + 24 + d(s)], [x + 8 * s, y + 34 + d(s + 1)], [x - 8 * s, y + 22], [x - 18 * s, y - 6]], { fill: p.col, w: 3, wob: .6 });
        p.dot(-46, -9, 33, 12); p.dot(-46, -8, 11, 4.6, WHITE); p.dot(50, -5, 37, 10); p.dot(52, -4, 12, 4, WHITE); if (!mute) { c0(p, -51, -67, 74, 30, -.04); say(p, '냉장 보관', -14, -51.5, 17, { rot: -.04 }); }
      },
      head(p, { t, yw = 0 }) {
        const d = i => Math.sin(t * 1.5 + i * 1.7) * 3.4, c = p.c; c.save(); c.translate(-yw * 12, 0); p.dot(-80, -45, 28, 25); p.shape([[72, -52], [92, -56], [110, -38], [115, -12], [113, 12 + d(3)], [105, 17 + d(3)], [98, 6], [84, -8], [72, -26]], { fill: p.col, w: 3, wob: .5 }); c.restore();
        p.shape([[-4, -64], [40, -60], [74, -42], [96, -12], [106, 20], [118, 50], [124, 76 + d(1)], [112, 93 + d(1)], [92, 88], [78, 78], [60, 84], [48, 104 + d(4)], [36, 110 + d(4)], [24, 100], [8, 84], [-14, 82], [-34, 90 + d(2)], [-52, 94 + d(2)], [-66, 84], [-84, 86], [-104, 100 + d(5)], [-120, 92 + d(5)], [-122, 72], [-112, 44], [-104, 12], [-94, -18], [-72, -45], [-40, -61]], { wob: .7 });
      },
      face(p, { t }) {
        const d = i => Math.sin(t * 1.5 + i * 1.7) * 2.4; p.dot(-46, 4 + d(1), 17, 22, null, .5); p.dot(-41, 2 + d(1), 4, 4.4, WHITE); p.dot(48, 25 + d(3), 18, 23, null, -.35); p.dot(43, 23 + d(3), 4, 4.4, WHITE);
        p.dot(-6, 37 + d(2) * .5, 6.6, 4.6); p.line([[-24, 56], [-14, 63], [-4, 58], [6, 65], [18, 62], [26, 67]], { w: 4, wob: .4 });
      },
      over(p, { t, side }) { if (side) return; const u = (t * .8) % 1; if (u > .25) p.shape([[43, 110 + (u - .25) * (u - .25) * 150, 1], [49, 122 + (u - .25) * (u - .25) * 150], [43, 128 + (u - .25) * (u - .25) * 150], [37, 122 + (u - .25) * (u - .25) * 150]], { w: 2.8, wob: .1 }); }, // 뚝
    },

    /* 저예산 3D: 갑자기 입체. 체험판이라 글자도 안 지워진다 */
    poly: {
      // 면 목록 [점들, 밝기 바탕, 색]. 한 번만 만든다
      mesh() {
        if (this.M) return this.M; const F = [], P = (a, k) => Math.sign(a) * Math.pow(Math.abs(a), k);
        const ball = (cx, cy, cz, rx, ry, rz, n, m, col, k = 1, pear = 0) => { const v = (i, j) => { const a = -Math.PI / 2 + i / m * Math.PI, b = j / n * TAU + .2, C = P(Math.cos(a), k), y = P(Math.sin(a), k); return [cx + rx * C * P(Math.cos(b), k) * (1 + pear * y), cy + ry * y, cz + rz * C * P(Math.sin(b), k)]; }; for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = [v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j)]; if (!i) q.splice(1, 1); if (i === m - 1) q.splice(2, 1); F.push([q, col]); } };
        ball(0, -69, 0, 84, 67, 66, 9, 5, 'w', .84, .12); ball(0, -196, 0, 104, 78, 88, 10, 6, 'w', .84, .05); for (const s of [-1, 1]) { ball(74 * s, -256, 0, 27, 27, 17, 6, 4, 'k'); ball(62 * s, -92, 44, 22, 34, 24, 6, 4, 'k'); ball(45 * s, -16, 40, 28, 20, 40, 6, 4, 'k'); }
        const flat = (x, y, z, q, col) => F.push([q.map(([a, b]) => [x + a, y + b, z]), col, 1]); for (const s of [-1, 1]) { flat(46 * s, -190, 88 + (s > 0 ? 22 : 0), [[-20, 4], [-14, -19], [4, -26], [20, -12], [19, 14], [4, 27], [-14, 22]].map(([a, b]) => [a * s, b]), 'k'); flat(44 * s, -193, 91 + (s > 0 ? 22 : 0), [[-6, -6], [6, -6], [6, 6], [-6, 6]], 'l'); } flat(-1, -136, 90, [[-20, -2.4], [20, -2.4], [20, 2.4], [-20, 2.4]], 'k');
        const a = [0, -154, 108]; for (const q of [[[-10, -160, 86], [10, -160, 86]], [[10, -160, 86], [0, -148, 85]], [[0, -148, 85], [-10, -160, 86]]]) F.push([[...q, a], 'k', 1]); return this.M = F;
      },
      bg(c, W, H, x, y, r) { const hz = y - r * .1; c.save(); c.fillStyle = '#d5d5dc'; c.fillRect(-20, -20, W + 40, H + 40); c.fillStyle = '#c3c3cc'; c.fillRect(-20, hz, W + 40, H); c.strokeStyle = '#e9e9ee'; c.lineWidth = 1.6; c.beginPath(); for (let i = -16; i <= 16; i++) { c.moveTo(x + i * 14, hz); c.lineTo(x + i * 120, H + 40); } for (let i = 0; i < 9; i++) { const Y = hz + (H - hz + 40) * Math.pow(i / 8, 2.1); c.moveTo(-20, Y); c.lineTo(W + 20, Y); } c.stroke(); c.restore(); },
      show(c, a, only) {
        const C = Math.cos(a), S = Math.sin(a), b = .1, cb = Math.cos(b), sb = Math.sin(b), R = ([x, y, z]) => { const X = x * C + z * S, Z = z * C - x * S, y1 = y + 130, Y = y1 * cb + Z * sb, W = Z * cb - y1 * sb, k = 900 / (900 - W); return [X * k, Y * k - 130, W]; }, L = [-.42, -.72, .55], T = { w: [150, 255], k: [18, 92], l: [255, 255] }, list = [];
        for (const [q, col, free] of this.mesh()) { if (only && q[0][1] > -118) continue; const v = q.map(R), u = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], w = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const m = Math.hypot(...n) || 1; n = n.map(e => e / m); if (n[2] < 0) { if (!free) continue; n = n.map(e => -e); } const [lo, hi] = T[col], g = Math.round(lerp(lo, hi, clamp(.28 + .78 * (n[0] * L[0] + n[1] * L[1] + n[2] * L[2])))); list.push([v.reduce((s, e) => s + e[2], 0) / v.length + (free ? 26 : 0), v, `rgb(${g},${g},${Math.min(255, g + 4)})`]); }
        list.sort((p, q) => p[0] - q[0]); c.save(); c.lineJoin = 'round'; c.lineWidth = .9; for (const [, v, col] of list) { c.fillStyle = c.strokeStyle = col; c.beginPath(); v.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.stroke(); } c.restore();
      },
      body(p, mute, { t }) { this.show(p.c, Math.sin(t * 2.2) * .42); },
      head(p, { t, yw, side }) { if (!side) return; const c = p.c; c.save(); c.translate(0, 196); this.show(c, yw * .62 + Math.sin(t * 2.2) * .12, 1); c.restore(); },
      face() {},
      over(p) { const c = p.c; c.save(); c.globalAlpha = .3; for (const [x, y] of [[-46, -30], [40, 36], [-34, 98], [52, 150]]) say(p, '체험판', x, y, 34, { rot: -.5, col: '#4a4a52', font: UI, weight: 800 }); c.restore(); },
    },
  });
})();
