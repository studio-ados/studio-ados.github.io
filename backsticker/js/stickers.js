/* 스티커 --------------------------------------------------------------
   이 세상에서 유일하게 색이 있는 물건 = 파는 물건.
   한 장은 -100..100 칸에 그리고, 칼선(흰 테두리)과 그림자는 자동으로 붙는다.
   새 스티커를 추가하려면 ART에 그림 함수, PACKS에 id를 넣으면 끝.
------------------------------------------------------------------------ */
(function () {
  const TAU = Math.PI * 2;
  const BH = 'Black Han Sans', JUA = 'Jua', GG = 'Gaegu';

  // 그림 도구
  const kit = c => {
    const k = {
      c,
      f(col) { c.fillStyle = col; c.fill(); return k; },
      s(col, w = 6) { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); return k; },
      rr(x, y, w, h, r = 10) { c.beginPath(); c.roundRect(x, y, w, h, r); return k; },
      o(x, y, rx, ry = rx, rot = 0, a = 0, b = TAU) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, a, b); return k; },
      p(pts, close = true) { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); close && c.closePath(); return k; },
      cv(pts, close = false) { return k.p(Ink.curve(pts, close, 4), close); },
      star(x, y, R, r, n, rot = 0) { const a = []; for (let i = 0; i < n * 2; i++) { const t = i / n * Math.PI + rot - Math.PI / 2, q = i % 2 ? r : R; a.push([x + Math.cos(t) * q, y + Math.sin(t) * q]); } return k.p(a); },
      scallop(x, y, r, n, b) { const a = []; for (let i = 0; i <= n * 10; i++) { const t = i / (n * 10) * TAU, q = r + b * Math.abs(Math.sin(t * n / 2)); a.push([x + Math.cos(t) * q, y + Math.sin(t) * q]); } return k.p(a); },
      heart(x, y, s) { c.beginPath(); c.moveTo(x, y + s * .92); c.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .95, y - s * 1.1, x, y - s * .4); c.bezierCurveTo(x + s * .95, y - s * 1.1, x + s * 1.5, y - s * .1, x, y + s * .92); c.closePath(); return k; },
      t(str, x, y, size, col, { font = BH, w = 400, st, sw = 10, rot = 0, al = 'center', sx = 1 } = {}) {
        c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, 1); c.font = `${w} ${size}px "${font}", "Apple SD Gothic Neo", sans-serif`; c.textAlign = al; c.textBaseline = 'middle';
        if (st) { c.lineJoin = 'round'; c.lineWidth = sw; c.strokeStyle = st; c.strokeText(str, 0, 0); }
        c.fillStyle = col; c.fillText(str, 0, 0); c.restore(); return k;
      },
      g(x0, y0, x1, y1, ...cols) { const g = c.createLinearGradient(x0, y0, x1, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; },
      rg(x, y, r, ...cols) { const g = c.createRadialGradient(x, y, 0, x, y, r); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; },
      in(fn) { c.save(); c.clip(); fn(); c.restore(); return k; },
      rot(a, fn) { c.save(); c.rotate(a); fn(); c.restore(); return k; },
      bar(x, y, w, h, col = '#111') { let q = x; for (let i = 0; q < x + w; i++) { const b = [3, 1.6, 4.4, 2, 1.6, 3.4][i % 6]; c.fillStyle = col; c.fillRect(q, y, Math.min(b, x + w - q), h); q += b + [2, 3.2, 1.8, 2.6][i % 4]; } return k; },
    };
    return k;
  };

  const ART = {
    /* ==== 기본 낙서 ==== */
    babo: ['바보', k => k.rot(-.05, () => {
      k.p([[-72, -66], [72, -70], [74, 48], [50, 74], [-74, 72]]).f('#ffe14d'); k.p([[74, 48], [48, 50], [50, 74]]).f('#e5bd2a');
      k.t('바보', 0, 2, 84, '#e6212f', { font: GG, w: 700, sx: 1.05, st: '#e6212f', sw: 5 }); k.cv([[-52, 44], [-10, 38], [24, 44], [40, 38]]).s('#e6212f', 6);
      k.rot(-.06, () => k.rr(-30, -86, 60, 26, 2).f('rgba(120,216,200,.85)'));
    })],
    merong: ['메롱', k => {
      k.o(0, -4, 78, 74).f(k.rg(-20, -36, 120, '#ffd0dd', '#ff9dba')); k.o(-46, 14, 14, 9).f('#ff7fa6'); k.o(46, 14, 14, 9).f('#ff7fa6');
      k.cv([[-46, -26], [-28, -15], [-46, -6]]).s('#3a1220', 8); k.o(32, -16, 9, 11).f('#3a1220'); k.o(35, -20, 3.4).f('#fff');
      k.cv([[-32, 18], [0, 27], [32, 18]]).s('#3a1220', 7); k.p(Ink.curve([[-18, 25], [18, 25], [20, 58], [0, 72], [-20, 58]], true)).f('#f2264f').s('#3a1220', 6); k.cv([[0, 30], [0, 52]]).s('#b81238', 4);
    }],
    poop: ['응가', k => {
      const b = '#a9673a', d = '#8a4f28';
      k.o(0, 44, 78, 32).f(d); k.o(0, 38, 78, 30).f(b); k.o(0, 6, 58, 27).f(d); k.o(0, 0, 58, 26).f(b); k.o(2, -30, 36, 22).f(d);
      k.p(Ink.curve([[-34, -34], [-16, -58], [4, -84, 1], [14, -76], [20, -58], [36, -34], [0, -16]], true)).f(b); k.cv([[-20, -40], [-6, -56], [4, -70]]).s('#cf9163', 6);
      k.o(-24, 12, 12, 14).f('#fff'); k.o(24, 12, 12, 14).f('#fff'); k.o(-21, 14, 6, 7).f('#2a130a'); k.o(27, 14, 6, 7).f('#2a130a'); k.cv([[-18, 40], [0, 50], [18, 40]]).s('#2a130a', 7);
    }],
    zero: ['0점', k => k.rot(.05, () => {
      k.rr(-66, -78, 132, 156, 5).f('#fff'); for (let y = -44; y < 76; y += 20) k.p([[-66, y], [66, y]], false).s('#cfe2f7', 2.4); k.p([[-46, -78], [-46, 78]], false).s('#ffc2c8', 2.4);
      k.cv([[4, -52], [-32, -24], [-26, 28], [8, 36], [36, 4], [26, -42], [-6, -54], [-16, -50]]).s('#e6212f', 13); k.t('점', 45, 32, 42, '#e6212f', { font: GG, w: 700, st: '#e6212f', sw: 3 });
      k.cv([[-46, 54], [0, 50], [48, 55]]).s('#e6212f', 6); k.cv([[-40, 65], [2, 62], [42, 66]]).s('#e6212f', 6);
    })],
    stamp: ['참 잘했어요', k => k.rot(-.12, () => {
      const b = '#4a35d6'; k.scallop(0, 0, 70, 12, 14).f('#f1eeff'); k.scallop(0, 0, 70, 12, 14).s(b, 7); k.o(0, 0, 57).s(b, 4);
      k.t('참 잘', 0, -17, 40, b); k.t('했어요', 0, 20, 36, b); k.star(0, -45, 9, 4, 5).f(b); k.star(-22, 47, 7, 3, 5).f(b); k.star(22, 47, 7, 3, 5).f(b);
    })],
    culprit: ['얘가 그랬음', k => {
      k.p([[0, -86], [58, -30], [30, -30], [30, 2], [84, 2], [84, 74], [-84, 74], [-84, 2], [-30, 2], [-30, -30], [-58, -30]]).f('#ff5a1f').s('#ff5a1f', 8);
      k.t('범인', 0, -28, 32, '#fff'); k.t('얘가 그랬음', 0, 40, 34, '#fff', { sx: .93 });
    }],

    /* ==== 마트 털이 ==== */
    oneone: ['1+1', k => { k.star(0, 0, 92, 74, 18).f('#ff1f3d'); k.o(0, 0, 66).f('#ffe500'); k.t('1+1', 0, -8, 68, '#ff1f3d', { sx: .92 }); k.rr(-46, 28, 92, 24, 12).f('#ff1f3d'); k.t('같이 데려가', 0, 41, 18, '#fff'); }],
    half: ['마감세일', k => k.rot(-.06, () => {
      k.rr(-88, -62, 176, 124, 10).f('#ffe500'); k.rr(-88, -62, 176, 38, [10, 10, 0, 0]).f('#ff1f3d'); k.t('마 감 세 일', 0, -42, 28, '#fff');
      k.t('50', -26, 14, 80, '#ff1f3d'); k.t('%', 44, 2, 48, '#ff1f3d'); k.t('할인', 47, 34, 22, '#111'); k.t('지금 안 데려가면 폐기', 0, 52, 13, '#111', { font: JUA });
    })],
    korea: ['국내산', k => { k.o(0, 0, 90, 66).f('#128a3e'); k.o(0, 0, 80, 56).s('#fff', 3.4); k.t('국내산', 0, -6, 52, '#fff'); k.t('순도 100% 진상', 0, 32, 17, '#ffe96b', { font: JUA }); k.p(Ink.curve([[0, -36], [-14, -46], [-30, -40], [-14, -32]], true)).f('#8fe36a'); k.p(Ink.curve([[0, -36], [14, -46], [30, -40], [14, -32]], true)).f('#8fe36a'); }],
    expired: ['유통기한', k => k.rot(.04, () => {
      k.rr(-86, -56, 172, 112, 6).f('#fff'); k.t('유통기한', -74, -36, 22, '#111', { al: 'left' }); k.t('어제까지', 0, 0, 48, '#ee1c2e', { sx: .98 }); k.bar(-74, 32, 58, 16); k.t('반값도 아까움', 76, 41, 14, '#111', { al: 'right', font: JUA });
      k.p([[-86, 24], [86, 24]], false).s('#ddd', 2);
    })],
    fragile: ['취급주의', k => k.rot(-.04, () => {
      k.rr(-88, -58, 176, 116, 8).f('#ff3b2f'); k.rr(-80, -50, 160, 100, 5).s('#fff', 3.4);
      k.p([[-66, -34], [-26, -34], [-30, -6], [-43, 4], [-43, 26], [-30, 32], [-62, 32], [-49, 26], [-49, 4], [-62, -6]]).f('#fff'); k.p([[-50, -34], [-42, -22], [-52, -14], [-44, -2]], false).s('#ff3b2f', 3.6);
      k.t('취급주의', 25, -13, 31, '#fff', { sx: .88 }); k.t('유리멘탈', 25, 23, 28, '#ffe500', { sx: .9 });
    })],
    refund: ['반품', k => k.rot(-.18, () => { const r = '#e01f33'; k.o(0, 0, 82).f('#fff3f3'); k.o(0, 0, 80).s(r, 8); k.o(0, 0, 66).s(r, 3); k.rr(-94, -25, 188, 50, 6).f('#fff3f3').s(r, 7); k.t('반 품', 0, 2, 48, r); k.t('사유', 0, -44, 20, r); k.t('단순변심', 0, 45, 20, r); })],

    /* ==== 집에 가고 싶어 ==== */
    home: ['집 보내줘', k => k.rot(-.05, () => { // 피켓
      k.rr(-8, 24, 16, 74, 5).f('#d9a066').s('#9a6636', 3); k.rr(-86, -86, 172, 120, 10).f('#fff').s('#e6212f', 8);
      k.p([[-36, -52], [0, -77], [36, -52]]).f('#e6212f').s('#e6212f', 6); k.rr(-26, -56, 52, 33, 3).f('#e6212f'); k.t('집', 0, -40, 29, '#fff'); k.t('보내줘!', 0, 9, 45, '#e6212f', { sx: .98 });
    })],
    snooze: ['5분만', k => { // 알람 시계
      k.p([[-36, 52], [-54, 80]], false).s('#17171a', 12); k.p([[36, 52], [54, 80]], false).s('#17171a', 12); k.o(-44, -58, 26, 19, -.7).f('#ff5a4f').s('#17171a', 6); k.o(44, -58, 26, 19, .7).f('#ff5a4f').s('#17171a', 6); k.p([[0, -62], [0, -82]], false).s('#17171a', 9);
      k.o(0, 4, 68).f('#ffd23f').s('#17171a', 7); k.o(0, 4, 53).f('#fff'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; if (i % 3) k.o(Math.sin(a) * 45, 4 - Math.cos(a) * 45, 2.4).f('#17171a'); } k.t('5분만', 0, 7, 41, '#17171a', { sx: .9 });
      k.t('더', 0, 38, 20, '#ff5a4f'); k.t('z', 78, -76, 40, '#2458e6', { rot: -.2 });
    }],
    charge: ['충전 중', k => { // 대나무로 된 배터리
      k.p(Ink.curve([[30, -58], [52, -92], [84, -92, 1], [66, -62]], true)).f('#4fb548'); k.p(Ink.curve([[22, -58], [6, -88], [16, -98, 1], [36, -74]], true)).f('#79cc5f');
      k.rr(78, -34, 18, 36, 7).f('#2f7d32'); k.rr(-90, -58, 172, 84, 20).f('#dff3c4').s('#2f7d32', 9); k.rr(-79, -47, 20, 62, 8).f('#ff3b2f'); for (const x of [-36, 24]) k.cv([[x, -53], [x + 5, -16], [x, 21]]).s('#a5d182', 6);
      k.t('3%', 14, -14, 62, '#17171a', { sx: 1.02 }); k.rr(-64, 34, 128, 44, 22).f('#2f7d32'); k.t('충전 중', 0, 57, 32, '#fff');
    }],
    dnd: ['깨우지 마시오', k => k.rot(.05, () => { // 방문 고리에 거는 것
      k.rr(-60, -94, 120, 188, 20).f('#2a2f86'); k.rr(-52, -26, 104, 112, 13).s('#ffe95c', 3); k.c.save(); k.c.globalCompositeOperation = 'destination-out'; k.o(0, -58, 25).f('#000'); k.p([[0, -58], [72, -84], [72, -70], [0, -44]]).f('#000'); k.c.restore();
      k.o(-24, 0, 17).f('#ffd83d'); k.o(-16, -5, 15).f('#2a2f86'); k.t('zZ', 20, 0, 30, '#fff', { rot: -.1 }); k.t('깨우지', 0, 36, 35, '#ffe95c'); k.t('마시오', 0, 68, 35, '#ffe95c');
    })],
    bite: ['건들면 뭄', k => {
      k.p([[0, -82], [84, 58], [-84, 58]]).s('#17171a', 20).f('#17171a'); k.p([[0, -72], [74, 54], [-74, 54]]).f('#ffd500');
      k.o(-20, -10, 7, 9).f('#17171a'); k.o(20, -10, 7, 9).f('#17171a'); k.p([[-34, -28], [-12, -20]], false).s('#17171a', 6); k.p([[34, -28], [12, -20]], false).s('#17171a', 6);
      k.p([[-46, 10], [46, 10], [36, 40], [-36, 40]]).f('#17171a'); const z = []; for (let i = 0; i <= 8; i++) z.push([-43 + i * 10.75, i % 2 ? 25 : 11]); k.p(z).f('#fff'); const q = []; for (let i = 0; i <= 6; i++) q.push([-34 + i * 11.3, i % 2 ? 27 : 40]); k.p(q).f('#fff');
      k.rr(-76, 60, 152, 34, 8).f('#17171a'); k.t('건들면 뭄', 0, 78, 27, '#ffd500');
    }],
    closed: ['영업 종료', k => { // 가게 문에 거는 팻말
      k.p([[-62, -44], [0, -88], [62, -44]], false).s('#8a5a2b', 7); k.o(0, -88, 9).f('#c9ccd6').s('#6d7280', 3); k.rr(-92, -48, 184, 116, 14).f('#7a4526'); k.rr(-82, -38, 164, 96, 9).s('#e9c79a', 4);
      k.t('영업 종료', 0, 0, 44, '#fff3dc', { sx: .95 }); k.t('오늘 할 말 다 함', 0, 37, 20, '#ffd08a', { font: JUA });
    }],

    /* ==== 팩트폭격 ==== */
    seize: ['압류', k => k.rot(.05, () => { k.rr(-58, -88, 116, 176, 4).f('#e3162b'); k.rr(-50, -80, 100, 160, 2).s('#17171a', 4); k.t('압', 0, -40, 66, '#17171a'); k.t('류', 0, 22, 66, '#17171a'); k.t('사유: 귀여움 체납', 0, 65, 12.5, '#17171a', { font: JUA }); })],
    nodap: ['노답', k => { k.rr(-84, -58, 168, 116, 16).f('#2d49ff'); k.rr(-72, -46, 144, 40, 8).f('#fff'); k.t('Q. 얘는 왜 이래요?', 0, -25, 17, '#2d49ff', { font: JUA }); k.t('A.', -56, 24, 34, '#ffe500'); k.t('노답', 16, 24, 56, '#fff'); k.rot(.03, () => k.o(18, 24, 62, 30).s('#ff3355', 6)); }],
    unread: ['읽씹 상습범', k => { // 답장 안 오는 말풍선
      k.rr(-88, -82, 122, 58, 26).f('#ffe14d'); k.p([[-68, -36], [-84, -8], [-40, -28]]).f('#ffe14d'); k.t('뭐 해?', -27, -52, 34, '#17171a'); k.rr(-6, -20, 96, 32, 16).f('#fff').s('#c9ccd6', 3); k.t('읽음 3일 전', 42, -3, 17.5, '#5b616b', { font: JUA });
      k.rot(-.04, () => { k.rr(-94, 20, 188, 58, 8).f('#e6212f'); k.rr(-88, 26, 176, 46, 5).s('#fff', 2.6); k.t('읽씹 상습범', 0, 50, 37, '#fff', { sx: .92 }); });
    }],
    almost: ['거의 다 옴', k => { k.rr(-90, -56, 180, 72, 26).f('#19c7b1'); k.p([[-66, 8], [-84, 40], [-36, 14]]).f('#19c7b1'); k.t('거의 다 왔어!!', 0, -18, 30, '#fff', { sx: .96 }); k.rr(-16, 26, 102, 36, 18).f('#e9ecef'); k.t('(아직 집임)', 35, 45, 19, '#5b616b', { font: JUA }); }],
    lost: ['눈치를 찾습니다', k => k.rot(-.05, () => { // 전봇대에 붙은 전단지. 아래는 뜯어 가는 번호
      const P = [[-68, -92], [68, -92], [68, 92]]; for (let i = 5; i-- > 0;) { const x = -68 + i * 27.2; P.push([x + 27.2, i === 3 ? 58 : 92], [x + 1.5, i === 3 ? 58 : 92], [x + 1.5, 58]); } k.p(P).f('#fffdf6'); for (let i = 0; i < 5; i++) if (i !== 3) { k.p([[-68 + i * 27.2 + 14, 66], [-68 + i * 27.2 + 14, 86]], false).s('#b9bec9', 4); } k.p([[-68, 58], [68, 58]], false).s('#d5d8e0', 2.4);
      k.rr(-68, -92, 136, 42, 0).f('#e6212f'); k.t('찾습니다', 0, -69, 31, '#fff'); k.t('눈치', 0, -11, 66, '#17171a', { sx: .98 }); k.t('본 사람 없음', 0, 38, 20, '#e6212f', { font: JUA }); k.rot(-.05, () => k.rr(-24, -106, 48, 22, 2).f('rgba(255,214,102,.9)'));
    })],
    clown: ['오늘의 광대', k => {
      for (const [x, y, q] of [[-66, -20, '#ff3355'], [-62, 12, '#ffb300'], [-50, -50, '#8e4dff'], [66, -20, '#2fb5ff'], [62, 12, '#33c95b'], [50, -50, '#ff7a1a']]) k.o(x, y, 25).f(q);
      k.o(0, -2, 60).f('#fff6ea'); k.p([[0, -96], [26, -46], [-26, -46]]).f('#ff3355'); k.o(0, -96, 8).f('#ffe500'); k.star(-22, -14, 15, 7, 4).f('#2458e6'); k.star(22, -14, 15, 7, 4).f('#2458e6'); k.o(-22, -14, 5).f('#17171a'); k.o(22, -14, 5).f('#17171a');
      k.o(0, 6, 15).f('#ff2440'); k.o(-5, 1, 4.4).f('#ff9aa8'); k.cv([[-34, 20], [0, 44], [34, 20]]).s('#ff2440', 11); k.rr(-70, 56, 140, 34, 17).f('#8e4dff'); k.t('오늘의 광대', 0, 74, 24, '#fff');
    }],

    /* ==== 주접 대잔치 ==== */
    guilty: ['귀여워서 유죄', k => { k.heart(0, 2, 66).f(k.g(0, -60, 0, 70, '#ff6aa9', '#ff2f7c')); k.t('귀여워서', 0, -18, 31, '#fff'); k.t('유죄', 0, 20, 46, '#fff'); k.o(-52, 66, 18).s('#8f96a3', 8); k.o(52, 66, 18).s('#8f96a3', 8); for (const x of [-24, -8, 8, 24]) k.o(x, 72, 9, 5).s('#8f96a3', 5); }],
    treasure: ['국보', k => {
      const g = k.g(-70, -80, 70, 80, '#fff1a8', '#f2b705', '#fff0a0', '#d18f00'); k.star(0, 0, 92, 82, 24).f(g); k.o(0, 0, 70).f('#b3001e'); k.o(0, 0, 70).s('#ffe27a', 5); k.o(0, 0, 60).s('#ffe27a', 2);
      k.t('국보', 0, 0, 56, '#ffe27a'); k.t('대한민국', 0, -38, 15, '#ffe27a', { font: JUA }); k.t('제 1 호', 0, 38, 18, '#ffe27a', { font: JUA });
    }],
    love: ['사랑해', k => { k.rot(-.08, () => { k.heart(0, 4, 72).f(k.rg(-22, -32, 130, '#ff7485', '#f5142f', '#c4001d')); k.c.globalAlpha = .7; k.cv([[-58, -18], [-52, -38], [-34, -46]]).s('#fff', 9); k.c.globalAlpha = 1; k.t('사랑해', 0, 0, 47, '#fff', { font: GG, w: 700, st: '#fff', sw: 3.6 }); }); }],
    earth: ['지구 뿌셔', k => { // 너무 귀여우면 하는 말
      k.o(0, -16, 72).f(k.rg(-24, -46, 130, '#7fd8ff', '#2f8dff')); k.o(0, -16, 72).in(() => { k.p(Ink.curve([[-80, -60], [-44, -72], [-22, -52], [-34, -30], [-58, -28], [-78, -8]], true)).f('#58c457'); k.p(Ink.curve([[26, -92], [62, -74], [80, -34], [56, -36], [40, -56], [22, -66]], true)).f('#58c457'); k.p(Ink.curve([[20, 60], [34, 24], [62, 18], [84, 30], [70, 66]], true)).f('#58c457'); });
      k.p([[10, -94], [-8, -66], [12, -54], [-4, -36]], false).s('#fff', 13); k.p([[10, -94], [-8, -66], [12, -54], [-4, -36]], false).s('#17171a', 6); k.p([[-46, -24], [-28, -14], [-46, -4]], false).s('#17171a', 7); k.p([[46, -24], [28, -14], [46, -4]], false).s('#17171a', 7); k.o(0, 6, 9, 11).f('#17171a'); k.o(-52, 10, 10, 6).f('#ff8fb8'); k.o(52, 10, 10, 6).f('#ff8fb8');
      k.p([[-94, 34], [94, 34], [82, 59], [94, 84], [-94, 84], [-82, 59]]).f('#ff2f7c'); k.t('지구 뿌셔', 0, 60, 40, '#fff', { sx: .98 });
    }],
    angel: ['천사임', k => {
      for (const s of [-1, 1]) k.p(Ink.curve([[24 * s, 26], [36 * s, -28], [74 * s, -54], [96 * s, -34], [88 * s, -14, 1], [94 * s, 2], [80 * s, 12, 1], [82 * s, 28], [62 * s, 32, 1], [50 * s, 46]], true)).f('#d9efff').s('#7dbdf0', 4);
      k.o(0, 12, 50, 46).f('#fff').s('#7dbdf0', 4); k.t('천사', 0, 0, 35, '#3a8fd6'); k.t('확실함', 0, 31, 18, '#3a8fd6', { font: JUA }); k.o(0, -58, 34, 12).s('#ffcf33', 10);
    }],
    flower: ['꽃길만', k => {
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; k.o(Math.cos(a) * 50, Math.sin(a) * 50 - 10, 25, 18, a).f(i % 2 ? '#ff9ed2' : '#ffb9e0'); } k.o(0, -10, 36).f('#ffd83d'); k.o(-12, -16, 4.6, 6).f('#5b3a00'); k.o(12, -16, 4.6, 6).f('#5b3a00'); k.cv([[-14, -2], [0, 8], [14, -2]]).s('#5b3a00', 5); k.o(-22, -4, 6, 4).f('#ff9b6b'); k.o(22, -4, 6, 4).f('#ff9b6b');
      k.p([[-84, 52], [84, 52], [74, 68], [84, 86], [-84, 86], [-74, 68]]).f('#7a4bff'); k.t('꽃길만 걸어', 0, 70, 27, '#fff');
    }],

    /* ==== 플렉스 (홀로그램) ==== */
    crown: ['왕관', k => { const g = k.g(-80, -50, 80, 60, '#fff3a6', '#ffc300', '#ffeb80', '#e08e00'); k.p([[-80, -44], [-44, -6], [0, -76], [44, -6], [80, -44], [64, 56], [-64, 56]]).s('#a86400', 8).f(g); k.rr(-66, 38, 132, 26, 6).f('#ffb300').s('#a86400', 5); k.o(-80, -48, 11).f('#ff3d78'); k.o(0, -80, 13).f('#37b8ff'); k.o(80, -48, 11).f('#ff3d78'); k.p([[0, 0], [15, 16], [0, 34], [-15, 16]]).f('#ff2456'); for (const x of [-42, 0, 42]) k.o(x, 51, 6).f('#fff'); }],
    vip: ['VIP', k => { k.p(Ink.curve([[-92, -48, 1], [92, -48, 1], [92, -14, 1], [80, 0], [92, 14, 1], [92, 48, 1], [-92, 48, 1], [-92, 14, 1], [-80, 0], [-92, -14, 1]], true)).f('#17171a'); const g = k.g(-60, -30, 60, 30, '#fff3b0', '#f5b700', '#fff0a0'); k.rr(-76, -38, 152, 76, 4).s('#f5b700', 2.6); k.t('VIP', 0, -7, 60, g, { sx: 1.2 }); k.t('줄 안 섬', 0, 27, 15, '#ffe27a', { font: JUA }); }],
    genuine: ['정품', k => { k.scallop(0, 0, 76, 28, 6).f(k.g(-70, -70, 70, 70, '#f7f9fc', '#b9c4d6', '#ffffff', '#a9b3c9', '#eef2f8')); k.o(0, 0, 66).s('#6f7b93', 3); k.t('정품', 0, 4, 58, '#2b3550'); k.t('짝퉁 주의', 0, -38, 15, '#2b3550', { font: JUA }); k.t('No. 0001', 0, 42, 17, '#2b3550', { font: JUA }); }],
    gem: ['다이아', k => { const P = [[-50, -58], [50, -58], [86, -16], [0, 84], [-86, -16]]; k.p(P).s('#3a6bd8', 8).f(k.g(-80, -60, 80, 80, '#c9f6ff', '#6fd0ff', '#b9a4ff')); k.p([[-50, -58], [-28, -16], [-86, -16]]).f('#e9fdff'); k.p([[50, -58], [28, -16], [86, -16]]).f('#8fc4ff'); k.p([[-50, -58], [0, -58], [-28, -16]]).f('#a8ecff'); k.p([[0, -58], [28, -16], [-28, -16]]).f('#ffffff'); k.p([[0, -58], [50, -58], [28, -16]]).f('#c8e4ff'); k.p([[-28, -16], [28, -16], [0, 84]]).f('#a9deff'); k.p([[28, -16], [86, -16], [0, 84]]).f('#8d9bff'); k.star(-58, -70, 18, 5, 4).f('#fff'); k.star(66, 40, 15, 4, 4).f('#fff'); }],
    bank: ['잔고 있음', k => k.rot(-.05, () => { k.rr(-84, -56, 168, 116, 10).f('#ff4f9a'); k.rr(-84, -56, 168, 116, 10).in(() => { k.o(70, -50, 60).f('#ff7ab4'); k.o(-70, 66, 46).f('#ff7ab4'); }); k.rr(-70, -42, 140, 30, 6).f('#fff'); k.t('통장 이름: 나', 0, -26, 17, '#d11e68', { font: JUA }); k.t('잔고 있음', 0, 22, 42, '#fff'); k.t('자랑 맞음', 0, 49, 13, '#ffe0ee', { font: JUA }); })],
    hero: ['주인공', k => { k.p([[-38, 34], [-58, 94], [-30, 82], [-14, 96], [-4, 50]]).f('#2458e6'); k.p([[38, 34], [58, 94], [30, 82], [14, 96], [4, 50]]).f('#1a43b8'); k.scallop(0, -10, 66, 16, 10).f('#2f6bff'); k.o(0, -10, 54).f('#fff'); k.o(0, -10, 54).s('#ffcf33', 5); k.t('오늘의', 0, -32, 22, '#2458e6', { font: JUA }); k.t('주인공', 0, 1, 34, '#2458e6'); }],
  };

  // 팩: 색은 뒷판 색. pay: free(기본) / rice(밥풀 price개) / shop(스토어에서 산다. 값은 스토어가 알려준다)
  const PACKS = [
    { id: 'basic', name: '기본 낙서', copy: '처음부터 다 갖고 있음', bg: '#ffffff', ink: '#17171a', items: ['babo', 'merong', 'poop', 'zero', 'stamp', 'culprit'], price: 0, pay: 'free' },
    { id: 'mart', name: '마트 털이', copy: '친구를 매대에 올려보자', bg: '#ffe95c', ink: '#17171a', items: ['oneone', 'half', 'korea', 'expired', 'fragile', 'refund'], price: 300, pay: 'rice' },
    { id: 'home', name: '집에 가고 싶어', copy: '집이어도 가고 싶음', bg: '#9fe0ff', ink: '#17171a', items: ['home', 'snooze', 'charge', 'dnd', 'bite', 'closed'], pay: 'shop' },
    { id: 'fact', name: '팩트폭격', copy: '맞는 말만 골라 담음', bg: '#ff9f80', ink: '#17171a', items: ['seize', 'nodap', 'unread', 'almost', 'lost', 'clown'], pay: 'shop' },
    { id: 'fan', name: '주접 대잔치', copy: '놀리는 척 고백하기', bg: '#ffc4e1', ink: '#17171a', items: ['guilty', 'treasure', 'love', 'earth', 'angel', 'flower'], pay: 'shop' },
    { id: 'flex', name: '플렉스', copy: '전부 홀로그램. 내 얼굴에 붙이는 용', bg: '#d9ccff', ink: '#17171a', items: ['crown', 'vip', 'genuine', 'gem', 'bank', 'hero'], pay: 'shop', holo: true },
  ];
  const packOf = {}; PACKS.forEach(p => p.items.forEach(i => packOf[i] = p));
  const NOTE_COL = ['#ffe14d', '#ffb3cf', '#b6f0c2', '#a9dcff'];

  /* ---- 한 장 굽기: 칼선 + 그림자까지 넣어서 캐시 ---- */
  const cache = new Map();
  const mk = (w, h = w) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e; };
  function paintNote(k, text) { // 직접 쓰는 쪽지: '글자|색번호'
    const [str, n] = text.split('|'), col = NOTE_COL[(+n || 0) % 4];
    k.rot(-.04, () => {
      k.p([[-74, -70], [74, -72], [76, 50], [54, 76], [-76, 74]]).f(col); k.p([[76, 50], [52, 52], [54, 76]]).f('rgba(0,0,0,.16)');
      const L = str.length <= 3 ? [str] : str.includes(' ') ? str.split(' ').reduce((a, w) => { const l = a[a.length - 1]; (l + ' ' + w).trim().length <= 5 ? a[a.length - 1] = (l + ' ' + w).trim() : a.push(w); return a; }, ['']).slice(0, 3) : str.match(/.{1,4}/g).slice(0, 3);
      const m = Math.max(...L.map(l => l.length)), z = Math.min(72, 150 / Math.max(m, 1.6), 130 / L.length);
      L.forEach((l, i) => k.t(l, 0, (i - (L.length - 1) / 2) * z * 1.02, z, '#17171a', { font: GG, w: 700, st: '#17171a', sw: z * .045 }));
    });
  }
  function bake(id, px) {
    const key = id + '@' + px; let b = cache.get(key); if (b) return b; const mess = Ink.mess(); if (mess) Bao.rough(0); // 화면이 망가지는 중이어도 스티커는 멀쩡하게
    const S = px, a = mk(S), c = a.getContext('2d'), u = S / 240;
    c.translate(S / 2, S / 2); c.scale(u, u); c.lineJoin = 'round';
    const note = id.startsWith('note:'); note ? paintNote(kit(c), id.slice(5)) : ART[id][1](kit(c));
    const m = mk(S), d = m.getContext('2d'), R = (note ? 0 : 7) * u; // 흰 칼선
    if (R) { for (let i = 0; i < 28; i++) { const t = i / 28 * TAU; d.drawImage(a, Math.cos(t) * R, Math.sin(t) * R); } } else d.drawImage(a, 0, 0);
    const back = mk(S), e = back.getContext('2d'); e.drawImage(m, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = '#fff'; e.fillRect(0, 0, S, S);
    b = mk(S); const g = b.getContext('2d');
    g.save(); g.shadowColor = 'rgba(20,20,30,.34)'; g.shadowBlur = 6 * u; g.shadowOffsetX = 1.5 * u; g.shadowOffsetY = 4 * u; g.drawImage(back, 0, 0); g.restore();
    g.drawImage(a, 0, 0);
    b.back = back; b.holo = !note && !!packOf[id]?.holo;
    if (mess) Bao.rough(mess); cache.set(key, b); return b;
  }
  const size = px => px <= 150 ? 144 : px <= 300 ? 288 : 520; // 실제로 보이는 픽셀에 맞춰 굽는다

  /* 그리기. w = 화면에서의 한 변 길이, t = 홀로그램 흐름 */
  let tmp;
  function draw(c, id, x, y, w, rot = 0, { t = 0, scale = 1, alpha = 1, px } = {}) {
    if (!ART[id] && !id.startsWith('note:')) return;
    const m = c.getTransform(), b = bake(id, px || size(w * scale * Math.hypot(m.a, m.b)));
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(scale, scale); c.globalAlpha *= alpha;
    if (b.holo) c.drawImage(holo(b, t + x * .004), -w / 2, -w / 2, w, w); else c.drawImage(b, -w / 2, -w / 2, w, w);
    c.restore();
  }
  function holo(b, t) {
    const S = b.width; if (!tmp || tmp.width < S) tmp = mk(S); if (tmp.width !== S) { tmp.width = tmp.height = S; }
    const g = tmp.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, S, S); g.drawImage(b, 0, 0); g.globalCompositeOperation = 'source-atop';
    const p = ((t * .22) % 1 + 1) % 1, q = g.createLinearGradient(-S + p * S * 2, 0, p * S * 2, S);
    [['0', 'rgba(255,60,170,0)'], ['.3', 'rgba(255,70,180,.42)'], ['.42', 'rgba(255,235,70,.42)'], ['.5', 'rgba(255,255,255,.85)'], ['.58', 'rgba(70,255,220,.42)'], ['.7', 'rgba(90,120,255,.42)'], ['1', 'rgba(90,120,255,0)']].forEach(([a, k]) => q.addColorStop(+a, k));
    g.fillStyle = q; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 5; i++) { // 반짝이
      const s = Math.max(0, Math.sin(t * 3 + i * 1.9)), X = S * (.22 + .58 * Ink.hash(i * 3 + 1)), Y = S * (.22 + .56 * Ink.hash(i * 5 + 2)), r = S * .05 * s; if (r < 1) continue;
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.moveTo(X, Y - r); g.quadraticCurveTo(X, Y, X + r, Y); g.quadraticCurveTo(X, Y, X, Y + r); g.quadraticCurveTo(X, Y, X - r, Y); g.quadraticCurveTo(X, Y, X, Y - r); g.fill();
    }
    g.globalCompositeOperation = 'source-over'; return tmp;
  }

  /* 떼는 중: 잡은 점 (gx,gy) → 손가락 (fx,fy). 스티커 중심 기준, 회전 전 좌표.
     접히는 선은 두 점의 수직이등분선. 선 너머는 뒤집힌 흰 뒷면으로 그린다. */
  function drawPeel(c, id, x, y, w, rot, gx, gy, fx, fy, o = {}) {
    const b = bake(id, 520), dx = fx - gx, dy = fy - gy, d = Math.hypot(dx, dy);
    if (d < 2) return draw(c, id, x, y, w, rot, o);
    const nx = dx / d, ny = dy / d, mx = (gx + fx) / 2, my = (gy + fy) / 2, B = w * 2;
    const half = s => { c.beginPath(); c.moveTo(mx - ny * B, my + nx * B); c.lineTo(mx + ny * B, my - nx * B); c.lineTo(mx + ny * B + nx * B * s, my - nx * B + ny * B * s); c.lineTo(mx - ny * B + nx * B * s, my + nx * B + ny * B * s); c.closePath(); };
    c.save(); c.translate(x, y);
    c.save(); half(1); c.clip(); c.rotate(rot); c.drawImage(b, -w / 2, -w / 2, w, w); c.restore(); // 아직 붙어있는 쪽
    c.save(); half(1); c.clip(); // 접혀 올라온 뒷면
    const k = 2 * (mx * nx + my * ny); // 거울 반사
    c.transform(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, k * nx, k * ny);
    c.rotate(rot); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 10; c.drawImage(b.back, -w / 2, -w / 2, w, w); c.shadowBlur = 0;
    c.restore();
    c.save(); half(1); c.clip(); const g = c.createLinearGradient(mx, my, mx + nx * w * .3, my + ny * w * .3); g.addColorStop(0, 'rgba(0,0,0,.2)'); g.addColorStop(.35, 'rgba(0,0,0,.03)'); g.addColorStop(1, 'rgba(0,0,0,0)'); // 접힌 자리 그늘
    c.transform(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, k * nx, k * ny); c.rotate(rot);
    const sh = shade(b, S => { const q = S.createLinearGradient(0, 0, b.width, b.width); q.addColorStop(0, 'rgba(0,0,0,.02)'); q.addColorStop(1, 'rgba(0,0,0,.16)'); return q; }); c.drawImage(sh, -w / 2, -w / 2, w, w);
    c.restore(); c.restore();
  }
  let shT; function shade(b, fn) { shT = shT || mk(b.width); if (shT.width !== b.width) shT.width = shT.height = b.width; const g = shT.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, b.width, b.width); g.drawImage(b.back, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = fn(g); g.fillRect(0, 0, b.width, b.width); return shT; }

  // <canvas data-st="id">에 그려 넣기 (상점, 스티커북)
  function into(cv, id, px, t = 0) {
    const r = Math.min(3, window.devicePixelRatio || 1); if (cv.width !== Math.round(px * r)) { cv.width = cv.height = Math.round(px * r); cv.style.width = cv.style.height = px + 'px'; }
    const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, px, px); draw(c, id, px / 2, px / 2, px, 0, { t });
  }

  const nameOf = id => id.startsWith('note:') ? '쪽지' : ART[id] ? ART[id][0] : '';
  window.Stickers = { ART, PACKS, packOf, NOTE_COL, draw, drawPeel, into, nameOf, isHolo: id => !!packOf[id]?.holo, warm: (ids, px = 288) => ids.forEach(i => (ART[i] || i.startsWith('note:')) && bake(i, px)), valid: id => typeof id === 'string' && (!!ART[id] || /^note:.{1,14}\|\d$/.test(id)), reset: () => cache.clear() };
})();
