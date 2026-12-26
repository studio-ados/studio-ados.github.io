/* 소리 ------------------------------------------------------------------
   음원 파일 없이 전부 합성한다. 첫 터치에서 켜지고, 음소거를 기억한다. 중요한 순간에는 진동도 같이 온다.
   앞사람이 돌아보는 동안에는 음악이 멈춘다(duck). 정적이 제일 무섭다.
------------------------------------------------------------------------ */
(function () {
  let ac, out, sfx, mus, muf, nbuf, muted = false, shaky = true, tune = null, speed = 1, step = 0, nextT = 0, timer = 0;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  function boot() {
    if (ac) return;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A();
    out = ac.createGain(); out.gain.value = muted ? 0 : 1;
    const cmp = ac.createDynamicsCompressor(); cmp.threshold.value = -14; cmp.ratio.value = 5; out.connect(cmp); cmp.connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = .85; sfx.connect(out);
    muf = ac.createBiquadFilter(); muf.type = 'lowpass'; muf.frequency.value = 6000; mus = ac.createGain(); mus.gain.value = .3; mus.connect(muf); muf.connect(out);
    nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  // iOS는 손가락을 뗄 때만 소리를 허락한다
  function unlock() { boot(); if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(e, unlock, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend().catch(() => {}) : ac.resume().catch(() => {}); });

  const live = () => ac && ac.state === 'running' && !muted;
  function tone({ f, to, at = 0, d = .1, v = .3, type = 'triangle', a = .004, lp, trem, vib, bus = sfx, t }) {
    const T = t ?? ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + d);
    g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v, T + a); g.gain.exponentialRampToValueAtTime(.0001, T + d);
    let n = o; if (lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(lp[0], T); q.frequency.exponentialRampToValueAtTime(lp[1], T + d); q.Q.value = lp[2] || 1; n.connect(q); n = q; }
    if (trem) { const l = ac.createOscillator(), lg = ac.createGain(), m = ac.createGain(); l.frequency.value = trem; lg.gain.value = .5; m.gain.value = .5; l.connect(lg); lg.connect(m.gain); n.connect(m); n = m; l.start(T); l.stop(T + d + .05); }
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(o.frequency); l.start(T); l.stop(T + d + .05); }
    n.connect(g); g.connect(bus); o.start(T); o.stop(T + d + .05);
  }
  function hiss({ at = 0, d = .06, v = .3, f = 2000, to, q = 1, type = 'bandpass', trem, bus = sfx, t }) {
    const T = t ?? ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nbuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, T); if (to) b.frequency.exponentialRampToValueAtTime(to, T + d);
    g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(.0001, T + d);
    let n = b; s.connect(b); if (trem) { const l = ac.createOscillator(), lg = ac.createGain(), m = ac.createGain(); l.type = 'square'; l.frequency.value = trem; lg.gain.value = .45; m.gain.value = .55; l.connect(lg); lg.connect(m.gain); n.connect(m); n = m; l.start(T); l.stop(T + d + .05); }
    n.connect(g); g.connect(bus); s.start(T, Math.random() * .8); s.stop(T + d + .05);
  }

  const FX = {
    tap() { tone({ f: 330, to: 240, d: .06, v: .22 }); },
    pop() { tone({ f: 420, to: 980, d: .07, v: .26, type: 'sine' }); },
    pick() { hiss({ d: .05, v: .25, f: 3200 }); tone({ f: 620, to: 980, d: .07, v: .2, type: 'sine' }); },
    drop() { tone({ f: 520, to: 260, d: .1, v: .16, type: 'sine' }); },
    rustle(k = 1) { hiss({ d: .045, v: .08 + .2 * k, f: 3600 + Math.random() * 1800, type: 'highpass' }); },
    stick() { hiss({ d: .05, v: .7, f: 1700, q: .8 }); hiss({ d: .02, v: .4, f: 5200 }); tone({ f: 230, to: 85, d: .11, v: .55, type: 'sine' }); },
    head() { FX.stick(); tone({ f: 640, to: 210, d: .16, v: .4 }); tone({ f: 960, to: 320, at: .01, d: .1, v: .14 }); },
    tick2() { hiss({ d: .03, v: .3, f: 1500 }); tone({ f: 200, to: 110, d: .06, v: .22, type: 'sine' }); },
    tell() { tone({ f: hz(76), d: .09, v: .3, type: 'square', lp: [2600, 900] }); tone({ f: hz(82), at: .085, d: .16, v: .34, type: 'square', lp: [3000, 900] }); },
    fake() { tone({ f: hz(74), to: hz(67), d: .22, v: .2 }); },
    look() { hiss({ d: .22, v: 1.5, f: 380, to: 1900, q: 1.1 }); },
    whip() { hiss({ d: .32, v: 1.8, f: 300, to: 2600, q: .8 }); },
    caught() { for (const at of [0, .19]) { for (const n of [33, 34, 40, 45]) tone({ f: hz(n), at, d: at ? 1.2 : .22, v: .3, type: 'sawtooth', lp: [1500, 160] }); hiss({ at, d: .16, v: .5, f: 160, type: 'lowpass' }); } },
    slap() { hiss({ d: .06, v: 1, f: 2300, q: .7 }); hiss({ d: .12, v: .4, f: 700 }); tone({ f: 880, to: 170, d: .07, v: .5, type: 'square', lp: [3000, 500] }); },
    bust() { [67, 72, 76, 79].forEach((n, i) => tone({ f: hz(n), at: i * .055, d: .16, v: .24, type: 'square', lp: [3400, 1200] })); },
    whistle() { const M = [[79, .16], [81, .1], [79, .16], [76, .22], [79, .3]]; let at = 0; for (const [n, d] of M) { tone({ f: hz(n + 5), at, d: d + .04, v: .2, type: 'sine', a: .02, vib: [6, 14] }); hiss({ at, d, v: .02, f: hz(n + 5), q: 8 }); at += d; } },
    peel() { hiss({ d: .32, v: 1.7, f: 900, to: 5200, q: 1.1, trem: 46 }); tone({ f: 300, to: 760, at: .2, d: .12, v: .18, type: 'sine' }); },
    crackle() { hiss({ d: .028, v: .75, f: 2200 + Math.random() * 2400, q: 1.6 }); },
    scrub() { for (let i = 0; i < 5; i++) hiss({ at: i * .062, d: .055, v: .42 - i * .04, f: i % 2 ? 3400 : 2300, q: 1.5 }); },
    rip() { hiss({ d: .34, v: .9, f: 1400, to: 6000, q: .9, trem: 62 }); },
    coin() { tone({ f: hz(83), d: .07, v: .16, type: 'square', lp: [5000, 3000] }); tone({ f: hz(88), at: .07, d: .26, v: .16, type: 'square', lp: [5000, 1500] }); },
    spark() { [88, 91, 95, 100, 103].forEach((n, i) => tone({ f: hz(n), at: i * .05, d: .3, v: .14, type: 'sine' })); },
    referee() { for (const at of [0, .16]) { tone({ f: 2090, at, d: at ? .5 : .1, v: .16, type: 'square', trem: 34, lp: [6000, 4000] }); tone({ f: 2210, at, d: at ? .5 : .1, v: .12, type: 'square', trem: 31, lp: [6000, 4000] }); } },
    drum() { for (let i = 0; i < 15; i++) hiss({ at: i * .055, d: .05, v: .2 + i * .04, f: 900, q: .6 }); },
    hit() { hiss({ d: .3, v: .32, f: 5000, type: 'highpass' }); tone({ f: 150, to: 45, d: .3, v: .6, type: 'sine' }); },
    win() { [[60, 0], [64, .11], [67, .22], [72, .33], [67, .46], [72, .57]].forEach(([n, at]) => { tone({ f: hz(n), at, d: at > .5 ? .7 : .14, v: .2, type: 'sawtooth', lp: [2600, 900, 3], vib: [7, 5] }); tone({ f: hz(n + 7), at, d: at > .5 ? .7 : .14, v: .1, type: 'square', lp: [2000, 700, 3] }); }); },
    lose() { [58, 57, 56, 55].forEach((n, i) => tone({ f: hz(n), at: i * .27, d: i === 3 ? .95 : .25, v: .3, type: 'sawtooth', lp: [900, 260, 4], vib: i === 3 ? [6, 6] : undefined })); },
    chill() { for (const n of [70, 71]) tone({ f: hz(n), d: .7, v: .07, type: 'sawtooth', lp: [1500, 900], trem: 15, a: .05 }); },
    boing() { tone({ f: 150, to: 420, d: .16, v: .25 }); tone({ f: 420, to: 250, at: .14, d: .12, v: .15 }); },
    // 교장선생님 말소리: 아무도 안 듣는 소리
    mumble(n = 6) { for (let i = 0; i < Math.min(12, n); i++) { const f = 118 + Math.random() * 46; tone({ f, to: f * (i === n - 1 ? .8 : .93), at: i * .115 + Math.random() * .02, d: .11, v: .11, type: 'sawtooth', lp: [300, 950 + Math.random() * 500, 6], a: .02 }); } },
  };
  const last = {};
  const BUZZ = { stick: 10, head: 18, slap: 35, caught: [30, 40, 90], bust: 25, tell: 12, chill: [9, 110, 9] }; // 뒤가 쎄하면 두근두근
  function play(n, a) { if (shaky && BUZZ[n]) Device.buzz(BUZZ[n], n); if (!live() || !FX[n]) return; const t = ac.currentTime; if (last[n] && t - last[n] < .03) return; last[n] = t; try { FX[n](a); } catch (e) { /* 소리 때문에 게임이 멈추면 안 된다 */ } }

  /* ---- 배경음: 16분음표 칸 ---- */
  const _ = 0, TUNES = {
    // 집: 느릿느릿, 끝이 자꾸 '?'로 올라감
    home: { bpm: 92, mel: [76, _, _, 79, _, _, 81, _, 79, _, _, _, 76, _, _, _, 72, _, _, 76, _, _, 74, _, 69, _, _, _, _, _, _, _, 74, _, _, 77, _, _, 81, _, 77, _, _, _, 74, _, _, _, 71, _, _, 74, _, _, 79, _, 78, _, 79, _, 83, _, _, _],
      bass: [48, _, _, _, 55, _, _, _, 52, _, _, _, 55, _, _, _, 45, _, _, _, 52, _, _, _, 48, _, _, _, 52, _, _, _, 50, _, _, _, 57, _, _, _, 53, _, _, _, 57, _, _, _, 43, _, _, _, 50, _, _, _, 47, _, _, _, 55, _, _, _], snap: 8 },
    // 조회시간: 살금살금
    sneak: { bpm: 108, mel: [69, _, _, _, _, _, 72, _, 71, _, _, _, 70, _, _, _, 69, _, _, _, _, _, _, _, 64, _, 65, _, 66, _, 67, _, 69, _, _, _, _, _, 74, _, 72, _, _, _, 71, _, _, _, 68, _, _, _, 71, _, _, _, 64, _, _, _, _, _, _, _],
      bass: [45, _, _, _, 40, _, _, _, 45, _, _, _, 40, _, _, _, 45, _, _, _, 40, _, _, _, 43, _, _, _, 42, _, _, _, 41, _, _, _, 36, _, _, _, 38, _, _, _, 45, _, _, _, 40, _, _, _, 44, _, _, _, 40, _, 40, _, 47, _, 44, _], snap: 4 },
  };
  function pump() {
    if (!ac || !tune || ac.state !== 'running') return;
    const T = TUNES[tune], s16 = 60 / (T.bpm * speed) / 4;
    if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
    while (nextT < ac.currentTime + .22) {
      const i = step % T.mel.length, t = nextT + (i % 2 ? s16 * .16 : 0), m = T.mel[i], b = T.bass[i];
      if (m) { tone({ f: hz(m), t, d: .28, v: .34, bus: mus }); tone({ f: hz(m + 12), t, d: .09, v: .1, type: 'sine', bus: mus }); }
      if (b) tone({ f: hz(b), t, d: .24, v: .5, bus: mus });
      if (i % T.snap === T.snap / 2) hiss({ t, d: .03, v: .16, f: 2400, q: 2, bus: mus });
      if (speed > 1.1 && i % 2 === 1) hiss({ t, d: .02, v: .07, f: 7000, type: 'highpass', bus: mus });
      step++; nextT += s16;
    }
  }
  function bgm(n, sp = 1) { speed = sp; if (n === tune) return; tune = n; step = 0; nextT = 0; if (n && !timer) timer = setInterval(pump, 90); if (!n && timer) { clearInterval(timer); timer = 0; } }
  function duck(on) { if (ac) { mus.gain.cancelScheduledValues(ac.currentTime); mus.gain.setTargetAtTime(on ? .0001 : .3, ac.currentTime, on ? .02 : .12); } }
  function mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, .02); }

  const rest = on => { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); }; // 앱이 뒤로 갔을 때
  window.Snd = { play, bgm, duck, mute, rest, shake: on => { shaky = on; }, unlock, get muted() { return muted; }, FX };
})();
